begin;
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.profiles (id, nama, npm) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1), 'Tanpa nama'),
    case when lower(new.email) ~ '^[0-9]+@student\.upnjatim\.ac\.id$' then split_part(new.email, '@', 1) end);
  return new;
end $$;

-- Saat akun Google kampus tersambung, matikan password yang mungkin dibuat orang lain
create or replace function public.amankan_akun_google() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.provider = 'google' then
    update auth.users set encrypted_password = ''
      where id = new.user_id and lower(email) like '%@student.upnjatim.ac.id';
    update public.profiles set nama = coalesce(new.identity_data->>'full_name', nama)
      where id = new.user_id and peran = 'mahasiswa';
  end if;
  return new;
end $$;
drop trigger if exists amankan_akun_google on auth.identities;
create trigger amankan_akun_google after insert on auth.identities
  for each row execute function public.amankan_akun_google();
commit;
