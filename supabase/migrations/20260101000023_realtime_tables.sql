-- 0023: switch on Supabase Realtime for the tables the portals already listen to,
-- so new bookings, payments, sales, walk-ins and refunds appear without reloading the page.
-- Row security still decides who receives which rows. Safe to run more than once.

do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['appointments','payments','sales','walkin_queue','refunds','notifications','reschedule_requests'] loop
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = t)
       and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Shows which tables now send live updates (all seven should be listed).
select tablename from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public'
order by tablename;
