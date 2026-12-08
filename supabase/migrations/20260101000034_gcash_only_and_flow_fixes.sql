-- GCash-only enforcement, strict 13-digit numeric reference number, POS customer linking for Loyalty,
-- and customer read access to their own official sales receipts.
-- Safe to run more than once.

-- 1. submit_payment_receipt(): GCash-only & strict 13-digit numeric reference number ---------------------------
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
                when p_option = 'full' then a.est_subtotal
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
                         || ', gcash, ref ' || v_ref || ', PHP ' || v_amount || '), waiting for staff to confirm');
  return jsonb_build_object('payment', to_jsonb(pay));
end $function$;

revoke all on function public.submit_payment_receipt(uuid, text, text, text, text) from public, anon;
grant execute on function public.submit_payment_receipt(uuid, text, text, text, text) to authenticated;

-- 2. create_invoice(): optional p_customer for Direct Counter Sales (POS) so returning customers earn Loyalty --
drop function if exists public.create_invoice(uuid, text, jsonb, jsonb);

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
  st business_settings%rowtype; a appointments%rowtype; s sales%rowtype;
  ln jsonb; sv services%rowtype; tc technicians%rowtype;
  v_price numeric; v_sub numeric := 0; v_tax numeric; v_tot numeric; v_dep numeric := 0;
  v_dur int := 0; v_first_tech int := null; appt_id uuid := p_appt;
  v_dtype text := lower(trim(coalesce(p_discount->>'type', 'none')));
  v_dval  numeric := coalesce(nullif(p_discount->>'value', '')::numeric, 0);
  v_dwhy  text := left(trim(coalesce(p_discount->>'reason', '')), 200);
  v_disc  numeric := 0;
  v_done  int := 0; v_next int := 0;
  v_paid_online numeric := 0;
  v_cust_id uuid := null;
  v_cust_name text := trim(coalesce(p_walkin_name, ''));
  v_cust_phone text := null;
  v_cust_email text := null;
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then raise exception 'NO_LINES'; end if;
  if v_dtype not in ('none', 'loyalty') then raise exception 'INVALID_DISCOUNT'; end if;
  select * into st from business_settings;

  create temp table if not exists _il (service_id int, name text, price numeric, dur int, tech int, tname text, rate numeric) on commit drop;
  truncate _il;
  for ln in select * from jsonb_array_elements(p_lines) loop
    select * into sv from services where id = (ln->>'service_id')::int;
    if not found then raise exception 'INVALID_SERVICE'; end if;
    select * into tc from technicians where id = (ln->>'technician_id')::int;
    if not found then raise exception 'TECHNICIAN_REQUIRED'; end if;
    v_price := coalesce((ln->>'unit_price')::numeric, sv.price);
    if v_price < sv.price or v_price > coalesce(sv.price_max, sv.price) then raise exception 'PRICE_OUT_OF_RANGE'; end if;
    insert into _il values (sv.id, sv.name, v_price, coalesce(sv.duration_max, sv.duration_min), tc.id, tc.name, tc.commission_rate);
    if v_first_tech is null then v_first_tech := tc.id; end if;
    v_sub := v_sub + v_price;
    v_dur := v_dur + coalesce(sv.duration_max, sv.duration_min);
  end loop;

  if appt_id is null then
    if p_customer is not null then
      select id, coalesce(nullif(trim(full_name), ''), username, email), phone, email
        into v_cust_id, v_cust_name, v_cust_phone, v_cust_email
        from profiles where id = p_customer;
      if v_cust_id is not null and trim(coalesce(p_walkin_name, '')) <> '' then
        v_cust_name := trim(p_walkin_name);
      end if;
    end if;
    if length(coalesce(v_cust_name, '')) < 2 then raise exception 'NAME_REQUIRED'; end if;
    insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, book_method, start_at, end_at, technician_id, status, is_walkin, est_subtotal, deposit_required, created_by)
    values ('FN-W' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,5)), v_cust_id, v_cust_name, v_cust_phone, v_cust_email, 'pos_walkin',
            date_trunc('minute', now()), date_trunc('minute', now()) + make_interval(mins => greatest(15, v_dur)),
            v_first_tech, 'service', true, v_sub, 0, auth.uid())
    returning id into appt_id;
  end if;

  select * into a from appointments where id = appt_id for update;
  if not found or a.status not in ('confirmed','waiting','service') then raise exception 'NOT_BILLABLE'; end if;

  select * into s from sales where appointment_id = appt_id for update;
  if found then
    if s.status <> 'open' or _balance_paid(s.id) > 0 then raise exception 'INVOICE_LOCKED'; end if;
    delete from sale_items where sale_id = s.id;
  end if;

  if v_dtype = 'loyalty' then
    if a.customer_id is null then raise exception 'LOYALTY_NOT_ELIGIBLE'; end if;
    if v_dval not in (5, 10) then raise exception 'INVALID_DISCOUNT'; end if;
    select count(*) into v_done from appointments where customer_id = a.customer_id and status = 'completed';
    v_next := (v_done % 10) + 1;
    if (v_dval = 5 and v_next <> 5) or (v_dval = 10 and v_next <> 10) then
      raise exception 'LOYALTY_NOT_ELIGIBLE';
    end if;
    v_disc := round(v_sub * v_dval / 100, 2);
    v_tot := greatest(0, round(v_sub - v_disc, 2));
    v_tax := round(v_tot - v_tot / (1 + st.tax_rate), 2);
    if v_dwhy = '' then
      v_dwhy := case when v_dval = 10 then 'Loyalty Card (10th visit - 10%)' else 'Loyalty Card (5th visit - 5%)' end;
    end if;
  else
    v_dtype := 'none'; v_dwhy := ''; v_disc := 0;
    v_tot := v_sub;
    v_tax := round(v_sub - v_sub / (1 + st.tax_rate), 2);
  end if;

  -- Prevent over-discounting below what the customer already paid online (no-refund policy)
  v_paid_online := _deposit_paid(appt_id);
  if v_disc > 0 and v_tot < v_paid_online then
    raise exception 'DISCOUNT_EXCEEDS_UNPAID_BALANCE';
  end if;
  v_dep := least(v_paid_online, v_tot);

  if s.id is null then
    insert into sales(appointment_id, customer_id, customer_name, subtotal, tax_rate, tax_amount, total,
                      deposit_applied, balance_due, discount_type, discount_amount, discount_reason, discount_id_no, created_by)
    values (appt_id, a.customer_id, a.customer_name, v_sub, st.tax_rate,
            v_tax, v_tot, v_dep, v_tot - v_dep, v_dtype, v_disc, v_dwhy, '', auth.uid())
    returning * into s;
  else
    update sales
       set subtotal = v_sub,
           tax_rate = st.tax_rate,
           tax_amount = v_tax,
           total = v_tot,
           deposit_applied = v_dep,
           balance_due = v_tot - v_dep,
           discount_type = v_dtype,
           discount_amount = v_disc,
           discount_reason = v_dwhy,
           discount_id_no = ''
     where id = s.id
     returning * into s;
  end if;

  insert into sale_items(sale_id, service_id, name, unit_price, duration_min, technician_id, technician_name, commission_rate)
  select s.id, service_id, name, price, dur, tech, tname, rate from _il;

  update appointments set status = 'service', technician_id = coalesce(technician_id, v_first_tech)
   where id = appt_id and status in ('confirmed','waiting');
  perform log_appt(appt_id, 'Invoice generated: total PHP ' || v_tot
    || case when v_disc > 0 then ' (discount PHP ' || v_disc || ': ' || v_dwhy || ')' else '' end
    || ', deposit applied PHP ' || v_dep || ', balance PHP ' || (v_tot - v_dep));

  if s.balance_due = 0 then perform _finalize_sale_if_paid(s.id); end if;
  select * into s from sales where id = s.id;
  return to_jsonb(s);
