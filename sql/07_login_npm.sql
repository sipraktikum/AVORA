begin;
drop trigger if exists amankan_akun_google on auth.identities;

-- Daftar ditolak jika NPM belum dimasukkan dosen
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_npm text;
begin
  if lower(new.email) ~ '^[0-9]+@student\.upnjatim\.ac\.id$' then
    v_npm := split_part(new.email, '@', 1);
    if not exists (select 1 from public.npm_diizinkan where npm = v_npm) then
      raise exception 'NPM belum terdaftar';
    end if;
  end if;
  insert into public.profiles (id, nama, npm) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1), 'Tanpa nama'),
    v_npm);
  return new;
end $$;

create table if not exists public.kode_reset (
  npm text primary key,
  kode_hash bytea not null,
  kedaluwarsa timestamptz not null,
  percobaan int not null default 0
);
-- Tanpa policy: tabel hanya bisa disentuh lewat dua fungsi di bawah
alter table public.kode_reset enable row level security;

create or replace function public.buat_kode_reset(p_npm text) returns text
language plpgsql security definer set search_path to '' as $$
declare v_kode text;
begin
  if private.is_dosen() is not true or not exists (
    select 1 from public.npm_diizinkan n
    where n.npm = p_npm and private.dosen_kelas(n.kelas_id)) then
    raise exception 'Tidak diizinkan';
  end if;
  v_kode := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.kode_reset (npm, kode_hash, kedaluwarsa)
    values (p_npm, sha256(convert_to(v_kode, 'UTF8')), now() + interval '1 day')
    on conflict (npm) do update
    set kode_hash = excluded.kode_hash, kedaluwarsa = excluded.kedaluwarsa, percobaan = 0;
  return v_kode;
end $$;

-- Mengembalikan false (bukan error) supaya hitungan percobaan tetap tersimpan
create or replace function public.reset_password(p_npm text, p_kode text, p_password text) returns boolean
language plpgsql security definer set search_path to '' as $$
declare r public.kode_reset; v_id uuid;
begin
  if p_password is null or length(p_password) < 8 or octet_length(p_password) > 72 then
    return false;
  end if;
  select * into r from public.kode_reset where npm = p_npm for update;
  if not found or r.kedaluwarsa < now() or r.percobaan >= 5 then return false; end if;
  if r.kode_hash is distinct from sha256(convert_to(upper(trim(p_kode)), 'UTF8')) then
    update public.kode_reset set percobaan = percobaan + 1 where npm = p_npm;
    return false;
  end if;
  select u.id into v_id from auth.users u join public.profiles p on p.id = u.id
    where lower(u.email) = p_npm || '@student.upnjatim.ac.id' and p.peran = 'mahasiswa';
  if v_id is null then return false; end if;
  update auth.users set
    encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    updated_at = now()
    where id = v_id;
  delete from auth.sessions where user_id = v_id;
  delete from public.kode_reset where npm = p_npm;
  return true;
end $$;

revoke execute on function public.buat_kode_reset(text) from public, anon;
grant execute on function public.buat_kode_reset(text) to authenticated;
revoke execute on function public.reset_password(text, text, text) from public;
grant execute on function public.reset_password(text, text, text) to anon, authenticated;
commit;
