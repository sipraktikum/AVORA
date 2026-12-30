import { supabase } from "./ui";

export type Komponen = { id: string; kelas_id: string; nama: string; bobot: number; urutan: number; dari_tugas: boolean };
type Tugas = { deadline: string; perpanjangan?: { mahasiswa_id: string; sampai: string }[]; pengumpulan: { mahasiswa_id: string; nilai: number | null }[] };

export async function ambilNilai(kelasId: string) {
  const [k, a, t] = await Promise.all([
    supabase.from("komponen").select("*, nilai_komponen(npm, nilai)").eq("kelas_id", kelasId).order("urutan"),
    supabase.from("anggota_kelas").select("mahasiswa_id, profiles(nama, npm)").eq("kelas_id", kelasId),
    supabase.from("tugas").select("deadline, pengumpulan(mahasiswa_id, nilai), perpanjangan(mahasiswa_id, sampai)").eq("kelas_id", kelasId),
  ]);
  const error = k.error || a.error || t.error;
  if (error) throw new Error(error.message);
  const komponen = (k.data ?? []) as (Komponen & { nilai_komponen: { npm: string; nilai: number }[] })[];
  const anggota = (a.data ?? []) as unknown as { mahasiswa_id: string; profiles: { nama: string; npm: string } }[];
  return { komponen, anggota, tugas: (t.data ?? []) as Tugas[] };
}

// Rata-rata tugas: tidak mengumpulkan sampai lewat tenggat = 0, belum dinilai = belum lengkap
export function rataTugas(tugas: Tugas[], mahasiswaId: string | undefined) {
  const angka: number[] = [];
  for (const t of tugas) {
    const p = t.pengumpulan.find((x) => x.mahasiswa_id === mahasiswaId);
    if (p) { if (p.nilai === null) return null; angka.push(Number(p.nilai)); }
    else {
      const e = t.perpanjangan?.find((x) => x.mahasiswa_id === mahasiswaId);
      if (Math.max(Date.parse(t.deadline), e ? Date.parse(e.sampai) : 0) < Date.now()) angka.push(0);
    }
  }
  return angka.length ? angka.reduce((a, b) => a + b, 0) / angka.length : null;
}

export function nilaiAkhir(komponen: Komponen[], nilai: (k: Komponen) => number | null) {
  const total = komponen.reduce((a, k) => a + Number(k.bobot), 0);
  if (Math.abs(total - 100) > 0.001) return null;
  let hasil = 0;
  for (const k of komponen) {
    const n = nilai(k);
    if (n === null) return null;
    hasil += (n * Number(k.bobot)) / 100;
  }
  return Math.round(hasil * 100) / 100;
}

export function unduhCsv(nama: string, baris: (string | number)[][]) {
  const aman = (v: string | number) => {
    const s = typeof v === "number" ? String(v).replace(".", ",") : /^[=+\-@]/.test(v) ? "'" + v : v;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + baris.map((r) => r.map(aman).join(";")).join("\r\n")], { type: "text/csv" }));
  a.download = `${nama}.csv`;
  a.click();
}
