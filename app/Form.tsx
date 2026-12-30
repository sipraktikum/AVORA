"use client";
import { useEffect, useState } from "react";
import { supabase, kartu, kotak, tombol } from "./ui";

export default function Form({ jenis, kelasId, selesai }:
  { jenis: "materi" | "tugas"; kelasId?: string; selesai?: () => void }) {
  const [kelas, setKelas] = useState<{ id: string; nama: string }[]>([]);
  const [pilih, setPilih] = useState<string[]>(kelasId ? [kelasId] : []);
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [deadline, setDeadline] = useState("");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    if (!kelasId) supabase.from("kelas").select("id, nama").order("nama")
      .then(({ data }) => setKelas(data ?? []));
  }, [kelasId]);

  async function kirimTugas() {
    if (!deadline) return "Isi deadline";
    let tautan = link.trim();
    if (tautan && !/^https?:\/\//i.test(tautan)) tautan = `https://${tautan}`;
    let file_path: string | null = null;
    if (file) {
      if (file.size > 5 * 1024 * 1024) return "File maksimal 5 MB";
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return "Silakan login ulang";
      file_path = `${u.user.id}/soal-${Date.now()}.${file.name.split(".").pop()!.toLowerCase()}`;
      const { error } = await supabase.storage.from("materi").upload(file_path, file);
      if (error) return error.message;
    }
    const { error } = await supabase.from("tugas").insert(pilih.map((kelas_id) => ({
      kelas_id, file_path, tautan: tautan || null, judul: judul.trim(), instruksi: isi,
      deadline: new Date(deadline + "+07:00").toISOString() })));
    return error?.message;
  }

  async function kirimMateri() {
    if (!file && !isi.trim()) return "Pilih file atau isi tautan";
    if (file && file.size > 5 * 1024 * 1024) return "File maksimal 5 MB";
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return "Silakan login ulang";
    let file_path: string | null = null;
    if (file) {
      file_path = `${u.user.id}/${Date.now()}.${file.name.split(".").pop()!.toLowerCase()}`;
      const { error } = await supabase.storage.from("materi").upload(file_path, file);
      if (error) return error.message;
    }
    const { data: m, error } = await supabase.from("materi")
      .insert({ judul: judul.trim(), file_path, tautan: isi.trim() || null }).select("id").single();
    if (error) return error.message;
    const { error: e } = await supabase.from("materi_kelas")
      .insert(pilih.map((kelas_id) => ({ materi_id: m.id, kelas_id })));
    return e?.message;
  }

  async function kirim() {
    if (!judul.trim() || !pilih.length) return setPesan("Isi judul dan pilih kelas");
    setPesan("Mengirim...");
    const galat = jenis === "tugas" ? await kirimTugas() : await kirimMateri();
    if (galat) return setPesan(galat);
    setJudul(""); setIsi(""); setLink("");
    setPesan("Berhasil dikirim");
    selesai?.();
  }

  return (
    <div className={kartu}>
      <p className="font-bold">{jenis === "tugas" ? "Tugas baru" : "Upload materi"}</p>
      <input className={kotak} placeholder="Judul" value={judul} onChange={(e) => setJudul(e.target.value)} />
      {jenis === "tugas" ? (
        <>
          <textarea className={kotak} rows={3} placeholder="Instruksi" value={isi} onChange={(e) => setIsi(e.target.value)} />
          <label>Link video atau bahan (opsional)</label>
          <input className={kotak} type="url" placeholder="https://youtube.com/..." value={link} onChange={(e) => setLink(e.target.value)} />
          <label>File soal (opsional, maks. 5 MB)</label>
          <input className={kotak} type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <label>Deadline (WIB)</label>
          <input className={kotak} type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </>
      ) : (
        <>
          <input className={kotak} type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <input className={kotak} placeholder="Atau tautan https://..." value={isi} onChange={(e) => setIsi(e.target.value)} />
        </>
      )}
      {!kelasId && kelas.map((k) => (
        <label key={k.id} className="flex gap-2">
          <input type="checkbox" checked={pilih.includes(k.id)}
            onChange={(e) => setPilih(e.target.checked ? [...pilih, k.id] : pilih.filter((x) => x !== k.id))} />
          {k.nama}
        </label>
      ))}
      <button className={tombol} onClick={kirim}>Kirim</button>
      <p>{pesan}</p>
    </div>
  );
}
