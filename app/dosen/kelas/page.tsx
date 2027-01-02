"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase, kartu, kotak, tombol } from "../../ui";
import { pecah } from "../../npm";
import { terbaruDulu } from "../../semester";

type Matkul = { id: string; nama: string; rombel_id: string | null; semester: { nama: string } | null };
type Rombel = { id: string; nama: string; rombel_npm: { npm: string }[] };

export default function KelasSaya() {
  const [rombel, setRombel] = useState<Rombel[]>([]);
  const [matkul, setMatkul] = useState<Matkul[]>([]);
  const [cari, setCari] = useState("");
  const [nama, setNama] = useState("");
  const [daftar, setDaftar] = useState("");
  const [info, setInfo] = useState("");
  const [pesan, setPesan] = useState("Memuat...");

  const muat = useCallback(async () => {
    const [r, k] = await Promise.all([
      supabase.from("rombel").select("id, nama, rombel_npm(npm)").order("nama"),
      supabase.from("kelas").select("id, nama, rombel_id, semester(nama)").order("nama"),
    ]);
    const error = r.error || k.error;
    if (error) return setPesan(`Gagal memuat: ${error.message}`);
    setRombel(r.data ?? []);
    setMatkul((k.data ?? []) as unknown as Matkul[]);
    setPesan("");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function buatKelas() {
    const npm = pecah(daftar);
    if (!nama.trim() || !npm.length) return setInfo("Isi nama kelas dan daftar NPM");
    const { data, error } = await supabase.from("rombel").insert({ nama: nama.trim() }).select("id").single();
    if (error) return setInfo(error.code === "23505" ? "Kelas dengan nama itu sudah ada" : error.message);
    const { error: e } = await supabase.from("rombel_npm").insert(npm.map((x) => ({ rombel_id: data.id, npm: x })));
    if (e) { setInfo(e.message); return muat(); }
    window.location.assign(`/dosen/rombel/${data.id}`);
  }

  async function kelompokkan(id: string, rombel_id: string) {
    const { error } = await supabase.from("kelas").update({ rombel_id }).eq("id", id);
    setInfo(error ? error.message : "Mata kuliah dimasukkan ke kelas");
    muat();
  }

  const lama = matkul.filter((k) => !k.rombel_id);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-4">
      <h1 className="text-2xl">Kelas Saya</h1>
      <p role="status">{pesan || info}</p>
      {rombel.length > 5 && <input className={kotak} aria-label="Cari kelas" placeholder="Cari kelas" value={cari} onChange={(e) => setCari(e.target.value)} />}
      {!pesan && !rombel.length && <p>Belum ada kelas. Buat kelas pertama di bawah.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {rombel.filter((r) => r.nama.toLowerCase().includes(cari.toLowerCase())).map((r) => {
          const isi = matkul.filter((k) => k.rombel_id === r.id);
          const smt = isi.flatMap((k) => k.semester?.nama ?? []).sort(terbaruDulu)[0];
          return (
            <Link key={r.id} href={`/dosen/rombel/${r.id}`} className={kartu}>
              <span className="text-lg font-black">{r.nama}</span>
              <span className="text-sm text-gray-500">{isi.length} mata kuliah, {r.rombel_npm.length} mahasiswa</span>
              <span className="text-sm font-bold text-blue-600">{smt ?? "Semester belum dipilih"}</span>
            </Link>
          );
        })}
      </div>

      {lama.length > 0 && (
        <div className={kartu}>
          <p className="font-bold">Mata kuliah yang belum masuk kelas</p>
          {lama.map((k) => (
            <div key={k.id} className="flex flex-col gap-1">
              <Link className="text-blue-600" href={`/dosen/kelas/${k.id}`}>{k.nama}</Link>
              <select className={kotak} aria-label={`Kelas untuk ${k.nama}`} value="" onChange={(e) => kelompokkan(k.id, e.target.value)}>
                <option value="" disabled>Masukkan ke kelas</option>
                {rombel.map((r) => <option key={r.id} value={r.id}>{r.nama}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}

      <details className={kartu}>
        <summary className="font-bold">Buat kelas baru</summary>
        <div className="mt-2 flex flex-col gap-2">
          <input className={kotak} placeholder="Nama kelas, contoh: C Agrotek 2025" value={nama} onChange={(e) => setNama(e.target.value)} />
          <textarea className={kotak} rows={6} placeholder="Tempel daftar NPM (satu per baris)" value={daftar} onChange={(e) => setDaftar(e.target.value)} />
          <button className={tombol} onClick={buatKelas}>Buat kelas</button>
        </div>
      </details>

      <div className="flex flex-wrap gap-4">
        <Link className="text-blue-600" href="/dosen/materi">Kirim materi ke banyak mata kuliah</Link>
        <Link className="text-blue-600" href="/dosen/tugas">Kirim tugas ke banyak mata kuliah</Link>
      </div>
    </main>
  );
}
