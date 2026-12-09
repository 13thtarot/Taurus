-- Phone-based Walk-in Loyalty Tracking, Auto-Linking on Signup (TC-01 / TC-02 / TC-05),
-- and Counter GCash 13-Digit Reference Number Enforcement (TC-06 / QA #5).
-- Safe to run more than once.

-- 1. Phone-based Loyalty Status (counts by customer_id AND/OR normalized 11-digit mobile number) --------------
drop function if exists public.customer_loyalty_status(uuid);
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
    return jsonb_build_object('completed_visits', 0, 'cycle_stamps', 0, 'next_visit_no', 1, 'reward_percent', 0);
  end if;

  select count(*) into v_done
    from appointments
   where status = 'completed'
     and (
       (p_customer is not null and customer_id = p_customer)
       or (v_phone ~ '^09\d{9}$' and regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g') = v_phone)
     );

  v_stamps := v_done % 10;
  v_next := v_stamps + 1;
  v_pct := case when v_next = 5 then 5 when v_next = 10 then 10 else 0 end;

  return jsonb_build_object(
    'completed_visits', v_done,
    'cycle_stamps', v_stamps,
    'next_visit_no', v_next,
    'reward_percent', v_pct
  );
end $function$;

revoke all on function public.customer_loyalty_status(uuid, text) from public, anon;
grant execute on function public.customer_loyalty_status(uuid, text) to authenticated;

-- 2. Auto-Link Prior Walk-in Visits When Customer Registers / Saves Phone Number (TC-02) ----------------------
create or replace function public.link_walkin_history_by_phone()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_phone text := regexp_replace(coalesce(new.phone, ''), '\D', '', 'g');
begin
  if v_phone !~ '^09\d{9}$' then return new; end if;

  update appointments
     set customer_id = new.id
   where customer_id is null
     and regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g') = v_phone;

  update sales s
     set customer_id = new.id
    from appointments a
   where s.appointment_id = a.id
     and s.customer_id is null
     and a.customer_id = new.id;

  return new;
end $function$;

drop trigger if exists trg_profiles_link_walkin_history on public.profiles;
create trigger trg_profiles_link_walkin_history
  after insert or update of phone on public.profiles
  for each row execute function public.link_walkin_history_by_phone();

-- 3. Update create_invoice() so Loyalty 5% / 10% verifies by customer_id OR mobile number (TC-05) ------------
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
  cfg business_settings%rowtype;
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
  v_dval numeric := coalesce((p_discount->>'value')::numeric, 0);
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

  select * into cfg from business_settings where id;
  v_rate := coalesce(cfg.tax_rate, 0);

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

  -- Verify Loyalty Card eligibility by customer_id OR mobile number (5th visit = 5%, 10th visit = 10%)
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
  v_tax := case when v_rate > 0 then round(v_tot - (v_tot / (1 + v_rate)), 2) else 0 end;

  select * into s from sales where appointment_id = p_appt for update;
  if found then
    if s.status <> 'open' then raise exception 'SALE_CLOSED'; end if;
    delete from sale_items where sale_id = s.id;
    update sales
       set customer_id = coalesce(a.customer_id, s.customer_id),
           customer_name = coalesce(nullif(trim(coalesce(a.customer_name, '')), ''), s.customer_name),
           subtotal = v_sub, tax_rate = v_rate, tax_amount = v_tax, total = v_tot,
           deposit_applied = v_dep, balance_due = greatest(0, v_tot - v_dep),
           discount_type = v_dtype, discount_amount = v_disc,
           discount_reason = coalesce(v_dwhy, ''), discount_id_no = coalesce(v_did, '')
     where id = s.id
     returning * into s;
  else
    insert into sales(appointment_id, customer_id, customer_name, subtotal, tax_rate, tax_amount, total,
                      deposit_applied, balance_due, discount_type, discount_amount, discount_reason, discount_id_no, created_by)
    values (p_appt, a.customer_id, coalesce(nullif(trim(coalesce(a.customer_name, '')), ''), 'Walk-in'),
            v_sub, v_rate, v_tax, v_tot, v_dep, greatest(0, v_tot - v_dep),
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

-- 4. Counter Payment With Required 13-Digit GCash Reference Number (TC-06 / QA #5) ---------------------------
create or replace function public.record_counter_payment_with_ref(
  p_sale uuid,
  p_amount numeric,
  p_method text,
  p_idem text,
  p_ref text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_method text := lower(trim(coalesce(p_method, '')));
  v_ref text := regexp_replace(coalesce(p_ref, ''), '[^0-9]', '', 'g');
  v_res jsonb;
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_method in ('gcash', 'gcash_counter') and v_ref !~ '^[0-9]{13}$' then
    raise exception 'REFERENCE_REQUIRED';
  end if;

  v_res := public.record_counter_payment(p_sale, p_amount, p_method, p_idem);

  if v_method in ('gcash', 'gcash_counter') and v_ref ~ '^[0-9]{13}$' then
    update payments
       set reference_no = v_ref
     where idempotency_key like '%' || p_idem || '%'
        or (
          id = (
            select id from payments
             where sale_id = p_sale
               and method = v_method
               and status = 'paid'
             order by created_at desc
             limit 1
          )
        );
  end if;

  return v_res;
end $function$;

revoke all on function public.record_counter_payment_with_ref(uuid, numeric, text, text, text) from public, anon;
grant execute on function public.record_counter_payment_with_ref(uuid, numeric, text, text, text) to authenticated;
