-- Automated 24-hour appointment reminders for confirmed bookings.
--   * Sends one reminder per confirmed appointment starting between 2 hours and 26 hours from now.
--   * Creates an in-app notification (and triggers the send-notification email Edge Function when wired).
--   * Runs hourly via pg_cron (if enabled) AND silently when Staff / Owner portals load.
-- Safe to run more than once.

alter table public.appointments
  add column if not exists reminder_24h_sent_at timestamptz;

create index if not exists appointments_due_reminder_idx
  on public.appointments (start_at)
  where status = 'confirmed' and reminder_24h_sent_at is null;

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
  for a in
    select id, code, customer_id, start_at
      from appointments
     where status = 'confirmed'
       and reminder_24h_sent_at is null
       and start_at >= now() + interval '2 hours'
       and start_at <= now() + interval '26 hours'
     for update skip locked
  loop
    v_when := to_char(a.start_at at time zone 'Asia/Manila', 'Mon DD, YYYY at HH12:MI AM');

    update appointments
       set reminder_24h_sent_at = now()
     where id = a.id;

    perform _notify(a.customer_id, a.id, 'reminder',
      'Reminder: your Fairytale Nails booking ' || a.code || ' is coming up on ' || v_when
      || ' at 16 Holy Spirit Drive, Don Antonio, QC. See you soon!');

    perform log_appt(a.id, '24-hour appointment reminder sent', 'System');
    v_count := v_count + 1;
  end loop;

  return v_count;
end $function$;

revoke all on function public.send_due_reminders() from public, anon;
grant execute on function public.send_due_reminders() to authenticated;

-- Schedule hourly with pg_cron when available.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'send-24h-reminders';
    perform cron.schedule('send-24h-reminders', '0 * * * *', 'select public.send_due_reminders();');
  end if;
exception when others then
  null;
end $$;
