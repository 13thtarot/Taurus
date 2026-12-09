-- Billing, loyalty, late receipt and phone-link fixes (audit "fix first" items 1-5).
--   1. create_invoice(): billing a Confirmed / Waiting booking moves it to In Service again, and the checks
--      dropped in 0035 / 0037 are back: price inside the service's range, a technician on every line, no edits
--      after a counter payment, and the "Invoice generated" history line. VAT stays at 0.
--   2. auto_mark_noshows(): never marks a booking that already has a bill as a no-show, gives a late payment
--      approval the full grace period, and no longer expires a booking whose receipt is still waiting for review
--      (it stays in Approvals and the customer is told once).
--   3. Loyalty: the reward comes off a full online payment (appointments.loyalty_pct), and a reward that could not
--      be taken off because that visit was already paid in full in advance is kept for the next visit.
--   4. Typing a mobile number into a profile no longer attaches other people's walk-in bookings and receipts.
-- Safe to run more than once.

-- 1. Loyalty reward taken off a full online payment ---------------------------------------------------------------
alter table public.appointments add column if not exists loyalty_pct integer not null default 0;
alter table public.appointments drop constraint if exists appointments_loyalty_pct_check;
alter table public.appointments add constraint appointments_loyalty_pct_check check (loyalty_pct in (0, 5, 10));

-- 2. customer_loyalty_status(): a reward lost to a prepaid visit is kept until it is used --------------------------
create or replace function public.customer_loyalty_status(
  p_customer uuid default null,
  p_phone text default null)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public'
as $function$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_prof_phone text := '';
  v_done int := 0;
  v_stamps int;
  v_next int;
  v_pct int;
  v_last int;
  v_last_pct int;
  v_last_id uuid;
  v_last_start timestamptz;
  v_last_loy int;
  v_carry boolean := false;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_customer is not null and auth.uid() <> p_customer and not is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_customer is null and not is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_customer is not null then
    select regexp_replace(coalesce(phone, ''), '\D', '', 'g') into v_prof_phone
      from profiles where id = p_customer;
    if v_phone = '' and v_prof_phone ~ '^09\d{9}$' then
      v_phone := v_prof_phone;
    end if;
  end if;

  if p_customer is null and v_phone !~ '^09\d{9}$' then
    return jsonb_build_object('completed_visits', 0, 'cycle_stamps', 0, 'next_visit_no', 1, 'reward_percent', 0,
                              'carried', false, 'carried_from_visit', null);
  end if;

  select count(*) into v_done
    from appointments ap
   where ap.status = 'completed'
     and ((p_customer is not null and ap.customer_id = p_customer)
          or (v_phone ~ '^09\d{9}$' and regexp_replace(coalesce(ap.customer_phone, ''), '\D', '', 'g') = v_phone));

  v_stamps := v_done % 10;
  v_next := v_stamps + 1;
  v_pct := case when v_next = 5 then 5 when v_next = 10 then 10 else 0 end;

  -- The latest 5th / 10th visit: if its reward could not be taken off because that visit was already paid in
  -- full in advance (online or by phone), and no reward has been used since, the reward is still available.
  if v_done >= 5 then
    v_last := v_done - (v_done % 5);
    v_last_pct := case when v_last % 10 = 0 then 10 else 5 end;
    select x.id, x.start_at, x.loy into v_last_id, v_last_start, v_last_loy
      from (select ap.id, ap.start_at, coalesce(ap.loyalty_pct, 0) as loy,
                   row_number() over (order by ap.start_at, ap.id) as n
              from appointments ap
             where ap.status = 'completed'
               and ((p_customer is not null and ap.customer_id = p_customer)
                    or (v_phone ~ '^09\d{9}$' and regexp_replace(coalesce(ap.customer_phone, ''), '\D', '', 'g') = v_phone))) x
     where x.n = v_last;

    v_carry := coalesce(
      v_last_id is not null and v_last_loy = 0 and v_last_pct > v_pct
      and exists (select 1 from sales s
                   where s.appointment_id = v_last_id and s.status = 'paid' and s.discount_type <> 'loyalty'
                     and s.total > 0 and s.deposit_applied > s.total - round(s.total * v_last_pct / 100.0, 2))
      and not exists (select 1 from appointments ap
                        left join sales s on s.appointment_id = ap.id and s.status = 'paid'
                       where ap.status = 'completed'
                         and ((p_customer is not null and ap.customer_id = p_customer)
                              or (v_phone ~ '^09\d{9}$' and regexp_replace(coalesce(ap.customer_phone, ''), '\D', '', 'g') = v_phone))
                         and (ap.start_at, ap.id) > (v_last_start, v_last_id)
                         and (coalesce(ap.loyalty_pct, 0) > 0 or s.discount_type = 'loyalty')),
      false);
    if v_carry then v_pct := v_last_pct; end if;
  end if;

  return jsonb_build_object(
    'completed_visits', v_done,
    'cycle_stamps', v_stamps,
    'next_visit_no', v_next,
    'reward_percent', v_pct,
    'carried', v_carry,
    'carried_from_visit', case when v_carry then v_last end);
