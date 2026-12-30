-- Hanya menambah tabel dan kolom. Data lama tidak diubah.
begin;
create table public.mata_kuliah (
  id uuid primary key default gen_random_uuid(),
  dosen_id uuid not null default auth.uid() references public.profiles(id),
  kode text not null, nama text not null,
  sks int not null check (sks between 1 and 8),
  diarsipkan boolean not null default false,
  unique (dosen_id, kode)
);
create table public.semester (
  id uuid primary key default gen_random_uuid(),
  dosen_id uuid not null default auth.uid() references public.profiles(id),
  nama text not null,
  unique (dosen_id, nama)
);
alter table public.kelas
  add column mata_kuliah_id uuid references public.mata_kuliah(id) on delete set null,
  add column semester_id uuid references public.semester(id) on delete set null;
alter table public.mata_kuliah enable row level security;
alter table public.semester enable row level security;
create policy mk_milik on public.mata_kuliah for all to authenticated
  using (dosen_id = auth.uid()) with check (dosen_id = auth.uid() and private.is_dosen());
create policy sem_milik on public.semester for all to authenticated
  using (dosen_id = auth.uid()) with check (dosen_id = auth.uid() and private.is_dosen());
grant select, insert, update, delete on public.mata_kuliah, public.semester to authenticated;
commit;
