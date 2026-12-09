-- Appointment reminders: the day-before reminder (about 24 hours ahead) plus a new one about 2 hours before.
-- Each reminder is an in-app notice; when the send-notification Edge Function is connected (Database Webhook on
-- public.notifications INSERT), each notice is also emailed to the customer.
-- The job now runs every 15 minutes so the 2-hour reminder goes out on time.
-- Safe to run more than once.

alter table public.appointments
  add column if not exists reminder_2h_sent_at timestamptz;

create index if not exists appointments_due_2h_reminder_idx
  on public.appointments (start_at)
  where status = 'confirmed' and reminder_2h_sent_at is null;

create or replace function public.send_due_reminders()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  a record;
  v_when text;
  v_count int := 0;
begin
  -- Day-before reminder: bookings starting 3 to 26 hours from now (closer ones get the 2-hour reminder instead).
  for a in
    select id, code, customer_id, start_at
      from appointments
     where status = 'confirmed'
       and reminder_24h_sent_at is null
       and start_at >= now() + interval '3 hours'
       and start_at <= now() + interval '26 hours'
     for update skip locked
  loop
    v_when := to_char(a.start_at at time zone 'Asia/Manila', 'FMDay, Mon DD "at" FMHH12:MI AM');
    update appointments set reminder_24h_sent_at = now() where id = a.id;
    perform _notify(a.customer_id, a.id, 'reminder',
      'Reminder: your Fairytale Nails booking ' || a.code || ' is on ' || v_when
      || ' at 16 Holy Spirit Drive, Don Antonio, QC. See you soon!');
    perform log_appt(a.id, '24-hour appointment reminder sent', 'System');
    v_count := v_count + 1;
  end loop;

  -- 2-hour reminder: bookings starting within the next 2 hours (not ones booked in the last 30 minutes).
  for a in
    select id, code, customer_id, start_at
      from appointments
     where status = 'confirmed'
       and reminder_2h_sent_at is null
       and start_at > now()
       and start_at <= now() + interval '2 hours'
       and created_at <= now() - interval '30 minutes'
     for update skip locked
  loop
    v_when := to_char(a.start_at at time zone 'Asia/Manila', 'FMHH12:MI AM');
    update appointments set reminder_2h_sent_at = now() where id = a.id;
    perform _notify(a.customer_id, a.id, 'reminder_soon',
      'Your Fairytale Nails booking ' || a.code || ' starts today at ' || v_when
      || '. Please arrive a few minutes early. If you can''t make it, contact the salon as soon as possible.');
    perform log_appt(a.id, '2-hour appointment reminder sent', 'System');
    v_count := v_count + 1;
  end loop;

  return v_count;
end $function$;

revoke all on function public.send_due_reminders() from public, anon;
grant execute on function public.send_due_reminders() to authenticated;

-- Run every 15 minutes with pg_cron when available (replaces the hourly job).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'send-24h-reminders';
    perform cron.schedule('send-24h-reminders', '*/15 * * * *', 'select public.send_due_reminders();');
  end if;
exception when others then
  null;
end $$;
