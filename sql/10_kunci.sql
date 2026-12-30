begin;
alter table public.pengumpulan add column dikunci boolean not null default false;

-- Jawaban terkunci jika dikunci dosen atau sudah dinilai
create or replace function public.cek_pengumpulan() returns trigger
language plpgsql security definer set search_path to '' as $$
declare r public.pengumpulan;
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  -- dosen kelas, SQL Editor, dan hapus berantai saat tugasnya dihapus tetap boleh
  if auth.uid() is null or not exists (select 1 from public.tugas t where t.id = r.tugas_id)
    or exists (select 1 from public.tugas t where t.id = r.tugas_id and private.dosen_kelas(t.kelas_id)) then
    return r;
  end if;
  if tg_op <> 'INSERT' and (old.dikunci or old.nilai is not null) then
    raise exception 'Jawaban sudah dikunci dan tidak bisa diubah.';
  end if;
  if tg_op = 'DELETE' and old.mahasiswa_id <> auth.uid() then raise exception 'Tidak diizinkan'; end if;
  if not private.masih_buka(r.tugas_id) then
    raise exception 'Tenggat sudah habis. Minta perpanjangan ke dosen.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.dikumpulkan_pada := now();
  if tg_op = 'INSERT' then new.nilai := null; new.dikunci := false;
  else new.nilai := old.nilai; new.dikunci := old.dikunci; end if;
  return new;
end $$;
drop trigger if exists cek_pengumpulan on public.pengumpulan;
create trigger cek_pengumpulan before insert or update or delete on public.pengumpulan
  for each row execute function public.cek_pengumpulan();

create or replace function public.batal_kumpul(p_tugas uuid) returns void
language sql security definer set search_path to '' as $$
  delete from public.pengumpulan where tugas_id = p_tugas and mahasiswa_id = auth.uid()
$$;
revoke execute on function public.batal_kumpul(uuid) from public, anon;
grant execute on function public.batal_kumpul(uuid) to authenticated;

-- File PDF ikut terkunci
create or replace function private.boleh_file_tugas(p_nama text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.tugas t
    where t.id::text = split_part(p_nama, '/', 1) and private.masih_buka(t.id)
    and not exists (select 1 from public.pengumpulan p where p.tugas_id = t.id
      and p.mahasiswa_id = auth.uid() and (p.dikunci or p.nilai is not null)))
$$;
commit;
