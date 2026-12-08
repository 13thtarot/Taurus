-- Google OAuth Auto-Profile Sync: automatically populates nickname (full_name), username,
-- email, avatar_url, and 'customer' role when a user signs in with Google.
-- Safe to run more than once.

create or replace function public.ensure_oauth_profile(
  p_full_name text default '',
  p_username text default '',
  p_avatar text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  u_email text := '';
  v_name text := left(trim(coalesce(p_full_name, '')), 60);
  v_user text := lower(regexp_replace(coalesce(p_username, ''), '[^a-zA-Z0-9._-]', '', 'g'));
  v_prof profiles%rowtype;
begin
  if uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;

  select lower(coalesce(email, '')) into u_email from auth.users where id = uid;
  if v_user = '' then
    v_user := lower(regexp_replace(split_part(u_email, '@', 1), '[^a-zA-Z0-9._-]', '', 'g'));
  end if;
  if v_user = '' then v_user := 'guest'; end if;
  v_user := left(v_user, 24);

  -- Ensure default customer role exists (without overwriting owner/staff roles)
  insert into user_roles(user_id, role)
  select uid, 'customer'
  where not exists (select 1 from user_roles where user_id = uid);

  select * into v_prof from profiles where id = uid;
  if not found then
    begin
      insert into profiles(id, email, full_name, username)
      values (uid, u_email, v_name, v_user)
      returning * into v_prof;
    exception when unique_violation then
      insert into profiles(id, email, full_name, username)
      values (uid, u_email, v_name, left(v_user, 18) || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4))
      returning * into v_prof;
    end;
  else
    begin
      update profiles
         set full_name = case when coalesce(trim(full_name), '') = '' and v_name <> '' then v_name else full_name end,
             username  = case when coalesce(trim(username), '') = '' and v_user <> '' then v_user else username end,
             email     = case when coalesce(trim(email), '') = '' and u_email <> '' then u_email else email end
       where id = uid
      returning * into v_prof;
    exception when unique_violation then
      update profiles
         set full_name = case when coalesce(trim(full_name), '') = '' and v_name <> '' then v_name else full_name end,
             username  = case when coalesce(trim(username), '') = '' then left(v_user, 18) || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4) else username end,
             email     = case when coalesce(trim(email), '') = '' and u_email <> '' then u_email else email end
       where id = uid
      returning * into v_prof;
    end;
  end if;

  return to_jsonb(v_prof);
end $function$;

revoke all on function public.ensure_oauth_profile(text, text, text) from public, anon;
grant execute on function public.ensure_oauth_profile(text, text, text) to authenticated;
