-- Instant walk-in booking: records the exact time the customer walked in (now()), sets is_walkin = true,
-- status = 'waiting', and checks technician availability right now (no 30-min schedule slot alignment needed).
-- Safe to run more than once.

create or replace function public.staff_create_walkin(
  p_service_ids integer[], p_tech integer,
  p_name text, p_phone text, p_email text, p_notes text, p_idem text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  a appointments%rowtype;
  v_dur int; v_price numeric; v_n int;
  v_tech int := nullif(p_tech, 0);
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email text := lower(trim(coalesce(p_email, '')));
  v_start timestamptz := date_trunc('minute', now());
  v_end timestamptz;
  v_dow int := extract(dow from (v_start at time zone 'Asia/Manila'))::int;
  v_in text := to_char(v_start at time zone 'Asia/Manila', 'HH12:MI AM');
begin
  if not is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_idem is null or length(p_idem) < 8 then raise exception 'IDEMPOTENCY_KEY_REQUIRED'; end if;

  select * into a from appointments where created_by = auth.uid() and idempotency_key = 'walkin:' || p_idem;
  if found then return jsonb_build_object('appointment', to_jsonb(a), 'replayed', true); end if;

  if coalesce(array_length(p_service_ids, 1), 0) not between 1 and 8 then raise exception 'INVALID_SERVICES'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'NAME_REQUIRED'; end if;
  if v_phone <> '' and v_phone !~ '^09\d{9}$' then raise exception 'INVALID_PHONE'; end if;
  if v_email <> '' and v_email !~ '^\S+@\S+\.\S+$' then raise exception 'INVALID_EMAIL'; end if;

  select count(*), coalesce(sum(coalesce(duration_max, duration_min)), 30), coalesce(sum(price), 0)
    into v_n, v_dur, v_price
    from services where id = any (p_service_ids) and active;
  if v_n <> (select count(distinct x) from unnest(p_service_ids) x) then raise exception 'INVALID_SERVICES'; end if;
  if not exists (select 1 from services sv join service_categories c on c.id = sv.category_id
                 where sv.id = any (p_service_ids) and c.name !~* 'add-on') then raise exception 'BASE_SERVICE_REQUIRED'; end if;

  v_end := v_start + make_interval(mins => greatest(15, v_dur));

  if v_tech is not null then
    if not exists (select 1 from technicians where id = v_tech and active and coalesce(day_off, -1) <> v_dow)
      then raise exception 'TECH_OR_STATION_BUSY'; end if;
    if exists (select 1 from appointments ap
               where ap.technician_id = v_tech and appt_blocking(ap.status)
                 and tstzrange(ap.start_at, ap.end_at, '[)') && tstzrange(v_start, v_end, '[)'))
      then raise exception 'TECH_OR_STATION_BUSY'; end if;
  end if;

  insert into appointments(code, customer_name, customer_phone, customer_email, notes, book_method,
                           start_at, end_at, technician_id, status, is_walkin, est_subtotal, deposit_required,
                           idempotency_key, created_by)
  values ('FN-W' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
          trim(p_name), v_phone, v_email,
          left(trim(coalesce(p_notes, '') || case when trim(coalesce(p_notes, '')) <> '' then ' · ' else '' end || 'Walk-in arrived at ' || v_in), 500),
          'walkin', v_start, v_end, v_tech, 'waiting', true, v_price, 0, 'walkin:' || p_idem, auth.uid())
  returning * into a;

  insert into appointment_items(appointment_id, service_id, name, category, unit_price, price_max, duration_min, duration_max)
  select a.id, sv.id, sv.name, c.name, sv.price, sv.price_max, sv.duration_min, sv.duration_max
  from services sv join service_categories c on c.id = sv.category_id
  where sv.id = any (p_service_ids);

  perform log_appt(a.id, 'Walk-in arrived at ' || v_in || ', checked in and waiting');
  return jsonb_build_object('appointment', to_jsonb(a), 'replayed', false);
end $function$;

revoke all on function public.staff_create_walkin(integer[], integer, text, text, text, text, text) from public, anon;
grant execute on function public.staff_create_walkin(integer[], integer, text, text, text, text, text) to authenticated;
