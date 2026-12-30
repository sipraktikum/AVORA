"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, kartu, kotak, tombol } from "../../ui";

type Matkul = { id: string; kode: string; nama: string; sks: number; diarsipkan: boolean };
type Semester = { id: string; nama: string };
type Kelas = { id: string; nama: string; mata_kuliah_id: string | null; semester_id: string | null };
const kosong = { id: "", kode: "", nama: "", sks: "3" };

export default function HalamanMatkul() {
  const [matkul, setMatkul] = useState<Matkul[]>([]);
  const [semester, setSemester] = useState<Semester[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [f, setF] = useState(kosong);
  const [baru, setBaru] = useState("");
  const [cari, setCari] = useState("");
  const [arsip, setArsip] = useState(false);
  const [pesan, setPesan] = useState("");

  const muat = useCallback(async () => {
    const [m, s, k] = await Promise.all([
      supabase.from("mata_kuliah").select("id, kode, nama, sks, diarsipkan").order("nama"),
      supabase.from("semester").select("id, nama").order("nama", { ascending: false }),
      supabase.from("kelas").select("id, nama, mata_kuliah_id, semester_id").order("nama"),
    ]);
    const error = m.error || s.error || k.error;
    if (error) return setPesan(`Gagal memuat: ${error.message}`);
    setMatkul(m.data ?? []);
    setSemester(s.data ?? []);
    setKelas(k.data ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function selesai(error: { message: string } | null, sukses: string) {
    setPesan(error ? `Gagal: ${error.message}` : sukses);
    await muat();
    return !error;
  }

  async function simpan() {
    const data = { kode: f.kode.trim().toUpperCase(), nama: f.nama.trim(), sks: Number(f.sks) };
    if (!data.kode || !data.nama) return setPesan("Isi kode dan nama mata kuliah");
    const { error } = f.id
      ? await supabase.from("mata_kuliah").update(data).eq("id", f.id)
      : await supabase.from("mata_kuliah").insert(data);
    if (await selesai(error, "Mata kuliah disimpan")) setF(kosong);
  }

  async function tambahSemester() {
    if (!baru.trim()) return setPesan("Isi nama semester");
    const { error } = await supabase.from("semester").insert({ nama: baru.trim() });
    if (await selesai(error, "Semester disimpan")) setBaru("");
  }

  async function atur(id: string, data: Partial<Kelas>) {
    const { error } = await supabase.from("kelas").update(data).eq("id", id);
    await selesai(error, "Kelas diperbarui");
  }

  async function arsipkan(m: Matkul) {
    if (!m.diarsipkan && !confirm(`Arsipkan ${m.nama}?`)) return;
    const { error } = await supabase.from("mata_kuliah").update({ diarsipkan: !m.diarsipkan }).eq("id", m.id);
    await selesai(error, m.diarsipkan ? "Mata kuliah dipulihkan" : "Mata kuliah diarsipkan");
  }

  const tampil = matkul.filter((m) => m.diarsipkan === arsip && `${m.kode} ${m.nama}`.toLowerCase().includes(cari.toLowerCase()));

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-4">
      <h1 className="text-2xl">Mata kuliah</h1>
      <p role="status">{pesan}</p>

      <div className={kartu}>
        <p className="font-bold">{f.id ? "Ubah mata kuliah" : "Tambah mata kuliah"}</p>
        <input className={kotak} placeholder="Kode" value={f.kode} onChange={(e) => setF({ ...f, kode: e.target.value })} />
        <input className={kotak} placeholder="Nama" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
        <label>SKS</label>
        <input className={kotak} type="number" min={1} max={8} value={f.sks} onChange={(e) => setF({ ...f, sks: e.target.value })} />
        <button className={tombol} onClick={simpan}>Simpan mata kuliah</button>
        {f.id && <button onClick={() => setF(kosong)}>Batal</button>}
      </div>

      <input className={kotak} placeholder="Cari kode atau nama" value={cari} onChange={(e) => setCari(e.target.value)} />
      <label className="flex gap-2"><input type="checkbox" checked={arsip} onChange={(e) => setArsip(e.target.checked)} />Tampilkan arsip</label>
      {!tampil.length && <p>Tidak ada mata kuliah.</p>}
      {tampil.map((m) => (
        <div key={m.id} className={kartu}>
          <p className="font-bold">{m.kode} {m.nama} ({m.sks} SKS)</p>
          <div className="flex gap-4">
            <button className="text-blue-600" onClick={() => setF({ ...m, sks: String(m.sks) })}>Ubah</button>
            <button className="text-blue-600" onClick={() => arsipkan(m)}>{m.diarsipkan ? "Pulihkan" : "Arsipkan"}</button>
          </div>
        </div>
      ))}

      <h2 className="text-lg font-black">Semester</h2>
      <input className={kotak} placeholder="Contoh: Ganjil 2026/2027" value={baru} onChange={(e) => setBaru(e.target.value)} />
      <button className={tombol} onClick={tambahSemester}>Tambah semester</button>

      <h2 className="text-lg font-black">Atur kelas</h2>
      {kelas.map((k) => (
        <div key={k.id} className={kartu}>
          <p className="font-bold">{k.nama}</p>
          <select aria-label={`Mata kuliah ${k.nama}`} value={k.mata_kuliah_id ?? ""}
            onChange={(e) => atur(k.id, { mata_kuliah_id: e.target.value || null })}>
            <option value="">Pilih mata kuliah</option>
            {matkul.filter((m) => !m.diarsipkan || m.id === k.mata_kuliah_id).map((m) => <option key={m.id} value={m.id}>{m.kode} {m.nama}</option>)}
          </select>
          <select aria-label={`Semester ${k.nama}`} value={k.semester_id ?? ""}
            onChange={(e) => atur(k.id, { semester_id: e.target.value || null })}>
            <option value="">Pilih semester</option>
            {semester.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>
        </div>
      ))}
    </main>
  );
}
