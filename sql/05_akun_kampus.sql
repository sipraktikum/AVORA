begin;
-- NPM hanya diambil dari alamat email kampus, bukan dari isian pengguna
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.profiles (id, nama, npm) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1), 'Tanpa nama'),
    case when lower(new.email) ~ '^[0-9]+@student\.upnjatim\.ac\.id$' then split_part(new.email, '@', 1) end);
  return new;
end $$;

create or replace function public.set_nama(nama_baru text) returns void
language sql security definer set search_path to '' as $$
  update public.profiles set nama = trim(nama_baru)
  where id = auth.uid() and peran = 'mahasiswa' and length(trim(nama_baru)) between 2 and 100
$$;
revoke execute on function public.set_nama(text) from public, anon;
grant execute on function public.set_nama(text) to authenticated;

-- Pindahkan akun lama ke email kampus. Data tetap, password lama dimatikan.
delete from auth.sessions where user_id in (select id from auth.users where email like '%@mhs.siakus.id');
update auth.identities set identity_data = jsonb_set(identity_data, '{email}',
  to_jsonb(replace(identity_data->>'email', '@mhs.siakus.id', '@student.upnjatim.ac.id')))
  where identity_data->>'email' like '%@mhs.siakus.id';
update auth.users set email = replace(email, '@mhs.siakus.id', '@student.upnjatim.ac.id'), encrypted_password = ''
  where email like '%@mhs.siakus.id';
commit;
