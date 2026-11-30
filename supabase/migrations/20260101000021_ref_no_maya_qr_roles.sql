-- 1. Receipts carry the GCash / Maya reference number (read from the receipt on the customer's device, editable).
-- 2. A separate Maya QR code next to the GCash one.
-- 3. One account per module: owner and staff logins are no longer also customer accounts, so editing a profile on the
--    customer site can't change the name shown in the owner or staff portal. (Data stays connected; it's one database.)
-- Safe to run more than once.

-- 1. Reference numbers -----------------------------------------------------------------------------------------------
alter table public.payments add column if not exists reference_no text;
create index if not exists payments_reference_no_idx on public.payments (reference_no) where reference_no is not null;

drop function if exists public.submit_payment_receipt(uuid, text, text, text);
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
  v_ref text := upper(regexp_replace(coalesce(p_ref, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_option not in ('down','full') then raise exception 'INVALID_OPTION'; end if;
  if p_method not in ('gcash','maya') then raise exception 'INVALID_METHOD'; end if;
  if p_path is null or p_path not like uid::text || '/%' then raise exception 'INVALID_RECEIPT'; end if;
  if length(v_ref) not between 6 and 30 then raise exception 'REFERENCE_REQUIRED'; end if;

  perform expire_holds();
  select * into a from appointments where id = p_appt and customer_id = uid for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'held' then raise exception 'HOLD_EXPIRED'; end if;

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
    update payments set receipt_path = p_path, pay_option = p_option, method = p_method, amount = v_amount, reference_no = v_ref, created_at = now()
     where id = pay.id returning * into pay;
  else
    insert into payments(appointment_id, kind, method, provider, amount, status, idempotency_key, receipt_path, pay_option, reference_no)
    values (a.id, 'deposit', p_method, 'manual', v_amount, 'pending', 'rcpt:' || a.id || ':' || gen_random_uuid(), p_path, p_option, v_ref)
    returning * into pay;
  end if;

  -- Stop the expiry clock while staff check it (a held appointment must keep a hold_expires_at, so use infinity).
  update appointments set hold_expires_at = 'infinity' where id = a.id;
  perform log_appt(a.id, 'Receipt uploaded (' || case p_option when 'full' then 'full payment' else 'down payment' end
                         || ', ' || p_method || ', ref ' || v_ref || ', PHP ' || v_amount || '), waiting for staff to confirm');
  return jsonb_build_object('payment', to_jsonb(pay));
end $function$;
revoke all on function public.submit_payment_receipt(uuid, text, text, text, text) from public, anon;
grant execute on function public.submit_payment_receipt(uuid, text, text, text, text) to authenticated;

-- 2. Maya QR ------------------------------------------------------------------------------------------------------------
alter table public.business_settings add column if not exists pay_maya_qr_path text;

-- 3. Owner / staff accounts are not customer accounts ----------------------------------------------------------------
delete from public.user_roles r
 where r.role = 'customer'
   and exists (select 1 from public.user_roles o where o.user_id = r.user_id and o.role in ('owner', 'staff'));
