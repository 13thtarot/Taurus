-- Prevent customer double-booking overlapping time slots (even with different technicians)
-- and remove VAT (tax_rate = 0, tax_amount = 0).
-- Safe to run more than once.

-- 1. Disable VAT globally in business_settings ---------------------------------------------------------------
update public.business_settings set tax_rate = 0;

-- 2. create_booking_hold(): block overlapping appointments for the same customer account ---------------------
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
                             est_subtotal, deposit_required, idempotency_key, created_by)
    values ('FN-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,7)), uid, trim(p_name), trim(p_phone),
            trim(p_email), left(coalesce(p_notes,''),500), p_method,
            v_start, v_end, p_tech,
            'held', now() + make_interval(mins => s.hold_minutes), v_price,
            case when v_price > 0 then least(s.deposit_amount, v_price) else s.deposit_amount end, p_idem, uid)
    returning * into a;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  insert into appointment_items(appointment_id, service_id, name, category, unit_price, price_max, duration_min, duration_max)
  select a.id, sv.id, sv.name, c.name, sv.price, sv.price_max, sv.duration_min, sv.duration_max
  from services sv join service_categories c on c.id = sv.category_id
  where sv.id = any (p_service_ids);

  perform log_appt(a.id, 'Booked online (' || coalesce(p_method,'?') || '), slot held for deposit', 'Customer: ' || trim(p_name));
  return jsonb_build_object('appointment', to_jsonb(a), 'replayed', false);
end $function$;

