-- Long services may continue through the lunch break.
-- Before: a booking could not overlap lunch at all, so a 2-hour service could never start in the morning.
-- Now: a booking just can't START during lunch (e.g. 12:00 PM or 12:30 PM); one that starts before lunch may run
-- through it, and its technician stays busy for the whole time. Every other rule is unchanged (open days, days off,
-- opening and closing time, technician and salon capacity, pending reschedule requests).
-- Used by get_available_slots, create_booking_hold, phone bookings and reschedules. Safe to run more than once.

CREATE OR REPLACE FUNCTION public._slot_ok(p_date date, p_start integer, p_dur integer, p_tech integer, p_exclude uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s business_settings%rowtype;
  dow int := extract(dow from p_date);
  t_start timestamptz; t_end timestamptz;
  cap int; busy int;
begin
  select * into s from business_settings;
  if not (dow = any (s.open_days)) then return false; end if;
  if exists (select 1 from days_off where day = p_date) then return false; end if;
  if p_date < manila_today() or p_date > manila_today() + s.booking_window_days then return false; end if;
  if p_start < s.open_min or p_start + p_dur > s.close_min then return false; end if;
  if (p_start - s.open_min) % s.slot_step_min <> 0 then return false; end if;
  if p_start >= s.lunch_start_min and p_start < s.lunch_end_min then return false; end if; -- no start during lunch

  t_start := manila_ts(p_date, p_start);
  t_end   := manila_ts(p_date, p_start + p_dur);
  if t_start <= now() then return false; end if;

  if p_tech is not null then
    if not exists (select 1 from technicians
                   where id = p_tech and active and coalesce(day_off, -1) <> dow) then return false; end if;
    if exists (select 1 from appointments a
               where a.technician_id = p_tech and appt_blocking(a.status)
                 and (p_exclude is null or a.id <> p_exclude)
                 and tstzrange(a.start_at, a.end_at, '[)') && tstzrange(t_start, t_end, '[)')) then return false; end if;
    -- a pending reschedule request holds its requested technician/time until staff decide
    if exists (select 1 from reschedule_requests rr join appointments a on a.id = rr.appointment_id
               where rr.status = 'pending' and rr.new_tech = p_tech and appt_blocking(a.status)
                 and (p_exclude is null or rr.appointment_id <> p_exclude)
                 and tstzrange(rr.new_start, rr.new_end, '[)') && tstzrange(t_start, t_end, '[)')) then return false; end if;
  end if;

  -- salon-wide capacity: working technicians that day, limited by active stations
  select least(
           (select count(*) from technicians where active and coalesce(day_off,-1) <> dow),
           (select count(*) from stations where active)) into cap;
  select count(*) into busy from appointments a
   where appt_blocking(a.status) and (p_exclude is null or a.id <> p_exclude)
     and tstzrange(a.start_at, a.end_at, '[)') && tstzrange(t_start, t_end, '[)');
  busy := busy + (select count(*) from reschedule_requests rr join appointments a on a.id = rr.appointment_id
                   where rr.status = 'pending' and appt_blocking(a.status)
                     and (p_exclude is null or rr.appointment_id <> p_exclude)
                     and tstzrange(rr.new_start, rr.new_end, '[)') && tstzrange(t_start, t_end, '[)'));
  return busy < cap;
end $function$;