end $function$;

revoke all on function public.create_invoice(uuid, text, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.create_invoice(uuid, text, jsonb, jsonb, uuid) to authenticated;

-- 3. Allow authenticated customers to read their own official sales receipts & sale line items ------------------
drop policy if exists "sales read own customer" on public.sales;
create policy "sales read own customer" on public.sales for select to authenticated
  using (
    customer_id = auth.uid()
    or exists (select 1 from public.appointments a where a.id = sales.appointment_id and a.customer_id = auth.uid())
  );

drop policy if exists "sale items read own customer" on public.sale_items;
create policy "sale items read own customer" on public.sale_items for select to authenticated
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id
        and (
          s.customer_id = auth.uid()
          or exists (select 1 from public.appointments a where a.id = s.appointment_id and a.customer_id = auth.uid())
        )
    )
  );

-- 4. Guard early-completion end_at trimming so end_at is always strictly > start_at (even within the same minute) -
create or replace function public._finalize_sale_if_paid(p_sale uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  s sales%rowtype;
  a appointments%rowtype;
  paid numeric;
begin
  select * into s from sales where id = p_sale for update;
  if not found or s.status <> 'open' then return; end if;
  paid := _balance_paid(p_sale);
  if paid < s.balance_due then return; end if;

  update sales
     set status = 'paid',
         paid_at = now(),
         balance_due = 0,
         receipt_no = coalesce(receipt_no,
           'FN-' || to_char(now() at time zone 'Asia/Manila','YYYYMMDD') || '-' || lpad(nextval('receipt_seq')::text, 5, '0'))
   where id = p_sale;

  perform log_appt(s.appointment_id, 'Payment complete, receipt issued', 'System');
  perform _notify(s.customer_id, s.appointment_id, 'receipt',
    'Thank you! Your payment is complete. Receipt is available in your account.');

  if s.appointment_id is not null then
    select * into a from appointments where id = s.appointment_id for update;
    if found and a.status = 'service' and a.is_walkin and a.book_method = 'pos_walkin' then
      update appointments
         set status = 'completed',
             end_at = case when date_trunc('minute', now()) > start_at and date_trunc('minute', now()) < end_at then date_trunc('minute', now()) else end_at end
       where id = a.id;
      perform log_appt(a.id, 'Direct Counter Sale paid and completed', 'System');
    end if;
  end if;
end $function$;

create or replace function public.staff_complete_appointment(p_appt uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare a appointments%rowtype; s sales%rowtype;
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select * into a from appointments where id = p_appt for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status = 'completed' then return; end if;
  if a.status <> 'service' then raise exception 'NOT_IN_SERVICE'; end if;
  select * into s from sales where appointment_id = a.id;
  if not found then raise exception 'BILL_FIRST'; end if;
  if s.status <> 'paid' then raise exception 'BALANCE_DUE'; end if;

  update appointments
     set status = 'completed',
         end_at = case when date_trunc('minute', now()) > start_at and date_trunc('minute', now()) < end_at then date_trunc('minute', now()) else end_at end
   where id = a.id;
  perform log_appt(a.id, 'Marked as completed');
  perform _notify(a.customer_id, a.id, 'completed',
    'Thank you for visiting Fairytale Nails Salon! We hope to see you again soon.');
end $function$;

revoke all on function public.staff_complete_appointment(uuid) from public, anon;
grant execute on function public.staff_complete_appointment(uuid) to authenticated;

-- 5. staff_create_booking(): support walk-in / guest appointments (no account) with Cash or GCash downpayment --
drop function if exists public.staff_create_booking(integer[], date, integer, integer, text, text, text, text, uuid, text);
create or replace function public.staff_create_booking(
  p_service_ids integer[], p_date date, p_start_min integer, p_tech integer,
  p_name text, p_phone text, p_email text, p_notes text, p_customer uuid, p_idem text,
  p_deposit_amount numeric default 0,
  p_deposit_method text default null,
  p_deposit_ref text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  s business_settings%rowtype;
  a appointments%rowtype;
  v_dur int; v_price numeric; v_n int;
  v_tech int := nullif(p_tech, 0);
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email text := lower(trim(coalesce(p_email, '')));
  v_dep numeric := round(greatest(coalesce(p_deposit_amount, 0), 0), 2);
  v_dep_method text := lower(trim(coalesce(p_deposit_method, '')));
  v_dep_ref text := regexp_replace(coalesce(p_deposit_ref, ''), '[^0-9]', '', 'g');
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_idem is null or length(p_idem) < 8 then raise exception 'IDEMPOTENCY_KEY_REQUIRED'; end if;

  select * into a from appointments where created_by = auth.uid() and idempotency_key = 'staff:' || p_idem;
  if found then return jsonb_build_object('appointment', to_jsonb(a), 'replayed', true); end if;

  if coalesce(array_length(p_service_ids, 1), 0) not between 1 and 8 then raise exception 'INVALID_SERVICES'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'NAME_REQUIRED'; end if;
  if v_phone !~ '^09\d{9}$' then raise exception 'INVALID_PHONE'; end if;
  if v_email <> '' and v_email !~ '^\S+@\S+\.\S+$' then raise exception 'INVALID_EMAIL'; end if;
  if p_customer is not null and not exists (select 1 from user_roles where user_id = p_customer and role = 'customer')
    then raise exception 'NOT_A_CUSTOMER'; end if;

  if v_dep > 0 then
    if v_dep_method not in ('cash', 'gcash') then raise exception 'INVALID_METHOD'; end if;
  end if;

  perform expire_holds();
  select * into s from business_settings;

  select count(*), coalesce(sum(coalesce(duration_max, duration_min)), 0), coalesce(sum(price), 0)
    into v_n, v_dur, v_price
    from services where id = any (p_service_ids) and active;
  if v_n <> (select count(distinct x) from unnest(p_service_ids) x) then raise exception 'INVALID_SERVICES'; end if;
  if not exists (select 1 from services sv join service_categories c on c.id = sv.category_id
                 where sv.id = any (p_service_ids) and c.name !~* 'add-on') then raise exception 'BASE_SERVICE_REQUIRED'; end if;

  perform pg_advisory_xact_lock(hashtextextended('slots:' || p_date::text, 0));
  if not _slot_ok(p_date, p_start_min, v_dur, v_tech) then raise exception 'SLOT_UNAVAILABLE'; end if;

  begin
    insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, notes, book_method,
                             start_at, end_at, technician_id, status, est_subtotal, deposit_required,
                             idempotency_key, created_by)
    values ('FN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 7)), p_customer, trim(p_name), v_phone,
            v_email, left(coalesce(p_notes, ''), 500), 'phone',
            manila_ts(p_date, p_start_min), manila_ts(p_date, p_start_min + v_dur), v_tech, 'confirmed',
            v_price, v_dep, 'staff:' || p_idem, auth.uid())
    returning * into a;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  insert into appointment_items(appointment_id, service_id, name, category, unit_price, price_max, duration_min, duration_max)
  select a.id, sv.id, sv.name, c.name, sv.price, sv.price_max, sv.duration_min, sv.duration_max
  from services sv join service_categories c on c.id = sv.category_id
  where sv.id = any (p_service_ids);

  if v_dep > 0 then
    insert into payments(appointment_id, kind, method, provider, amount, status, paid_at, reference_no,
                         idempotency_key, pay_option, reviewed_by, reviewed_at)
    values (a.id, 'deposit', v_dep_method, 'manual', v_dep, 'paid', now(),
            nullif(v_dep_ref, ''),
            'staffdep:' || a.id, case when v_dep >= v_price then 'full' else 'down' end, auth.uid(), now());
    perform log_appt(a.id,
      'Booked by the salon with PHP ' || v_dep || ' ' || upper(v_dep_method) || ' payment');
  else
    perform log_appt(a.id, 'Booked by the salon for the customer (phone / message), to be paid at the salon');
  end if;

  perform _notify(p_customer, a.id, 'confirmed',
    'The salon booked ' || a.code || ' for you on ' || to_char(a.start_at at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM') || '.');
  return jsonb_build_object('appointment', to_jsonb(a), 'replayed', false);
end $function$;

revoke all on function public.staff_create_booking(integer[], date, integer, integer, text, text, text, text, uuid, text, numeric, text, text) from public, anon;
grant execute on function public.staff_create_booking(integer[], date, integer, integer, text, text, text, text, uuid, text, numeric, text, text) to authenticated;

-- 6. staff_create_walkin(): optional p_customer uuid so returning customers can link their account on walk-in check-in --
drop function if exists public.staff_create_walkin(integer[], integer, text, text, text, text, text, boolean);
create or replace function public.staff_create_walkin(
  p_service_ids integer[], p_tech integer,
  p_name text, p_phone text, p_email text, p_notes text, p_idem text,
  p_force boolean default false,
  p_customer uuid default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  st business_settings%rowtype;
  a appointments%rowtype;
  v_dur int; v_price numeric; v_n int;
  v_tech int := nullif(p_tech, 0);
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email text := lower(trim(coalesce(p_email, '')));
  v_start timestamptz := date_trunc('minute', now());
  v_end timestamptz;
  v_local timestamp := v_start at time zone 'Asia/Manila';
  v_day date := v_local::date;
  v_dow int := extract(dow from v_local)::int;
  v_now_min int := extract(hour from v_local)::int * 60 + extract(minute from v_local)::int;
  v_in text := to_char(v_local, 'HH12:MI AM');
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_idem is null or length(p_idem) < 8 then raise exception 'IDEMPOTENCY_KEY_REQUIRED'; end if;

  select * into a from appointments where created_by = auth.uid() and idempotency_key = 'walkin:' || p_idem;
  if found then return jsonb_build_object('appointment', to_jsonb(a), 'replayed', true); end if;

  select * into st from business_settings where id;
  if not coalesce(p_force, false) then
    if not (v_dow = any (st.open_days)) or exists (select 1 from days_off where day = v_day) then
      raise exception 'SALON_CLOSED';
    end if;
    if v_now_min < st.open_min or v_now_min >= st.close_min then
      raise exception 'SALON_CLOSED';
    end if;
  end if;

  if coalesce(array_length(p_service_ids, 1), 0) not between 1 and 8 then raise exception 'INVALID_SERVICES'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'NAME_REQUIRED'; end if;
  if v_phone <> '' and v_phone !~ '^09\d{9}$' then raise exception 'INVALID_PHONE'; end if;
  if v_email <> '' and v_email !~ '^\S+@\S+\.\S+$' then raise exception 'INVALID_EMAIL'; end if;
  if p_customer is not null and not exists (select 1 from user_roles where user_id = p_customer and role = 'customer')
    then raise exception 'NOT_A_CUSTOMER'; end if;

  select count(*), coalesce(sum(coalesce(duration_max, duration_min)), 30), coalesce(sum(price), 0)
    into v_n, v_dur, v_price
    from services where id = any (p_service_ids) and active;
  if v_n <> (select count(distinct x) from unnest(p_service_ids) x) then raise exception 'INVALID_SERVICES'; end if;
  if not exists (select 1 from services sv join service_categories c on c.id = sv.category_id
                 where sv.id = any (p_service_ids) and c.name !~* 'add-on') then raise exception 'BASE_SERVICE_REQUIRED'; end if;

  v_end := v_start + make_interval(mins => greatest(15, v_dur));

  if v_tech is not null then
    if not exists (select 1 from technicians where id = v_tech and active and coalesce(day_off, -1) <> v_dow)
      then raise exception 'TECH_OR_STATION_BUSY'; end if;
    if exists (select 1 from appointments ap
               where ap.technician_id = v_tech and appt_blocking(ap.status)
                 and tstzrange(ap.start_at, ap.end_at, '[)') && tstzrange(v_start, v_end, '[)'))
      then raise exception 'TECH_OR_STATION_BUSY'; end if;
  else
    select t.id into v_tech
      from technicians t
     where t.active
       and coalesce(t.day_off, -1) <> v_dow
       and not exists (
         select 1 from appointments ap
          where ap.technician_id = t.id and appt_blocking(ap.status)
            and tstzrange(ap.start_at, ap.end_at, '[)') && tstzrange(v_start, v_end, '[)')
       )
     order by t.id
     limit 1;
    if v_tech is null then raise exception 'NO_TECH_AVAILABLE'; end if;
  end if;

  insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, notes, book_method,
                           start_at, end_at, technician_id, status, is_walkin, est_subtotal, deposit_required,
                           idempotency_key, created_by)
  values ('FN-W' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
          p_customer, trim(p_name), v_phone, v_email,
          left(trim(coalesce(p_notes, '') || case when trim(coalesce(p_notes, '')) <> '' then ' · ' else '' end || 'Walk-in arrived at ' || v_in), 500),
          'walkin', v_start, v_end, v_tech, 'service', true, v_price, 0, 'walkin:' || p_idem, auth.uid())
  returning * into a;

  insert into appointment_items(appointment_id, service_id, name, category, unit_price, price_max, duration_min, duration_max)
  select a.id, sv.id, sv.name, c.name, sv.price, sv.price_max, sv.duration_min, sv.duration_max
  from services sv join service_categories c on c.id = sv.category_id
  where sv.id = any (p_service_ids);

  perform log_appt(a.id, 'Walk-in arrived at ' || v_in || ' — In Service');
  perform _notify(p_customer, a.id, 'confirmed',
    'You were checked in as a walk-in (' || a.code || ') at ' || v_in || ' and your service has started.');
  return jsonb_build_object('appointment', to_jsonb(a), 'replayed', false);
end $function$;

revoke all on function public.staff_create_walkin(integer[], integer, text, text, text, text, text, boolean, uuid) from public, anon;
grant execute on function public.staff_create_walkin(integer[], integer, text, text, text, text, text, boolean, uuid) to authenticated;
