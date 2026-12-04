-- Customer Reviews & Ratings, Digital Loyalty Card (5th visit = 5% off, 10th visit = 10% off),
-- and Owner Commission Payout Tracking ("Mark as Paid").
-- Safe to run more than once.

-- 1. Customer Reviews & Ratings ---------------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null default '',
  technician_id integer references public.technicians(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '',
  featured boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists reviews_featured_idx on public.reviews (created_at desc) where featured;
create index if not exists reviews_tech_idx on public.reviews (technician_id);

alter table public.reviews enable row level security;
drop policy if exists "reviews read public featured" on public.reviews;
create policy "reviews read public featured" on public.reviews for select to anon, authenticated
  using (featured = true or customer_id = auth.uid() or public.is_staff());
drop policy if exists "reviews owner update" on public.reviews;
create policy "reviews owner update" on public.reviews for update to authenticated
  using (exists (select 1 from user_roles where user_id = auth.uid() and role = 'owner'))
  with check (exists (select 1 from user_roles where user_id = auth.uid() and role = 'owner'));

create or replace function public.submit_review(p_appt uuid, p_rating integer, p_comment text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  a appointments%rowtype;
  r reviews%rowtype;
begin
  if uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'INVALID_RATING'; end if;

  select * into a from appointments where id = p_appt and customer_id = uid;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'completed' then raise exception 'NOT_COMPLETED'; end if;

  insert into reviews(appointment_id, customer_id, customer_name, technician_id, rating, comment)
  values (a.id, uid, a.customer_name, a.technician_id, p_rating::smallint, left(trim(coalesce(p_comment, '')), 500))
  on conflict (appointment_id) do update
    set rating = excluded.rating,
        comment = excluded.comment
  returning * into r;

  return to_jsonb(r);
end $function$;

revoke all on function public.submit_review(uuid, integer, text) from public, anon;
grant execute on function public.submit_review(uuid, integer, text) to authenticated;

-- 2. Digital Loyalty Card (5th visit = 5% off, 10th visit = 10% off, 10-stamp repeating cycle) ------------------
alter table public.sales drop constraint if exists sales_discount_type_check;
alter table public.sales
  add constraint sales_discount_type_check
  check (discount_type in ('none','senior','pwd','promo','manual','loyalty'));

create or replace function public.customer_loyalty_status(p_customer uuid)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public'
as $function$
declare
  v_done int := 0;
  v_stamps int;
  v_next int;
  v_pct int;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if auth.uid() <> p_customer and not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;

  select count(*) into v_done
    from appointments
   where customer_id = p_customer
     and status = 'completed';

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

revoke all on function public.customer_loyalty_status(uuid) from public, anon;
grant execute on function public.customer_loyalty_status(uuid) to authenticated;

-- Update create_invoice() to support discount_type = 'loyalty' (5% or 10% recorded directly on sales)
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
  if v_dtype not in ('none','senior','pwd','promo','manual','loyalty') then raise exception 'INVALID_DISCOUNT'; end if;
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

  if v_dtype in ('senior', 'pwd') then
    if length(v_did) < 3 then raise exception 'DISCOUNT_ID_REQUIRED'; end if;
    v_vatable := v_sub / (1 + st.tax_rate);
    v_tot := round(v_vatable * 0.80, 2);
    v_tax := 0;
    v_disc := round(v_sub - v_tot, 2);
    if v_dwhy = '' then v_dwhy := case v_dtype when 'senior' then 'Senior Citizen (20% + VAT exempt)' else 'PWD (20% + VAT exempt)' end; end if;
  elsif v_dtype = 'loyalty' then
    if v_dval not in (5, 10) then raise exception 'INVALID_DISCOUNT'; end if;
    v_disc := round(v_sub * v_dval / 100, 2);
    v_tot := greatest(0, round(v_sub - v_disc, 2));
    v_tax := round(v_tot - v_tot / (1 + st.tax_rate), 2);
    if v_dwhy = '' then
      v_dwhy := case when v_dval = 10 then 'Loyalty Card (10th visit - 10%)' else 'Loyalty Card (5th visit - 5%)' end;
    end if;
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

-- 3. Owner Commission Payout Tracking ("Mark as Paid") ----------------------------------------------------------
create table if not exists public.commission_payouts (
  id uuid primary key default gen_random_uuid(),
  technician_id integer not null references public.technicians(id) on delete cascade,
  period_from date not null,
  period_to date not null,
  service_count integer not null default 0,
  sales_base numeric not null default 0,
  commission_total numeric not null default 0,
  method text not null default 'cash' check (method in ('cash','gcash','maya','bank_transfer')),
  notes text not null default '',
  paid_by uuid references auth.users(id),
  paid_at timestamptz not null default now(),
  unique (technician_id, period_from, period_to)
);

alter table public.commission_payouts enable row level security;
drop policy if exists "commission payouts owner read" on public.commission_payouts;
create policy "commission payouts owner read" on public.commission_payouts for select to authenticated
  using (exists (select 1 from user_roles where user_id = auth.uid() and role = 'owner'));

create or replace function public.owner_record_commission_payout(
  p_tech integer, p_from date, p_to date,
  p_service_count integer, p_sales_base numeric, p_commission_total numeric,
  p_method text default 'cash', p_notes text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  cp commission_payouts%rowtype;
begin
  if not exists (select 1 from user_roles where user_id = auth.uid() and role = 'owner') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_from > p_to then raise exception 'INVALID_RANGE'; end if;
  if p_method not in ('cash','gcash','maya','bank_transfer') then raise exception 'INVALID_METHOD'; end if;

  insert into commission_payouts(
    technician_id, period_from, period_to, service_count, sales_base, commission_total, method, notes, paid_by, paid_at)
  values (
    p_tech, p_from, p_to, greatest(0, coalesce(p_service_count, 0)),
    greatest(0, coalesce(p_sales_base, 0)), greatest(0, coalesce(p_commission_total, 0)),
    p_method, left(trim(coalesce(p_notes, '')), 300), auth.uid(), now())
  on conflict (technician_id, period_from, period_to) do update set
    service_count = excluded.service_count,
    sales_base = excluded.sales_base,
    commission_total = excluded.commission_total,
    method = excluded.method,
    notes = excluded.notes,
    paid_by = excluded.paid_by,
    paid_at = excluded.paid_at
  returning * into cp;

  return to_jsonb(cp);
end $function$;

revoke all on function public.owner_record_commission_payout(integer, date, date, integer, numeric, numeric, text, text) from public, anon;
grant execute on function public.owner_record_commission_payout(integer, date, date, integer, numeric, numeric, text, text) to authenticated;
