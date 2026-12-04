-- Priority 2 salon operations:
--   1. POS discounts (Senior Citizen / PWD 20% + VAT-exempt, Promo / Manual discounts with logged reason).
--   2. End-of-Day (EOD) shift reconciliation (expected vs. counted totals by payment method).
-- Safe to run more than once.

-- 1. POS discounts on sales -------------------------------------------------------------------------------------
alter table public.sales
  add column if not exists discount_type   text not null default 'none' check (discount_type in ('none','senior','pwd','promo','manual')),
  add column if not exists discount_amount numeric not null default 0 check (discount_amount >= 0),
  add column if not exists discount_reason text not null default '',
  add column if not exists discount_id_no  text not null default '';

drop function if exists public.create_invoice(uuid, text, jsonb);

create or replace function public.create_invoice(
  p_appt uuid, p_walkin_name text, p_lines jsonb, p_discount jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  st business_settings%rowtype; a appointments%rowtype; s sales%rowtype;
  ln jsonb; sv services%rowtype; tc technicians%rowtype;
  v_price numeric; v_sub numeric := 0; v_tax numeric; v_tot numeric; v_dep numeric := 0;
  v_dur int := 0; appt_id uuid := p_appt;
  v_dtype text := lower(trim(coalesce(p_discount->>'type', 'none')));
  v_dmode text := lower(trim(coalesce(p_discount->>'mode', 'amount')));
  v_dval  numeric := coalesce(nullif(p_discount->>'value', '')::numeric, 0);
  v_dwhy  text := left(trim(coalesce(p_discount->>'reason', '')), 200);
  v_did   text := left(trim(coalesce(p_discount->>'id_no', '')), 60);
  v_disc  numeric := 0;
  v_vatable numeric;
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then raise exception 'NO_LINES'; end if;
  if v_dtype not in ('none','senior','pwd','promo','manual') then raise exception 'INVALID_DISCOUNT'; end if;
  select * into st from business_settings;

  if appt_id is null then
    if length(trim(coalesce(p_walkin_name,''))) < 2 then raise exception 'NAME_REQUIRED'; end if;
    insert into appointments(code, customer_name, book_method, start_at, end_at, status, is_walkin, created_by)
    values ('FN-W' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,5)), trim(p_walkin_name), 'walkin',
            date_trunc('minute', now()), date_trunc('minute', now()) + interval '30 minutes', 'service', true, auth.uid())
    returning id into appt_id;
  end if;

  select * into a from appointments where id = appt_id for update;
  if not found or a.status not in ('confirmed','waiting','service') then raise exception 'NOT_BILLABLE'; end if;

  select * into s from sales where appointment_id = appt_id for update;
  if found then
    if s.status <> 'open' or _balance_paid(s.id) > 0 then raise exception 'INVOICE_LOCKED'; end if;
    delete from sale_items where sale_id = s.id;
  end if;

  -- compute lines first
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
    v_sub := v_sub + v_price; v_dur := v_dur + coalesce(sv.duration_max, sv.duration_min);
  end loop;

  -- VAT-inclusive pricing with optional Senior/PWD (VAT-exempt + 20% off) or Promo/Manual discount
  if v_dtype in ('senior', 'pwd') then
    if length(v_did) < 3 then raise exception 'DISCOUNT_ID_REQUIRED'; end if;
    v_vatable := v_sub / (1 + st.tax_rate);
    v_tot := round(v_vatable * 0.80, 2);
    v_tax := 0;
    v_disc := round(v_sub - v_tot, 2);
    if v_dwhy = '' then v_dwhy := case v_dtype when 'senior' then 'Senior Citizen (20% + VAT exempt)' else 'PWD (20% + VAT exempt)' end; end if;
  elsif v_dtype in ('promo', 'manual') then
    if v_dval <= 0 then raise exception 'INVALID_DISCOUNT'; end if;
    if length(v_dwhy) < 3 then raise exception 'REASON_REQUIRED'; end if;
    v_disc := case when v_dmode = 'percent' then round(v_sub * least(v_dval, 100) / 100, 2) else round(least(v_dval, v_sub), 2) end;
    v_tot := greatest(0, round(v_sub - v_disc, 2));
    v_tax := round(v_tot - v_tot / (1 + st.tax_rate), 2);
  else
    v_dtype := 'none'; v_dwhy := ''; v_did := ''; v_disc := 0;
    v_tot := v_sub;
    v_tax := round(v_sub - v_sub / (1 + st.tax_rate), 2);
  end if;

  v_dep := least(_deposit_paid(appt_id), v_tot);

  if s.id is null then
    insert into sales(appointment_id, customer_id, customer_name, subtotal, tax_rate, tax_amount, total,
                      deposit_applied, balance_due, discount_type, discount_amount, discount_reason, discount_id_no, created_by)
    values (appt_id, a.customer_id, a.customer_name, v_sub, case when v_dtype in ('senior','pwd') then 0 else st.tax_rate end,
            v_tax, v_tot, v_dep, v_tot - v_dep, v_dtype, v_disc, v_dwhy, v_did, auth.uid())
    returning * into s;
  else
    update sales
       set subtotal = v_sub,
           tax_rate = case when v_dtype in ('senior','pwd') then 0 else st.tax_rate end,
           tax_amount = v_tax,
           total = v_tot,
           deposit_applied = v_dep,
           balance_due = v_tot - v_dep,
           discount_type = v_dtype,
           discount_amount = v_disc,
           discount_reason = v_dwhy,
           discount_id_no = v_did
     where id = s.id
     returning * into s;
  end if;

  insert into sale_items(sale_id, service_id, name, unit_price, duration_min, technician_id, technician_name, commission_rate)
  select s.id, service_id, name, price, dur, tech, tname, rate from _il;

  update appointments set status = 'service' where id = appt_id and status in ('confirmed','waiting');
  perform log_appt(appt_id, 'Invoice generated: total PHP ' || v_tot
    || case when v_disc > 0 then ' (discount PHP ' || v_disc || ': ' || v_dwhy || ')' else '' end
    || ', deposit applied PHP ' || v_dep || ', balance PHP ' || (v_tot - v_dep));

  if s.balance_due = 0 then perform _finalize_sale_if_paid(s.id); end if;
  select * into s from sales where id = s.id;
  return to_jsonb(s);
