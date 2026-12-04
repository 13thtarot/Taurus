-- Priority 1 salon flow improvements:
--   1. staff_reschedule_appointment(): lets staff / owner move an existing confirmed or waiting booking to a new
--      date, time and technician while keeping its linked deposit/payment intact.
--   2. staff_request_receipt_reupload(): lets staff / owner ask a customer to upload a clearer or corrected
--      GCash / Maya receipt without cancelling the booking (grants a 15-minute grace window by default).
-- Safe to run more than once.

-- 1. Staff / owner: reschedule an appointment directly ----------------------------------------------------------
create or replace function public.staff_reschedule_appointment(
  p_appt uuid, p_date date, p_start_min integer, p_tech integer, p_reason text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  a appointments%rowtype;
  v_dur int;
  v_tech int := nullif(p_tech, 0);
  v_old text;
  v_new text;
  v_why text := left(trim(coalesce(p_reason, '')), 200);
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select * into a from appointments where id = p_appt for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status not in ('confirmed', 'waiting') then raise exception 'NOT_RESCHEDULABLE'; end if;

  v_dur := greatest(15, round(extract(epoch from (a.end_at - a.start_at)) / 60)::int);
  v_old := to_char(a.start_at at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM');

  perform expire_holds();
  perform pg_advisory_xact_lock(hashtextextended('slots:' || p_date::text, 0));
  if not _slot_ok(p_date, p_start_min, v_dur, v_tech, a.id) then raise exception 'SLOT_UNAVAILABLE'; end if;

  begin
    update appointments
       set start_at = manila_ts(p_date, p_start_min),
           end_at = manila_ts(p_date, p_start_min + v_dur),
           technician_id = v_tech,
           station_id = null,
           status = 'confirmed',
           book_method = case when v_tech is null then 'time' else 'tech' end
     where id = a.id
     returning * into a;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  -- Close any pending customer reschedule request since staff already moved the booking.
  update reschedule_requests
     set status = 'withdrawn', reviewed_by = auth.uid(), reviewed_at = now()
   where appointment_id = a.id and status = 'pending';

  v_new := to_char(a.start_at at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM');
  perform log_appt(a.id, 'Rescheduled by salon from ' || v_old || ' to ' || v_new
                         || case when v_why <> '' then ' (' || v_why || ')' else '' end);
  perform _notify(a.customer_id, a.id, 'rescheduled',
    'The salon moved your booking ' || a.code || ' to ' || v_new || '.'
    || case when v_why <> '' then ' Note: ' || v_why else '' end);

  return jsonb_build_object('appointment', to_jsonb(a));
end $function$;

revoke all on function public.staff_reschedule_appointment(uuid, date, integer, integer, text) from public, anon;
grant execute on function public.staff_reschedule_appointment(uuid, date, integer, integer, text) to authenticated;

-- 2. Staff / owner: ask customer to re-upload a clearer receipt (keeps the slot held) ---------------------------
create or replace function public.staff_request_receipt_reupload(
  p_payment uuid, p_reason text default '', p_grace_minutes integer default 15)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  pay payments%rowtype;
  a appointments%rowtype;
  v_why text := left(trim(coalesce(p_reason, '')), 200);
  v_mins int := greatest(5, least(coalesce(p_grace_minutes, 15), 60));
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if length(v_why) < 3 then raise exception 'REASON_REQUIRED'; end if;

  select * into pay from payments where id = p_payment for update;
  if not found or pay.provider <> 'manual' then raise exception 'NOT_FOUND'; end if;
  if pay.status <> 'pending' then raise exception 'ALREADY_REVIEWED'; end if;

  select * into a from appointments where id = pay.appointment_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'held' then raise exception 'NOT_AWAITING_PAYMENT'; end if;

  update payments
     set status = 'failed',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         reject_reason = v_why
   where id = pay.id
   returning * into pay;

  -- Keep the appointment held with a fresh grace window so the customer can re-upload without losing the slot.
  update appointments
     set hold_expires_at = now() + make_interval(mins => v_mins)
   where id = a.id
   returning * into a;

  perform log_appt(a.id, 'Asked customer to re-upload receipt (' || v_mins || ' min window): ' || v_why);
  perform _notify(a.customer_id, a.id, 'receipt_reupload',
    'Please upload a clearer receipt for booking ' || a.code || ' within ' || v_mins || ' minutes: ' || v_why);

  return jsonb_build_object('payment', to_jsonb(pay), 'appointment', to_jsonb(a));
end $function$;

revoke all on function public.staff_request_receipt_reupload(uuid, text, integer) from public, anon;
grant execute on function public.staff_request_receipt_reupload(uuid, text, integer) to authenticated;
