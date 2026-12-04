-- Automatic No-Show for confirmed appointments whose scheduled time + grace period has passed without check-in.
--   * Only affects status = 'confirmed' (never touches checked-in 'waiting', 'service', or 'completed' bookings).
--   * Default grace period: 15 minutes after start_at (configurable in business_settings.noshow_grace_minutes).
--   * Logs to appointment_history, withdraws any pending reschedule request, and notifies the customer.
--   * Runs automatically every 5 minutes via pg_cron (if enabled) AND whenever Staff / Owner portals load.
-- Safe to run more than once.

alter table public.business_settings
  add column if not exists noshow_grace_minutes integer not null default 15
    check (noshow_grace_minutes between 0 and 240);

create or replace function public.auto_mark_noshows()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_grace int := 15;
  a record;
  v_count int := 0;
begin
  select coalesce(noshow_grace_minutes, 15) into v_grace from business_settings where id;

  for a in
    select id, code, customer_id, start_at
      from appointments
     where status = 'confirmed'
       and start_at + make_interval(mins => v_grace) <= now()
     for update skip locked
  loop
    update appointments
       set status = 'noshow'
     where id = a.id;

    update reschedule_requests
       set status = 'withdrawn', reviewed_at = now()
     where appointment_id = a.id and status = 'pending';

    perform log_appt(a.id,
      'Automatically marked as no-show (' || v_grace || ' min past scheduled time without check-in)',
      'System');

    perform _notify(a.customer_id, a.id, 'noshow',
      'Your booking ' || a.code || ' was automatically marked as a no-show because the scheduled time passed without check-in.');

    v_count := v_count + 1;
  end loop;

  return v_count;
end $function$;

revoke all on function public.auto_mark_noshows() from public, anon;
grant execute on function public.auto_mark_noshows() to authenticated;

-- Schedule every 5 minutes with pg_cron when available in this Supabase project.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'auto-mark-noshows';
    perform cron.schedule('auto-mark-noshows', '*/5 * * * *', 'select public.auto_mark_noshows();');
  end if;
exception when others then
  -- pg_cron not enabled or restricted; portal calls still trigger auto_mark_noshows() automatically.
  null;
end $$;