end $function$;

revoke all on function public.create_invoice(uuid, text, jsonb, jsonb) from public, anon;
grant execute on function public.create_invoice(uuid, text, jsonb, jsonb) to authenticated;

-- 2. End-of-Day (EOD) Shift Reconciliation ----------------------------------------------------------------------
create table if not exists public.shift_closings (
  id uuid primary key default gen_random_uuid(),
  business_day date not null unique,
  expected_cash  numeric not null default 0,
  expected_gcash numeric not null default 0,
  expected_maya  numeric not null default 0,
  expected_card  numeric not null default 0,
  expected_bank  numeric not null default 0,
  expected_total numeric not null default 0,
  actual_cash    numeric not null default 0,
  actual_gcash   numeric not null default 0,
  actual_maya    numeric not null default 0,
  actual_card    numeric not null default 0,
  actual_bank    numeric not null default 0,
  actual_total   numeric not null default 0,
  variance       numeric not null default 0,
  notes          text not null default '',
  closed_by      uuid references auth.users(id),
  closed_at      timestamptz not null default now()
);

alter table public.shift_closings enable row level security;
drop policy if exists "shift closings read staff" on public.shift_closings;
create policy "shift closings read staff" on public.shift_closings for select to authenticated
  using (public.is_staff());

create or replace function public.eod_expected(p_day date)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public'
as $function$
declare
  v_from timestamptz := manila_ts(p_day, 0);
  v_to   timestamptz := manila_ts(p_day + 1, 0);
  v_cash numeric := 0; v_gcash numeric := 0; v_maya numeric := 0; v_card numeric := 0; v_bank numeric := 0;
  v_cnt  int := 0;
  cl shift_closings%rowtype;
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;

  select
    coalesce(sum(case when method = 'cash' then amount else 0 end), 0),
    coalesce(sum(case when method in ('gcash','gcash_counter','test_gcash') then amount else 0 end), 0),
    coalesce(sum(case when method in ('maya','maya_counter') then amount else 0 end), 0),
    coalesce(sum(case when method in ('card','card_terminal') then amount else 0 end), 0),
    coalesce(sum(case when method = 'bank_transfer' then amount else 0 end), 0),
    count(*)
  into v_cash, v_gcash, v_maya, v_card, v_bank, v_cnt
  from payments
  where status = 'paid'
    and coalesce(paid_at, created_at) >= v_from
    and coalesce(paid_at, created_at) < v_to;

  select * into cl from shift_closings where business_day = p_day;

  return jsonb_build_object(
    'day', p_day,
    'expected', jsonb_build_object(
      'cash', v_cash, 'gcash', v_gcash, 'maya', v_maya, 'card', v_card, 'bank', v_bank,
      'total', v_cash + v_gcash + v_maya + v_card + v_bank,
      'count', v_cnt
    ),
    'closing', case when cl.id is null then null else to_jsonb(cl) end
  );
