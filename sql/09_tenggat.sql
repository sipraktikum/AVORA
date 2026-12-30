begin;
create table public.perpanjangan (
  tugas_id uuid references public.tugas(id) on delete cascade,
  mahasiswa_id uuid references public.profiles(id) on delete cascade,
  sampai timestamptz not null,
  primary key (tugas_id, mahasiswa_id)
);
alter table public.perpanjangan enable row level security;
create policy pj_dosen on public.perpanjangan for all to authenticated
  using (exists (select 1 from public.tugas t where t.id = tugas_id and private.dosen_kelas(t.kelas_id)))
  with check (exists (select 1 from public.tugas t where t.id = tugas_id and private.dosen_kelas(t.kelas_id)));
create policy pj_mhs on public.perpanjangan for select to authenticated using (mahasiswa_id = auth.uid());
grant select, insert, update, delete on public.perpanjangan to authenticated;

create or replace function private.masih_buka(p_tugas uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.tugas t where t.id = p_tugas and now() <= greatest(t.deadline,
    (select p.sampai from public.perpanjangan p where p.tugas_id = t.id and p.mahasiswa_id = auth.uid())))
$$;
grant execute on function private.masih_buka(uuid) to authenticated;

-- Berlaku untuk selain dosen kelas: tolak jika tutup, waktu diisi server, nilai tidak bisa diubah
create or replace function public.cek_pengumpulan() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null or exists (select 1 from public.tugas t
    where t.id = new.tugas_id and private.dosen_kelas(t.kelas_id)) then
    return new;
  end if;
  if not private.masih_buka(new.tugas_id) then
    raise exception 'Tenggat sudah habis. Minta perpanjangan ke dosen.';
  end if;
  new.dikumpulkan_pada := now();
  if tg_op = 'INSERT' then new.nilai := null; else new.nilai := old.nilai; end if;
  return new;
end $$;
create trigger cek_pengumpulan before insert or update on public.pengumpulan
  for each row execute function public.cek_pengumpulan();

-- File PDF juga tidak bisa diunggah, diganti, atau dihapus setelah tutup
create or replace function private.boleh_file_tugas(p_nama text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.tugas t
    where t.id::text = split_part(p_nama, '/', 1) and private.masih_buka(t.id))
$$;
grant execute on function private.boleh_file_tugas(text) to authenticated;
create policy tugas_tutup_tambah on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'tugas' or private.boleh_file_tugas(name));
create policy tugas_tutup_ubah on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'tugas' or private.boleh_file_tugas(name));
create policy tugas_tutup_hapus on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'tugas' or private.boleh_file_tugas(name));
commit;
