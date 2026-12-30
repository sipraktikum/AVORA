"use client";
import { useEffect, useState } from "react";
import { supabase, kartu } from "../../ui";
import { ambilNilai, rataTugas, nilaiAkhir } from "../../penilaian";

type Pertemuan = { nomor: number; materi_rencana: string; materi_realisasi: string; tanggal_realisasi: string | null;
  status: string; presensi: { npm: string; status: string }[] };
type Kelas = { id: string; nama: string; mata_kuliah: { kode: string; nama: string } | null;
  semester: { nama: string } | null; pertemuan: Pertemuan[] };
const sel = "border p-1 text-left align-top";

export default function Laporan() {
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [semester, setSemester] = useState("");
  const [id, setId] = useState("");
  const [nilai, setNilai] = useState<Awaited<ReturnType<typeof ambilNilai>> | null>(null);
  const [dibuat, setDibuat] = useState("");
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    supabase.from("kelas").select("id, nama, mata_kuliah(kode, nama), semester(nama), pertemuan(*, presensi(npm, status))")
      .order("nama").then(({ data, error }) => {
        if (error) setPesan(`Gagal memuat: ${error.message}`);
        setKelas((data ?? []) as unknown as Kelas[]);
        setDibuat(new Date().toLocaleDateString("id-ID", { dateStyle: "long" }));
      });
  }, []);

  async function pilih(x: string) {
    setId(x); setNilai(null); setPesan("");
    if (x) await ambilNilai(x).then(setNilai).catch((e) => setPesan(`Gagal memuat: ${e.message}`));
  }

  const tampil = kelas.filter((k) => !semester || k.semester?.nama === semester);
  const k = tampil.find((x) => x.id === id);
  const urut = [...(k?.pertemuan ?? [])].sort((a, b) => a.nomor - b.nomor);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-3 p-4">
      <h1 className="text-2xl">Laporan akademik</h1>
      <p>Dibuat {dibuat}</p>
      <p role="status">{pesan}</p>
      <div className="flex flex-col gap-2 print:hidden">
        <select aria-label="Semester" value={semester} onChange={(e) => { setSemester(e.target.value); pilih(""); }}>
          <option value="">Semua semester</option>
          {[...new Set(kelas.flatMap((x) => x.semester?.nama ?? []))].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Kelas" value={id} onChange={(e) => pilih(e.target.value)}>
          <option value="">Pilih kelas untuk rincian</option>
          {tampil.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
        </select>
        <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={() => window.print()}>Cetak atau simpan PDF</button>
      </div>

      <h2 className="text-lg font-black">Aktivitas mengajar {semester}</h2>
      {tampil.map((x) => (
        <p key={x.id} className={kartu}>{x.nama}, {x.mata_kuliah ? `${x.mata_kuliah.kode} ${x.mata_kuliah.nama}` : "mata kuliah belum diatur"}: {x.pertemuan.filter((p) => p.status === "terlaksana").length} dari {x.pertemuan.length} pertemuan terlaksana</p>
      ))}

      {k && (
        <>
          <h2 className="text-lg font-black">Rencana dan realisasi {k.nama}</h2>
          <div className="overflow-x-auto"><table className="w-full bg-white text-sm">
            <thead><tr>{["Ke", "Rencana", "Realisasi", "Tanggal", "Status", "Hadir"].map((h) => <th key={h} className={sel}>{h}</th>)}</tr></thead>
            <tbody>{urut.map((p) => (
              <tr key={p.nomor}>
                {[p.nomor, p.materi_rencana, p.materi_realisasi, p.tanggal_realisasi ?? "", p.status,
                  `${p.presensi.filter((r) => r.status === "Hadir").length}/${p.presensi.length}`].map((v, i) => <td key={i} className={sel}>{v}</td>)}
              </tr>
            ))}</tbody>
          </table></div>
        </>
      )}

      {k && nilai && (
        <>
          <h2 className="text-lg font-black">Presensi dan nilai</h2>
          <div className="overflow-x-auto"><table className="w-full bg-white text-sm">
            <thead><tr>{["NPM", "Nama", "Kehadiran", "Nilai akhir"].map((h) => <th key={h} className={sel}>{h}</th>)}</tr></thead>
            <tbody>{nilai.anggota.map((a) => {
              const rekam = urut.flatMap((p) => p.presensi.filter((r) => r.npm === a.profiles.npm));
              const akhir = nilai.komponen.length ? nilaiAkhir(nilai.komponen, (c) => c.dari_tugas
                ? rataTugas(nilai.tugas, a.mahasiswa_id)
                : nilai.komponen.find((x) => x.id === c.id)!.nilai_komponen.find((n) => n.npm === a.profiles.npm)?.nilai ?? null) : null;
              return (
                <tr key={a.mahasiswa_id}>
                  <td className={sel}>{a.profiles.npm}</td><td className={sel}>{a.profiles.nama}</td>
                  <td className={sel}>{rekam.filter((r) => r.status === "Hadir").length}/{rekam.length}</td>
                  <td className={sel}>{akhir ?? "Belum lengkap"}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        </>
      )}
    </main>
  );
}
