"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, kartu, waktu } from "../ui";
import { label } from "../kelas";
import { terbaruDulu } from "../semester";

type Matkul = { id: string; nama: string; rombel: { nama: string } | null; semester: { nama: string } | null;
  npm_diizinkan: { npm: string }[]; jadwal: { hari: number; mulai: string; selesai: string; ruang: string }[] };
type Tugas = { id: string; judul: string; deadline: string; kelas_id: string; pengumpulan: { nilai: number | null }[] };

// Beranda hanya rangkuman. Mengelola kelas ada di menu Kelas Saya
export default function Beranda() {
  const [matkul, setMatkul] = useState<Matkul[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [jumlahKelas, setJumlahKelas] = useState(0);
  const [kini, setKini] = useState(new Date(0));
  const [pesan, setPesan] = useState("Memuat...");

  useEffect(() => {
    async function muat() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return window.location.assign("/login");
      const [r, k, t] = await Promise.all([
        supabase.from("rombel").select("id"),
        supabase.from("kelas").select("id, nama, rombel(nama), semester(nama), npm_diizinkan(npm), jadwal(hari, mulai, selesai, ruang)").order("nama"),
        supabase.from("tugas").select("id, judul, deadline, kelas_id, pengumpulan(nilai)").order("deadline"),
      ]);
      const error = r.error || k.error || t.error;
      if (error) return setPesan(`Gagal memuat: ${error.message}`);
      setJumlahKelas(r.data?.length ?? 0);
      setMatkul((k.data ?? []) as unknown as Matkul[]);
      setTugas(t.data ?? []);
      setKini(new Date());
      setPesan("");
    }
    muat();
  }, []);

  const semester = matkul.flatMap((k) => k.semester?.nama ?? []).sort(terbaruDulu)[0];
  const hari = kini.getDay() || 7;
  const hariIni = matkul.flatMap((k) => k.jadwal.filter((j) => j.hari === hari).map((j) => ({ ...j, k })))
    .sort((a, b) => a.mulai.localeCompare(b.mulai));
  const perlu = tugas.map((t) => ({ ...t, n: t.pengumpulan.filter((p) => p.nilai === null).length })).filter((t) => t.n);
  const mendatang = tugas.filter((t) => new Date(t.deadline) > kini).slice(0, 5);
  const angka = [["Kelas", jumlahKelas], ["Mata kuliah", matkul.length],
    ["Mahasiswa", new Set(matkul.flatMap((k) => k.npm_diizinkan.map((x) => x.npm))).size],
    ["Belum dinilai", perlu.reduce((a, t) => a + t.n, 0)]];
  const namaMatkul = (id: string) => { const k = matkul.find((x) => x.id === id); return k ? label(k) : ""; };

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <h1 className="text-2xl">Beranda</h1>
      {pesan ? <p>{pesan}</p> : (
        <>
          {semester && <p className="font-bold">Semester {semester}</p>}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {angka.map(([judul, n]) => (
              <div key={judul} className={kartu}><p className="text-3xl font-black text-indigo-600">{n}</p>{judul}</div>
            ))}
          </div>
          <Link className="rounded-lg bg-blue-600 p-3 text-center font-bold text-white" href="/dosen/kelas">Buka Kelas Saya</Link>
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-black">Mengajar hari ini</h2>
              {!hariIni.length && <p>Tidak ada jadwal hari ini.</p>}
              {hariIni.map((j) => (
                <Link key={j.k.id + j.mulai} href={`/dosen/kelas/${j.k.id}`} className={kartu}>
                  <span className="font-bold">{j.mulai.slice(0, 5)} sampai {j.selesai.slice(0, 5)}</span>
                  <span className="text-sm text-gray-500">{label(j.k)}{j.ruang && `, ${j.ruang}`}</span>
                </Link>
              ))}
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-black">Perlu dinilai</h2>
              {!perlu.length && <p>Semua sudah dinilai.</p>}
              {perlu.map((t) => (
                <Link key={t.id} href={`/dosen/kelas/${t.kelas_id}`} className={kartu}>
                  <span className="font-bold">{t.judul}</span>
                  <span className="text-sm text-gray-500">{namaMatkul(t.kelas_id)}, {t.n} jawaban</span>
                </Link>
              ))}
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-black">Tenggat mendatang</h2>
              {!mendatang.length && <p>Tidak ada tugas yang akan jatuh tempo.</p>}
              {mendatang.map((t) => (
                <Link key={t.id} href={`/dosen/kelas/${t.kelas_id}`} className={kartu}>
                  <span className="font-bold">{t.judul}</span>
                  <span className="text-sm text-gray-500">{namaMatkul(t.kelas_id)}, {waktu(t.deadline)}</span>
                </Link>
              ))}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
