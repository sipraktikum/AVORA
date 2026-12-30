"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, kartu, waktu } from "../ui";

type Kelas = { id: string; nama: string; npm_diizinkan: { npm: string }[];
  mata_kuliah: { nama: string; diarsipkan: boolean } | null; semester: { nama: string } | null };
type Tugas = { id: string; judul: string; deadline: string; kelas_id: string; pengumpulan: { nilai: number | null }[] };

export default function Dosen() {
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [sekarang, setSekarang] = useState(0);
  const [pesan, setPesan] = useState("Memuat...");

  useEffect(() => {
    async function muat() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return window.location.assign("/login");
      const [k, t] = await Promise.all([
        supabase.from("kelas").select("id, nama, npm_diizinkan(npm), mata_kuliah(nama, diarsipkan), semester(nama)").order("nama"),
        supabase.from("tugas").select("id, judul, deadline, kelas_id, pengumpulan(nilai)").order("deadline"),
      ]);
      const error = k.error || t.error;
      if (error) return setPesan(`Gagal memuat: ${error.message}`);
      setKelas((k.data ?? []) as unknown as Kelas[]);
      setTugas(t.data ?? []);
      setSekarang(Date.now());
      setPesan("");
    }
    muat();
  }, []);

  const matkul = new Set(kelas.filter((k) => k.mata_kuliah && !k.mata_kuliah.diarsipkan).map((k) => k.mata_kuliah!.nama));
  const mahasiswa = new Set(kelas.flatMap((k) => k.npm_diizinkan.map((x) => x.npm)));
  const belumDinilai = tugas.reduce((n, t) => n + t.pengumpulan.filter((p) => p.nilai === null).length, 0);
  const mendatang = tugas.filter((t) => new Date(t.deadline).getTime() > sekarang);
  const angka = [["Mata kuliah", matkul.size], ["Kelas", kelas.length], ["Mahasiswa", mahasiswa.size], ["Belum dinilai", belumDinilai]];

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <h1 className="text-2xl">Beranda</h1>
      <div className="flex gap-4">
        <Link className="text-blue-600" href="/dosen/materi">Kirim materi ke banyak kelas</Link>
        <Link className="text-blue-600" href="/dosen/tugas">Kirim tugas ke banyak kelas</Link>
      </div>
      {pesan ? <p>{pesan}</p> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {angka.map(([label, n]) => (
              <div key={label} className={kartu}><p className="text-3xl font-black text-indigo-600">{n}</p>{label}</div>
            ))}
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-black">Kelas saya</h2>
              {!kelas.length && <p>Belum ada kelas. Buka menu Tambah.</p>}
              {kelas.map((k) => (
                <Link key={k.id} href={`/dosen/kelas/${k.id}`} className={kartu}>
                  <span className="text-lg font-black">{k.nama}</span>
                  <span className="text-sm text-gray-500">{k.mata_kuliah?.nama ?? "Mata kuliah belum diatur"}
                    {k.semester && `, ${k.semester.nama}`}, {k.npm_diizinkan.length} mahasiswa</span>
                </Link>
              ))}
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-black">Tenggat mendatang</h2>
              {!mendatang.length && <p>Tidak ada tugas yang akan jatuh tempo.</p>}
              {mendatang.slice(0, 5).map((t) => (
                <Link key={t.id} href={`/dosen/kelas/${t.kelas_id}`} className={kartu}>
                  <span className="font-bold">{t.judul}</span>
                  <span className="text-sm text-gray-500">{kelas.find((k) => k.id === t.kelas_id)?.nama}, {waktu(t.deadline)}</span>
                </Link>
              ))}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
