begin;
alter table public.kelas add column rps_path text;
create table public.jadwal (
  id uuid primary key default gen_random_uuid(),
  kelas_id uuid not null references public.kelas(id) on delete cascade,
  hari int not null check (hari between 1 and 7),
  mulai time not null, selesai time not null check (selesai > mulai),
  ruang text not null default ''
);
create table public.pertemuan (
  id uuid primary key default gen_random_uuid(),
  kelas_id uuid not null references public.kelas(id) on delete cascade,
  nomor int not null check (nomor > 0),
  materi_rencana text not null default '',
  tanggal_realisasi date, materi_realisasi text not null default '',
  status text not null default 'rencana' check (status in ('rencana','terlaksana','ditunda')),
  unique (kelas_id, nomor)
);
create table public.presensi (
  pertemuan_id uuid references public.pertemuan(id) on delete cascade,
  npm text not null,
  status text not null check (status in ('Hadir','Izin','Sakit','Alfa')),
  primary key (pertemuan_id, npm)
);
alter table public.jadwal enable row level security;
alter table public.pertemuan enable row level security;
alter table public.presensi enable row level security;
create policy j_dosen on public.jadwal for all to authenticated
  using (private.dosen_kelas(kelas_id)) with check (private.dosen_kelas(kelas_id));
create policy pt_dosen on public.pertemuan for all to authenticated
  using (private.dosen_kelas(kelas_id)) with check (private.dosen_kelas(kelas_id));
create policy pr_dosen on public.presensi for all to authenticated
  using (exists (select 1 from public.pertemuan p where p.id = pertemuan_id and private.dosen_kelas(p.kelas_id)))
  with check (exists (select 1 from public.pertemuan p where p.id = pertemuan_id and private.dosen_kelas(p.kelas_id)));
grant select, insert, update, delete on public.jadwal, public.pertemuan, public.presensi to authenticated;
commit;
