begin;
alter table public.kelas add column nilai_dibagikan boolean not null default false;
create policy j_mhs on public.jadwal for select to authenticated using (private.anggota(kelas_id));
create policy pt_mhs on public.pertemuan for select to authenticated using (private.anggota(kelas_id));
create policy pr_mhs on public.presensi for select to authenticated using (
  npm = (select npm from public.profiles where id = auth.uid())
  and exists (select 1 from public.pertemuan p where p.id = pertemuan_id and private.anggota(p.kelas_id)));
create policy kp_mhs on public.komponen for select to authenticated using (private.anggota(kelas_id));
create policy nk_mhs on public.nilai_komponen for select to authenticated using (
  npm = (select npm from public.profiles where id = auth.uid())
  and exists (select 1 from public.komponen k join public.kelas c on c.id = k.kelas_id
    where k.id = komponen_id and c.nilai_dibagikan and private.anggota(c.id)));
commit;
