-- Live updates for salon setup, end-of-day closings and reviews, so a change in one portal shows in the other
-- without a reload: services, technicians, business settings, days off, gallery, shift closings and reviews.
-- Row-level security still decides which rows each user receives.
-- Safe to run more than once.

do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['services','technicians','business_settings','days_off','gallery_images','shift_closings','reviews'] loop
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = t)
       and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Shows which tables now send live updates (the seven above plus the seven from 0023).
select tablename from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public'
order by tablename;
