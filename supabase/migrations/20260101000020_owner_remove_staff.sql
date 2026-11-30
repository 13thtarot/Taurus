-- Owner: delete a receptionist-manager (staff) account from the staff list.
-- Their staff access is removed for good and they go back to being a normal customer account, so their login,
-- past sales and records stay intact (sales and history keep pointing at the same person). Adding them again later
-- works with "+ Add staff account".
-- Safe to run more than once.

create or replace function public.owner_remove_staff(p_user uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not is_owner() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'CANNOT_REMOVE_SELF'; end if;
  if exists (select 1 from user_roles where user_id = p_user and role = 'owner') then raise exception 'ALREADY_OWNER'; end if;
  if not exists (select 1 from staff_accounts where user_id = p_user) then raise exception 'NOT_STAFF'; end if;
  delete from staff_accounts where user_id = p_user;
  delete from user_roles where user_id = p_user and role = 'staff';
  insert into user_roles(user_id, role) values (p_user, 'customer') on conflict do nothing;
end $function$;

revoke all on function public.owner_remove_staff(uuid) from public, anon;
grant execute on function public.owner_remove_staff(uuid) to authenticated;
