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
