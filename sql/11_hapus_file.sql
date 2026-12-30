begin;
alter table public.pengumpulan add column if not exists file_dihapus boolean not null default false;

-- Dosen kelas boleh menghapus file jawaban walaupun tenggat sudah lewat
drop policy if exists tugas_tutup_hapus on storage.objects;
create policy tugas_tutup_hapus on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'tugas' or private.boleh_file_tugas(name)
    or exists (select 1 from public.tugas t
      where t.id::text = (storage.foldername(objects.name))[1] and private.dosen_kelas(t.kelas_id)));

-- Mahasiswa boleh menghapus file miliknya sendiri (tetap tunduk pada tenggat dan kunci)
drop policy if exists s_tugas_hapus_sendiri on storage.objects;
create policy s_tugas_hapus_sendiri on storage.objects for delete to authenticated
  using (bucket_id = 'tugas' and storage.filename(name) = auth.uid()::text || '.pdf');
commit;