end $function$;

revoke all on function public.customer_loyalty_status(uuid, text) from public, anon;
grant execute on function public.customer_loyalty_status(uuid, text) to authenticated;

-- 3. create_booking_hold(): remember the loyalty reward for this booking (same as 0037 otherwise) ----------------
create or replace function public.create_booking_hold(
  p_service_ids integer[],
  p_date date,
  p_start_min integer,
  p_tech integer,
  p_method text,
  p_name text,
  p_phone text,
  p_email text,
  p_notes text,
  p_idem text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  s business_settings%rowtype;
  existing appointments%rowtype;
  v_dur int; v_price numeric; v_n int;
  v_start timestamptz; v_end timestamptz;
  v_loy int := 0;
  a appointments%rowtype;
begin
  if uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_idem is null or length(p_idem) < 8 then raise exception 'IDEMPOTENCY_KEY_REQUIRED'; end if;
  if coalesce(array_length(p_service_ids,1),0) not between 1 and 8 then raise exception 'INVALID_SERVICES'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(regexp_replace(coalesce(p_phone,''),'\D','','g')) < 7
     or p_email !~ '^\S+@\S+\.\S+$' then raise exception 'INVALID_CONTACT'; end if;

  -- idempotent replay: same customer + key returns the same appointment
  select * into existing from appointments where customer_id = uid and idempotency_key = p_idem;
  if found then
    return jsonb_build_object('appointment', to_jsonb(existing), 'replayed', true);
  end if;

  perform expire_holds();
  select * into s from business_settings;

  select count(*) into v_n from appointments where customer_id = uid and status = 'held';
  if v_n >= 3 then raise exception 'TOO_MANY_HOLDS'; end if;

  select count(*), coalesce(sum(coalesce(duration_max, duration_min)),0), coalesce(sum(price),0)
    into v_n, v_dur, v_price
    from services where id = any (p_service_ids) and active;
  if v_n <> (select count(distinct x) from unnest(p_service_ids) x) then raise exception 'INVALID_SERVICES'; end if;
  if not exists (select 1 from services sv join service_categories c on c.id = sv.category_id
                 where sv.id = any (p_service_ids) and c.name !~* 'add-on') then raise exception 'BASE_SERVICE_REQUIRED'; end if;

  -- Loyalty reward (5th / 10th visit, or one kept from a prepaid visit): it comes off a full online payment,
  -- but only when this is the customer's next visit (no other booking of theirs in progress).
  v_loy := coalesce((customer_loyalty_status(uid, null)->>'reward_percent')::int, 0);
  if v_loy > 0 and exists (select 1 from appointments x
                            where x.customer_id = uid and x.status in ('held', 'confirmed', 'waiting', 'service')) then
    v_loy := 0;
  end if;

  -- serialise all booking attempts for the same calendar day
  perform pg_advisory_xact_lock(hashtextextended('slots:' || p_date::text, 0));

  v_start := manila_ts(p_date, p_start_min);
  v_end := manila_ts(p_date, p_start_min + v_dur);

  -- Prevent double booking: same customer cannot book two overlapping appointments (even with different technicians)
  if exists (
    select 1 from appointments
     where customer_id = uid
       and status in ('held', 'confirmed', 'waiting', 'service')
       and (status <> 'held' or hold_expires_at is null or hold_expires_at > now())
       and tstzrange(start_at, end_at, '[)') && tstzrange(v_start, v_end, '[)')
  ) then
    raise exception 'CUSTOMER_DOUBLE_BOOKING';
  end if;

  if not _slot_ok(p_date, p_start_min, v_dur, p_tech) then raise exception 'SLOT_UNAVAILABLE'; end if;

  begin
    insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, notes,
                             book_method, start_at, end_at, technician_id, status, hold_expires_at,
                             est_subtotal, deposit_required, idempotency_key, created_by, loyalty_pct)
    values ('FN-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,7)), uid, trim(p_name), trim(p_phone),
            trim(p_email), left(coalesce(p_notes,''),500), p_method,
            v_start, v_end, p_tech,
            'held', now() + make_interval(mins => s.hold_minutes), v_price,
            case when v_price > 0 then least(s.deposit_amount, v_price) else s.deposit_amount end, p_idem, uid, v_loy)
    returning * into a;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  insert into appointment_items(appointment_id, service_id, name, category, unit_price, price_max, duration_min, duration_max)
  select a.id, sv.id, sv.name, c.name, sv.price, sv.price_max, sv.duration_min, sv.duration_max
  from services sv join service_categories c on c.id = sv.category_id
  where sv.id = any (p_service_ids);

  perform log_appt(a.id, 'Booked online (' || coalesce(p_method,'?') || '), slot held for deposit'
                         || case when v_loy > 0 then ', loyalty reward ' || v_loy || '% off a full payment' else '' end,
                   'Customer: ' || trim(p_name));
  return jsonb_build_object('appointment', to_jsonb(a), 'replayed', false);