-- 3. staff_create_booking(): also block overlapping appointments for the same customer / phone ---------------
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
  v_start timestamptz; v_end timestamptz;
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
  v_start := manila_ts(p_date, p_start_min);
  v_end := manila_ts(p_date, p_start_min + v_dur);

  -- Prevent double booking for the same customer account or phone number at an overlapping time
  if exists (
    select 1 from appointments
     where status in ('held', 'confirmed', 'waiting', 'service')
       and (status <> 'held' or hold_expires_at is null or hold_expires_at > now())
       and (
         (p_customer is not null and customer_id = p_customer)
         or (v_phone ~ '^09\d{9}$' and regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g') = v_phone)
       )
       and tstzrange(start_at, end_at, '[)') && tstzrange(v_start, v_end, '[)')
  ) then
    raise exception 'CUSTOMER_DOUBLE_BOOKING';
  end if;

  if not _slot_ok(p_date, p_start_min, v_dur, v_tech) then raise exception 'SLOT_UNAVAILABLE'; end if;

  begin
    insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, notes, book_method,
                             start_at, end_at, technician_id, status, est_subtotal, deposit_required,
                             idempotency_key, created_by)
    values ('FN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 7)), p_customer, trim(p_name), v_phone,
            v_email, left(coalesce(p_notes, ''), 500), 'phone',
            v_start, v_end, v_tech, 'confirmed',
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

-- 4. create_invoice(): force tax_rate = 0 and tax_amount = 0 (VAT removed) -----------------------------------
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
  ln jsonb;
  v_sub numeric := 0;
  v_tax numeric := 0;
  v_tot numeric := 0;
  v_dep numeric := 0;
  v_rate numeric := 0;
  v_cnt int := 0;
  v_tech int;
  v_tech_name text;
  v_tech_rate numeric;
  v_dur int;
  v_qty int;
  v_unit numeric;
  v_line_sub numeric;
  v_dtype text := coalesce(nullif(lower(trim(coalesce(p_discount->>'type', ''))), ''), 'none');
  v_dwhy text := left(trim(coalesce(p_discount->>'reason', '')), 120);
  v_did text := left(trim(coalesce(p_discount->>'id_no', '')), 60);
  v_disc numeric := 0;
  v_walk_tech int := null;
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
    raise exception 'LINES_REQUIRED';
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

  -- VAT is not required: always record 0% tax
  v_rate := 0;
  v_tax := 0;

  if p_appt is not null then
    select * into a from appointments where id = p_appt for update;
    if not found then raise exception 'NOT_FOUND'; end if;
    if a.status not in ('confirmed', 'waiting', 'service') then raise exception 'BAD_STATE'; end if;
    v_dep := _deposit_paid(a.id);
    if v_cust is null then
      v_cust := a.customer_id;
      v_cust_phone := coalesce(a.customer_phone, '');
    end if;
  else
    select nullif((x->>'technician_id')::int, 0) into v_walk_tech
      from jsonb_array_elements(p_lines) x
     where nullif((x->>'technician_id')::int, 0) is not null
     limit 1;
    select greatest(15, coalesce(sum(coalesce(sv.duration_max, sv.duration_min, 30) * greatest(1, coalesce((x->>'qty')::int, 1))), 30))
      into v_walk_dur
      from jsonb_array_elements(p_lines) x
      left join services sv on sv.id = nullif((x->>'service_id')::int, 0);

    insert into appointments(code, customer_id, customer_name, customer_phone, customer_email, book_method, start_at, end_at, technician_id, status, is_walkin, est_subtotal, deposit_required, created_by)
    values ('FN-P' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
            v_cust,
            coalesce(nullif(trim(coalesce(p_walkin_name, '')), ''), nullif(trim(coalesce(v_cust_name, '')), ''), 'Walk-in'),
            v_cust_phone, v_cust_email, 'pos_walkin', v_walk_start, v_walk_start + make_interval(mins => v_walk_dur),
            v_walk_tech, 'service', true, 0, 0, auth.uid())
    returning * into a;
    p_appt := a.id;
  end if;

  for ln in select * from jsonb_array_elements(p_lines) loop
    v_qty := coalesce((ln->>'qty')::int, 1);
    v_unit := (ln->>'unit_price')::numeric;
    if v_unit is null and nullif((ln->>'service_id')::int, 0) is not null then
      select price into v_unit from services where id = (ln->>'service_id')::int;
    end if;
    v_unit := coalesce(v_unit, 0);
    if v_qty < 1 or v_unit < 0 then raise exception 'INVALID_LINE'; end if;
    v_sub := v_sub + round(v_qty * v_unit, 2);
    v_cnt := v_cnt + 1;
  end loop;
  if v_cnt = 0 then raise exception 'LINES_REQUIRED'; end if;

  if v_dtype = 'loyalty' then
    v_loy := customer_loyalty_status(a.customer_id, a.customer_phone);
    v_loy_pct := coalesce((v_loy->>'reward_percent')::int, 0);
    if v_loy_pct not in (5, 10) then
      raise exception 'LOYALTY_NOT_ELIGIBLE';
    end if;
    v_disc := round(v_sub * v_loy_pct / 100.0, 2);
    if v_dwhy = '' then
      v_dwhy := case when v_loy_pct = 10 then 'Loyalty Card (10th visit - 10%)' else 'Loyalty Card (5th visit - 5%)' end;
    end if;
  end if;

  if v_disc > v_sub then v_disc := v_sub; end if;
  v_tot := greatest(0, round(v_sub - v_disc, 2));
  if v_disc > 0 and v_tot < v_dep then raise exception 'DISCOUNT_EXCEEDS_PAID_DEPOSIT'; end if;

  select * into s from sales where appointment_id = p_appt for update;
  if found then
    if s.status <> 'open' then raise exception 'SALE_CLOSED'; end if;
    delete from sale_items where sale_id = s.id;
    update sales
       set customer_id = coalesce(a.customer_id, s.customer_id),
           customer_name = coalesce(nullif(trim(coalesce(a.customer_name, '')), ''), s.customer_name),
           subtotal = v_sub, tax_rate = 0, tax_amount = 0, total = v_tot,
           deposit_applied = v_dep, balance_due = greatest(0, v_tot - v_dep),
           discount_type = v_dtype, discount_amount = v_disc,
           discount_reason = coalesce(v_dwhy, ''), discount_id_no = coalesce(v_did, '')
     where id = s.id
     returning * into s;
  else
    insert into sales(appointment_id, customer_id, customer_name, subtotal, tax_rate, tax_amount, total,
                      deposit_applied, balance_due, discount_type, discount_amount, discount_reason, discount_id_no, created_by)
    values (p_appt, a.customer_id, coalesce(nullif(trim(coalesce(a.customer_name, '')), ''), 'Walk-in'),
            v_sub, 0, 0, v_tot, v_dep, greatest(0, v_tot - v_dep),
            v_dtype, v_disc, coalesce(v_dwhy, ''), coalesce(v_did, ''), auth.uid())
    returning * into s;
  end if;

  for ln in select * from jsonb_array_elements(p_lines) loop
    v_qty := greatest(1, coalesce((ln->>'qty')::int, 1));
    v_unit := (ln->>'unit_price')::numeric;
    v_dur := 30;
    if nullif((ln->>'service_id')::int, 0) is not null then
      select coalesce(v_unit, price), coalesce(duration_max, duration_min, 30)
        into v_unit, v_dur
        from services where id = (ln->>'service_id')::int;
    end if;
    v_unit := coalesce(v_unit, 0);
    v_line_sub := round(v_qty * v_unit, 2);
    v_tech := coalesce(nullif((ln->>'technician_id')::int, 0), a.technician_id);
    v_tech_rate := 0;
    v_tech_name := '';
    if v_tech is not null then
      select coalesce(name, ''), coalesce(commission_rate, 0) into v_tech_name, v_tech_rate from technicians where id = v_tech;
    end if;
    insert into sale_items(sale_id, service_id, name, unit_price, duration_min, technician_id, technician_name, commission_rate)
    values (s.id, nullif((ln->>'service_id')::int, 0),
            left(trim(coalesce(nullif(ln->>'name', ''), (select name from services where id = nullif((ln->>'service_id')::int, 0)), 'Service')), 120),
            v_line_sub, v_dur, v_tech, coalesce(v_tech_name, ''), v_tech_rate);
  end loop;

  perform _finalize_sale_if_paid(s.id);
  select * into s from sales where id = s.id;
  return jsonb_build_object('sale', to_jsonb(s));
end $function$;

revoke all on function public.create_invoice(uuid, text, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.create_invoice(uuid, text, jsonb, jsonb, uuid) to authenticated;
