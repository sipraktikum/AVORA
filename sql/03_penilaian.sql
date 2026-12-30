begin;
create table public.komponen (
  id uuid primary key default gen_random_uuid(),
  kelas_id uuid not null references public.kelas(id) on delete cascade,
  nama text not null, bobot numeric not null check (bobot > 0 and bobot <= 100),
  urutan int not null default 0, dari_tugas boolean not null default false
);
create table public.nilai_komponen (
  komponen_id uuid references public.komponen(id) on delete cascade,
  npm text not null, nilai numeric not null check (nilai between 0 and 100),
  primary key (komponen_id, npm)
);
alter table public.komponen enable row level security;
alter table public.nilai_komponen enable row level security;
create policy kp_dosen on public.komponen for all to authenticated
  using (private.dosen_kelas(kelas_id)) with check (private.dosen_kelas(kelas_id));
create policy nk_dosen on public.nilai_komponen for all to authenticated
  using (exists (select 1 from public.komponen k where k.id = komponen_id and private.dosen_kelas(k.kelas_id)))
  with check (exists (select 1 from public.komponen k where k.id = komponen_id and private.dosen_kelas(k.kelas_id)));
grant select, insert, update, delete on public.komponen, public.nilai_komponen to authenticated;
commit;
