import { supabase } from "./ui";

// Semua fungsi mengembalikan pesan error, atau "" kalau berhasil
async function hapusFile(bucket: string, paths: string[]) {
  if (!paths.length) return "";
  const { error } = await supabase.storage.from(bucket).remove(paths);
  return error ? `Data terhapus, tapi file gagal dihapus: ${error.message}` : "";
}

async function daftarJawaban(tugasId: string) {
  const { data, error } = await supabase.storage.from("tugas").list(tugasId, { limit: 1000 });
  return { paths: (data ?? []).map((f) => `${tugasId}/${f.name}`), error: error?.message };
}

export async function hapusMateri(materiId: string, kelasId: string, filePath: string | null) {
  const lepas = await supabase.from("materi_kelas").delete().match({ materi_id: materiId, kelas_id: kelasId });
  if (lepas.error) return lepas.error.message;
  const sisa = await supabase.from("materi_kelas").select("kelas_id").eq("materi_id", materiId);
  if (sisa.error) return sisa.error.message;
  if (sisa.data.length) return ""; // masih dipakai kelas lain
  const { error } = await supabase.from("materi").delete().eq("id", materiId);
  if (error) return error.message;
  return hapusFile("materi", filePath ? [filePath] : []);
}

export async function hapusTugas(tugasId: string, soal: string | null) {
  // File jawaban dihapus dulu, karena izinnya bergantung pada data tugas yang masih ada
  const jawaban = await daftarJawaban(tugasId);
  if (jawaban.error) return jawaban.error;
  const gagal = await supabase.storage.from("tugas").remove(jawaban.paths.length ? jawaban.paths : [`${tugasId}/-`]);
  if (gagal.error) return gagal.error.message;
  if (gagal.data.length < jawaban.paths.length) return "File jawaban tidak bisa dihapus. Sudah jalankan SQL 11?";
  const { error } = await supabase.from("tugas").delete().eq("id", tugasId);
  if (error) return error.message;
  if (!soal) return "";
  const dipakai = await supabase.from("tugas").select("id").eq("file_path", soal).limit(1);
  if (dipakai.error || dipakai.data.length) return "";
  return hapusFile("materi", [soal]);
}

export async function hapusJawaban(tugasId: string) {
  const { paths, error } = await daftarJawaban(tugasId);
  if (error) return error;
  if (!paths.length) return "Tidak ada file jawaban";
  // Tandai dulu, baru hapus. Nilai tetap tersimpan
  const tandai = await supabase.from("pengumpulan").update({ file_dihapus: true })
    .eq("tugas_id", tugasId).not("file_path", "is", null);
  if (tandai.error) return tandai.error.message;
  const hasil = await supabase.storage.from("tugas").remove(paths);
  if (hasil.error) return hasil.error.message;
  return hasil.data.length < paths.length ? "Sebagian file gagal dihapus. Sudah jalankan SQL 11?" : "";
}

export async function hapusMatkul(kelasId: string) {
  const tugas = await supabase.from("tugas").select("id").eq("kelas_id", kelasId);
  if (tugas.error) return tugas.error.message;
  // File jawaban dihapus dulu, karena izinnya bergantung pada data tugas yang masih ada
  for (const t of tugas.data) {
    const { paths, error } = await daftarJawaban(t.id);
    if (error) return error;
    if (!paths.length) continue;
    const hasil = await supabase.storage.from("tugas").remove(paths);
    if (hasil.error) return hasil.error.message;
    if (hasil.data.length < paths.length) return "File jawaban gagal dihapus. Coba lagi.";
  }
  const { data, error } = await supabase.rpc("hapus_matkul", { p_kelas: kelasId });
  if (error) return error.message;
  return hapusFile("materi", data ?? []);
}

export async function hapusKelas(rombelId: string) {
  const matkul = await supabase.from("kelas").select("id").eq("rombel_id", rombelId);
  if (matkul.error) return matkul.error.message;
  for (const k of matkul.data) {
    const galat = await hapusMatkul(k.id);
    if (galat) return galat;
  }
  const { error } = await supabase.from("rombel").delete().eq("id", rombelId);
  return error?.message ?? "";
}
