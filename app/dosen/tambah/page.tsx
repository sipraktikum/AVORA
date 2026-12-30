"use client";
import { useEffect, useState } from "react";
import { supabase, kartu, kotak, tombol } from "../../ui";
import { pecah, simpanNpm } from "../../npm";

export default function Tambah() {
  const [nama, setNama] = useState("");
  const [daftar, setDaftar] = useState("");
  const [pesan, setPesan] = useState("");

  const [kelas, setKelas] = useState<{ id: string; nama: string; semester_id: string | null; npm_diizinkan: { npm: string }[] }[]>([]);
  const [matkul, setMatkul] = useState<{ id: string; nama: string }[]>([]);
  const [asal, setAsal] = useState("");
  const [mk, setMk] = useState("");

  useEffect(() => {
    supabase.from("kelas").select("id, nama, semester_id, npm_diizinkan(npm)").order("nama")
      .then(({ data, error }) => { if (error) setPesan(error.message); setKelas(data ?? []); });
    supabase.from("mata_kuliah").select("id, nama").eq("diarsipkan", false).order("nama")
      .then(({ data }) => setMatkul(data ?? []));
  }, []);

  // Isi otomatis daftar NPM dan nama kelas, keduanya masih bisa diubah
  function pilih(kelasId: string, mkId: string) {
    const k = kelas.find((x) => x.id === kelasId);
    if (kelasId !== asal) setDaftar(k?.npm_diizinkan.map((x) => x.npm).sort().join("\n") ?? "");
    setAsal(kelasId);
    setMk(mkId);
    const m = matkul.find((x) => x.id === mkId);
    if (k) setNama(m ? `${k.nama.split(" - ")[0]} - ${m.nama}` : k.nama.split(" - ")[0]);
  }

  async function buat() {
    if (!nama.trim() || !pecah(daftar).length) return setPesan("Isi nama kelas dan NPM");
    setPesan("Menyimpan...");
    const { data, error } = await supabase.from("kelas").insert({
      nama: nama.trim(), mata_kuliah_id: mk || null,
      semester_id: kelas.find((x) => x.id === asal)?.semester_id ?? null }).select("id").single();
    if (error) return setPesan(error.message);
    const galat = await simpanNpm(data.id, daftar);
    if (galat) return setPesan(galat);
    window.location.assign("/dosen");
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Tambah Kelas</h1>
      <div className={kartu}>
        <label className="font-bold">Salin mahasiswa dari kelas (opsional)</label>
        <select className={kotak} value={asal} onChange={(e) => pilih(e.target.value, mk)}>
          <option value="">Tidak, isi manual</option>
          {kelas.map((k) => <option key={k.id} value={k.id}>{k.nama} ({k.npm_diizinkan.length} mahasiswa)</option>)}
        </select>
        <label className="font-bold">Mata kuliah (opsional)</label>
        <select className={kotak} value={mk} onChange={(e) => pilih(asal, e.target.value)}>
          <option value="">Pilih mata kuliah</option>
          {matkul.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
        </select>
        <input className={kotak} placeholder="Nama kelas" value={nama} onChange={(e) => setNama(e.target.value)} />
        <textarea className={kotak} rows={8} placeholder="Tempel daftar NPM (satu per baris)"
          value={daftar} onChange={(e) => setDaftar(e.target.value)} />
        <button className={tombol} onClick={buat}>Buat Kelas</button>
        <p>{pesan}</p>
      </div>
    </main>
  );
}
