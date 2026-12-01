-- Profile pictures: customers pick a photo from their own device on the Account page.
-- The browser crops it to a 400x400 JPEG and uploads it to <user id>/<random>.jpg in the public "avatars" bucket;
-- profiles.avatar_path stores that path. Only the account itself can add, replace or delete its files.
-- Safe to run more than once.

alter table public.profiles add column if not exists avatar_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "avatars upload own folder" on storage.objects;
create policy "avatars upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars update own folder" on storage.objects;
create policy "avatars update own folder" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars delete own folder" on storage.objects;
create policy "avatars delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- A profile can only point at a file inside its own folder.
create or replace function public.profiles_avatar_check() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.avatar_path is not null and new.avatar_path not like new.id::text || '/%' then
    raise exception 'INVALID_AVATAR';
  end if;
  return new;
end $$;
drop trigger if exists profiles_avatar_check on public.profiles;
create trigger profiles_avatar_check before insert or update of avatar_path on public.profiles
  for each row execute function public.profiles_avatar_check();
