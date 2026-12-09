-- Down payment threshold lowered from PHP 500 to PHP 250.
-- A booking whose estimated total is under PHP 250 is paid in full (no down payment option);
-- PHP 250 and up may pay the down payment or the full amount.
-- Matches DP_MIN in web/js/pages/customer.js and PB_DP_MIN in web/js/pages/phonebook.js.
-- Same function as migration 0038 with only the threshold changed. Safe to run more than once.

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

  -- Bookings under PHP 250 have no down payment option: they are always paid in full.
  if a.est_subtotal > 0 and a.est_subtotal < 250 then p_option := 'full'; end if;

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