end $function$;

create or replace function public.staff_close_shift(
  p_day date,
  p_actual_cash numeric, p_actual_gcash numeric, p_actual_maya numeric,
  p_actual_card numeric, p_actual_bank numeric, p_notes text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  exp jsonb;
  ec numeric; eg numeric; em numeric; ek numeric; eb numeric; et numeric;
  ac numeric := greatest(0, coalesce(p_actual_cash, 0));
  ag numeric := greatest(0, coalesce(p_actual_gcash, 0));
  am numeric := greatest(0, coalesce(p_actual_maya, 0));
  ak numeric := greatest(0, coalesce(p_actual_card, 0));
  ab numeric := greatest(0, coalesce(p_actual_bank, 0));
  at numeric;
  cl shift_closings%rowtype;
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  exp := (eod_expected(p_day))->'expected';
  ec := (exp->>'cash')::numeric; eg := (exp->>'gcash')::numeric; em := (exp->>'maya')::numeric;
  ek := (exp->>'card')::numeric; eb := (exp->>'bank')::numeric; et := (exp->>'total')::numeric;
  at := ac + ag + am + ak + ab;

  insert into shift_closings(
    business_day, expected_cash, expected_gcash, expected_maya, expected_card, expected_bank, expected_total,
    actual_cash, actual_gcash, actual_maya, actual_card, actual_bank, actual_total,
    variance, notes, closed_by, closed_at)
  values (
    p_day, ec, eg, em, ek, eb, et,
    ac, ag, am, ak, ab, at,
    at - et, left(trim(coalesce(p_notes, '')), 500), auth.uid(), now())
  on conflict (business_day) do update set
    expected_cash = excluded.expected_cash, expected_gcash = excluded.expected_gcash,
    expected_maya = excluded.expected_maya, expected_card = excluded.expected_card,
    expected_bank = excluded.expected_bank, expected_total = excluded.expected_total,
    actual_cash = excluded.actual_cash, actual_gcash = excluded.actual_gcash,
    actual_maya = excluded.actual_maya, actual_card = excluded.actual_card,
    actual_bank = excluded.actual_bank, actual_total = excluded.actual_total,
    variance = excluded.variance, notes = excluded.notes,
    closed_by = excluded.closed_by, closed_at = excluded.closed_at
  returning * into cl;

  return to_jsonb(cl);
end $function$;

revoke all on function public.eod_expected(date) from public, anon;
grant execute on function public.eod_expected(date) to authenticated;
revoke all on function public.staff_close_shift(date, numeric, numeric, numeric, numeric, numeric, text) from public, anon;
grant execute on function public.staff_close_shift(date, numeric, numeric, numeric, numeric, numeric, text) to authenticated;