end $function$;

-- 4. submit_payment_receipt(): a full payment has the booking's loyalty reward taken off (same as 0034 otherwise) -
create or replace function public.submit_payment_receipt(p_appt uuid, p_option text, p_method text, p_path text, p_ref text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  a appointments%rowtype;
  pay payments%rowtype;
  v_amount numeric;
  v_ref text := regexp_replace(coalesce(p_ref, ''), '[^0-9]', '', 'g');
begin
  if uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_option not in ('down','full') then raise exception 'INVALID_OPTION'; end if;
  if p_method <> 'gcash' then raise exception 'INVALID_METHOD'; end if;
  if p_path is null or p_path not like uid::text || '/%' then raise exception 'INVALID_RECEIPT'; end if;
  if v_ref !~ '^[0-9]{13}$' then raise exception 'REFERENCE_REQUIRED'; end if;

  perform expire_holds();
  select * into a from appointments where id = p_appt and customer_id = uid for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'held' then raise exception 'HOLD_EXPIRED'; end if;

  -- Bookings under PHP 500 have no down payment option: they are always paid in full.
  if a.est_subtotal > 0 and a.est_subtotal < 500 then p_option := 'full'; end if;

  v_amount := case
                when a.est_subtotal <= 0 then a.deposit_required
                when p_option = 'full' then a.est_subtotal - round(a.est_subtotal * coalesce(a.loyalty_pct, 0) / 100.0, 2)
                else least(a.deposit_required, a.est_subtotal)
              end;

  -- Re-upload while still waiting: replace the receipt on the same pending payment.
  select * into pay from payments
   where appointment_id = a.id and provider = 'manual' and status = 'pending' and kind = 'deposit'
   for update;
  if found then
    update payments set receipt_path = p_path, pay_option = p_option, method = 'gcash', amount = v_amount, reference_no = v_ref, created_at = now()
     where id = pay.id returning * into pay;
  else
    insert into payments(appointment_id, kind, method, provider, amount, status, idempotency_key, receipt_path, pay_option, reference_no)
    values (a.id, 'deposit', 'gcash', 'manual', v_amount, 'pending', 'rcpt:' || a.id || ':' || gen_random_uuid(), p_path, p_option, v_ref)
    returning * into pay;
  end if;

  -- Stop the expiry clock while staff check it (a held appointment must keep a hold_expires_at, so use infinity).
  update appointments set hold_expires_at = 'infinity' where id = a.id;
  perform log_appt(a.id, 'Receipt uploaded (' || case p_option when 'full' then 'full payment' else 'down payment' end
                         || case when p_option = 'full' and coalesce(a.loyalty_pct, 0) > 0
                                 then ' with ' || a.loyalty_pct || '% loyalty reward' else '' end
                         || ', gcash, ref ' || v_ref || ', PHP ' || v_amount || '), waiting for staff to confirm');
  return jsonb_build_object('payment', to_jsonb(pay));
end $function$;

revoke all on function public.submit_payment_receipt(uuid, text, text, text, text) from public, anon;
grant execute on function public.submit_payment_receipt(uuid, text, text, text, text) to authenticated;

-- 5. create_invoice(): In Service on billing + the safety checks again (VAT stays at 0) ----------------------------
create or replace function public.create_invoice(
  p_appt uuid,
  p_walkin_name text,
  p_lines jsonb,
  p_discount jsonb default null,
  p_customer uuid default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  a appointments%rowtype;
  s sales%rowtype;
  sv services%rowtype;
  ln jsonb;
  v_sub numeric := 0;
  v_tot numeric := 0;
  v_dep numeric := 0;
  v_qty int;
  v_unit numeric;
  v_tech int;
  v_tech_name text;
  v_tech_rate numeric;
  v_first_tech int := null;
  v_dtype text := coalesce(nullif(lower(trim(coalesce(p_discount->>'type', ''))), ''), 'none');
  v_dwhy text := '';
  v_did text := left(trim(coalesce(p_discount->>'id_no', '')), 60);
  v_disc numeric := 0;
  v_walk_dur int := 30;
  v_walk_start timestamptz := date_trunc('minute', now());
  v_loy jsonb;
  v_loy_pct int := 0;
  v_cust uuid := null;
  v_cust_name text := null;
  v_cust_phone text := '';
  v_cust_email text := '';
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'NO_LINES';
  end if;
  if v_dtype not in ('none', 'loyalty') then raise exception 'INVALID_DISCOUNT'; end if;

  if p_customer is not null then
    select id, full_name, coalesce(phone, ''), coalesce(email, '')
      into v_cust, v_cust_name, v_cust_phone, v_cust_email
      from profiles where id = p_customer;
    if v_cust is null or not exists (select 1 from user_roles where user_id = v_cust and role = 'customer') then
      raise exception 'NOT_A_CUSTOMER';
    end if;
  end if;

  if p_appt is not null then
    select * into a from appointments where id = p_appt for update;
    if not found or a.status not in ('confirmed', 'waiting', 'service') then raise exception 'NOT_BILLABLE'; end if;
  end if;

  -- Check every line before anything is saved: a real service, a price inside that service's range
  -- (so PHP 0 is refused), and a technician (a line without one uses the booking's technician).
  for ln in select * from jsonb_array_elements(p_lines) loop
    select * into sv from services where id = nullif((ln->>'service_id')::int, 0);
    if not found then raise exception 'INVALID_SERVICE'; end if;
    v_qty := coalesce((ln->>'qty')::int, 1);
    v_unit := coalesce((ln->>'unit_price')::numeric, sv.price);
    if v_qty < 1 then raise exception 'INVALID_LINE'; end if;
    if v_unit < sv.price or v_unit > greatest(sv.price, coalesce(sv.price_max, sv.price)) then
      raise exception 'PRICE_OUT_OF_RANGE';
    end if;
    v_tech := coalesce(nullif((ln->>'technician_id')::int, 0), a.technician_id);
    if v_tech is null or not exists (select 1 from technicians where id = v_tech) then
      raise exception 'TECHNICIAN_REQUIRED';
    end if;
    v_first_tech := coalesce(v_first_tech, v_tech);
    v_sub := v_sub + round(v_qty * v_unit, 2);
  end loop;

  if p_appt is null then
    -- Direct counter sale: create the walk-in record it belongs to.
    select greatest(15, coalesce(sum(coalesce(sv2.duration_max, sv2.duration_min, 30) * greatest(1, coalesce((x->>'qty')::int, 1))), 30))
      into v_walk_dur
      from jsonb_array_elements(p_lines) x
      join services sv2 on sv2.id = (x->>'service_id')::int;
    begin
      insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, book_method, start_at, end_at, technician_id, status, is_walkin, est_subtotal, deposit_required, created_by)
      values ('FN-P' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
              v_cust,
              coalesce(nullif(trim(coalesce(p_walkin_name, '')), ''), nullif(trim(coalesce(v_cust_name, '')), ''), 'Walk-in'),
              v_cust_phone, v_cust_email, 'pos_walkin', v_walk_start, v_walk_start + make_interval(mins => v_walk_dur),
              v_first_tech, 'service', true, 0, 0, auth.uid())
      returning * into a;
    exception when exclusion_violation then
      raise exception 'TECH_OR_STATION_BUSY';
    end;
    p_appt := a.id;
  else
    v_dep := _deposit_paid(a.id);
  end if;

  if v_dtype = 'loyalty' then
    v_loy := customer_loyalty_status(a.customer_id, a.customer_phone);
    v_loy_pct := coalesce((v_loy->>'reward_percent')::int, 0);
    if v_loy_pct not in (5, 10) then
      raise exception 'LOYALTY_NOT_ELIGIBLE';
    end if;
    v_disc := round(v_sub * v_loy_pct / 100.0, 2);
    v_dwhy := case
                when coalesce((v_loy->>'carried')::boolean, false)
                  then 'Loyalty Card (' || v_loy_pct || '% kept from visit #' || coalesce(v_loy->>'carried_from_visit', '?') || ')'
                when v_loy_pct = 10 then 'Loyalty Card (10th visit - 10%)'
                else 'Loyalty Card (5th visit - 5%)'
              end;
  end if;

  if v_disc > v_sub then v_disc := v_sub; end if;
  v_tot := greatest(0, round(v_sub - v_disc, 2));
  if v_disc > 0 and v_tot < v_dep then raise exception 'DISCOUNT_EXCEEDS_PAID_DEPOSIT'; end if;

  select * into s from sales where appointment_id = p_appt for update;
  if found then
    if s.status <> 'open' then raise exception 'SALE_CLOSED'; end if;
    -- Once money has been taken at the counter the bill is locked (void and re-bill is not possible either).
    if _balance_paid(s.id) > 0 then raise exception 'INVOICE_LOCKED'; end if;
    delete from sale_items where sale_id = s.id;
    update sales
       set customer_id = coalesce(a.customer_id, s.customer_id),
           customer_name = coalesce(nullif(trim(coalesce(a.customer_name, '')), ''), s.customer_name),
           subtotal = v_sub, tax_rate = 0, tax_amount = 0, total = v_tot,
           deposit_applied = v_dep, balance_due = greatest(0, v_tot - v_dep),
           discount_type = v_dtype, discount_amount = v_disc,
           discount_reason = v_dwhy, discount_id_no = coalesce(v_did, '')
     where id = s.id
     returning * into s;
  else
    insert into sales(appointment_id, customer_id, customer_name, subtotal, tax_rate, tax_amount, total,
                      deposit_applied, balance_due, discount_type, discount_amount, discount_reason, discount_id_no, created_by)
    values (p_appt, a.customer_id, coalesce(nullif(trim(coalesce(a.customer_name, '')), ''), 'Walk-in'),
            v_sub, 0, 0, v_tot, v_dep, greatest(0, v_tot - v_dep),
            v_dtype, v_disc, v_dwhy, coalesce(v_did, ''), auth.uid())
    returning * into s;
  end if;

  for ln in select * from jsonb_array_elements(p_lines) loop
    select * into sv from services where id = (ln->>'service_id')::int;
    v_qty := greatest(1, coalesce((ln->>'qty')::int, 1));
    v_unit := coalesce((ln->>'unit_price')::numeric, sv.price);
    v_tech := coalesce(nullif((ln->>'technician_id')::int, 0), a.technician_id, v_first_tech);
    v_tech_name := '';
    v_tech_rate := 0;
    select coalesce(name, ''), coalesce(commission_rate, 0) into v_tech_name, v_tech_rate from technicians where id = v_tech;
    insert into sale_items(sale_id, service_id, name, unit_price, duration_min, technician_id, technician_name, commission_rate)
    values (s.id, sv.id, left(trim(coalesce(nullif(ln->>'name', ''), sv.name, 'Service')), 120),
            round(v_qty * v_unit, 2), coalesce(sv.duration_max, sv.duration_min, 30), v_tech,
            coalesce(v_tech_name, ''), coalesce(v_tech_rate, 0));
  end loop;

  -- A booking billed before it was started is in service now (so it can be completed and is never a no-show).
  if a.status in ('confirmed', 'waiting') then
    begin
      update appointments set status = 'service', technician_id = coalesce(technician_id, v_first_tech) where id = a.id;
    exception when exclusion_violation then
      raise exception 'TECH_OR_STATION_BUSY';
    end;
    perform log_appt(a.id, 'Started service (billed at the counter)');
  elsif a.technician_id is null then
    begin
      update appointments set technician_id = v_first_tech where id = a.id;
    exception when exclusion_violation then
      raise exception 'TECH_OR_STATION_BUSY';
    end;
  end if;

  perform log_appt(a.id, 'Invoice generated: total PHP ' || v_tot
    || case when v_disc > 0 then ' (discount PHP ' || v_disc || ': ' || v_dwhy || ')' else '' end
    || ', deposit applied PHP ' || v_dep || ', balance PHP ' || greatest(0, v_tot - v_dep));

  perform _finalize_sale_if_paid(s.id);
  select * into s from sales where id = s.id;
  return jsonb_build_object('sale', to_jsonb(s));
end $function$;

revoke all on function public.create_invoice(uuid, text, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.create_invoice(uuid, text, jsonb, jsonb, uuid) to authenticated;

-- 6. auto_mark_noshows(): billed bookings are never no-shows; late receipts stay in Approvals ----------------------
create or replace function public.auto_mark_noshows()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_grace int := 15;
  a record;
  v_count int := 0;
  c_late constant text := 'Booking time passed while the payment receipt was still waiting for review';
begin
  select coalesce(noshow_grace_minutes, 15) into v_grace from business_settings where id;

  -- A. Confirmed bookings past scheduled time + grace -> No-show. Not touched: a booking that already has a bill,
  --    and one whose payment was approved within the grace period (a late approval gets the full grace period
  --    to check the customer in or reschedule).
  for a in
    select ap.id, ap.code, ap.customer_id, ap.start_at
      from appointments ap
     where ap.status = 'confirmed'
       and ap.start_at + make_interval(mins => v_grace) <= now()
       and not exists (select 1 from sales s where s.appointment_id = ap.id and s.status in ('open', 'paid'))
       and not exists (select 1 from payments p
                        where p.appointment_id = ap.id and p.kind = 'deposit' and p.status = 'paid'
                          and p.reviewed_at > now() - make_interval(mins => v_grace))
     for update skip locked
  loop
    update appointments set status = 'noshow' where id = a.id;
    update reschedule_requests set status = 'withdrawn', reviewed_at = now()
     where appointment_id = a.id and status = 'pending';
    perform log_appt(a.id,
      'Automatically marked as no-show (' || v_grace || ' min past scheduled time without check-in)', 'System');
    perform _notify(a.customer_id, a.id, 'noshow',
      'Your booking ' || a.code || ' was automatically marked as a no-show because the scheduled time passed without check-in.');
    v_count := v_count + 1;
  end loop;

  -- B. Held bookings whose scheduled time + grace has passed.
  for a in
    select ap.id, ap.code, ap.customer_id, ap.start_at,
           exists (select 1 from payments p
                    where p.appointment_id = ap.id and p.provider = 'manual' and p.status = 'pending'
                      and p.receipt_path is not null) as has_receipt
      from appointments ap
     where ap.status = 'held'
       and ap.start_at + make_interval(mins => v_grace) <= now()
     for update skip locked
  loop
    if a.has_receipt then
      -- The customer already sent the money: the booking stays in Approvals for staff to decide, and the
      -- customer is told once.
      if not exists (select 1 from appointment_history h where h.appointment_id = a.id and h.action = c_late) then
        perform log_appt(a.id, c_late, 'System');
        perform _notify(a.customer_id, a.id, 'reminder',
          'The time for your booking ' || a.code || ' passed while we were still checking your payment. '
          || 'Your payment is on record, and the salon will contact you to confirm or rebook.');
      end if;
    else
      update appointments set status = 'expired' where id = a.id;
      update payments set status = 'expired'
       where appointment_id = a.id and status = 'pending';
      perform log_appt(a.id, 'Hold expired because the scheduled time passed', 'System');
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end $function$;

-- 7. Saving a mobile number no longer attaches other people's walk-in bookings and receipts -----------------------
--    Loyalty stamps still count by mobile number (customer_loyalty_status above); links already made stay.
drop trigger if exists trg_profiles_link_walkin_history on public.profiles;
drop function if exists public.link_walkin_history_by_phone();
