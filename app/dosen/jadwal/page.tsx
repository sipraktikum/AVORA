"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, kartu, kotak, tombol } from "../../ui";
import { tanya } from "../../dialog";
import { ambilKelas, label } from "../../kelas";

type Jadwal = { id: string; kelas_id: string; hari: number; mulai: string; selesai: string; ruang: string; kelas: { nama: string; rombel: { nama: string } | null } };
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export default function HalamanJadwal() {
  const [jadwal, setJadwal] = useState<Jadwal[]>([]);
  const [kelas, setKelas] = useState<{ id: string; nama: string }[]>([]);
  const [f, setF] = useState({ kelas_id: "", hari: "1", mulai: "", selesai: "", ruang: "" });
  const [pesan, setPesan] = useState("");

  const muat = useCallback(async () => {
    const [j, k] = await Promise.all([
      supabase.from("jadwal").select("*, kelas(nama, rombel(nama))").order("hari").order("mulai"),
      ambilKelas(),
    ]);
    const error = j.error || k.error;
    if (error) return setPesan(`Gagal memuat: ${error.message}`);
    setJadwal((j.data ?? []) as Jadwal[]);
    setKelas(k.data);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function tambah() {
    if (!f.kelas_id || !f.mulai || f.selesai <= f.mulai) return setPesan("Pilih mata kuliah, lalu isi jam mulai dan selesai dengan benar");
    const bentrok = jadwal.find((j) => j.hari === Number(f.hari) && f.mulai < j.selesai.slice(0, 5) && f.selesai > j.mulai.slice(0, 5));
    if (bentrok && !await tanya(`Bentrok dengan ${label(bentrok.kelas)}. Tetap simpan?`)) return;
    const { error } = await supabase.from("jadwal").insert({ ...f, hari: Number(f.hari) });
    setPesan(error ? `Gagal: ${error.message}` : "Jadwal disimpan");
    muat();
  }

  async function hapus(id: string) {
    if (!await tanya("Hapus jadwal ini?")) return;
    const { error } = await supabase.from("jadwal").delete().eq("id", id);
    setPesan(error ? `Gagal: ${error.message}` : "Jadwal dihapus");
    muat();
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-4">
      <h1 className="text-2xl">Jadwal mengajar</h1>
      <p role="status">{pesan}</p>
      <div className={kartu}>
        <select aria-label="Mata kuliah" value={f.kelas_id} onChange={(e) => setF({ ...f, kelas_id: e.target.value })}>
          <option value="">Pilih mata kuliah</option>
          {kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
        <select aria-label="Hari" value={f.hari} onChange={(e) => setF({ ...f, hari: e.target.value })}>
          {HARI.map((h, i) => <option key={h} value={i + 1}>{h}</option>)}
        </select>
        <label>Jam mulai</label>
        <input type="time" value={f.mulai} onChange={(e) => setF({ ...f, mulai: e.target.value })} />
        <label>Jam selesai</label>
        <input type="time" value={f.selesai} onChange={(e) => setF({ ...f, selesai: e.target.value })} />
        <input className={kotak} placeholder="Ruang" value={f.ruang} onChange={(e) => setF({ ...f, ruang: e.target.value })} />
        <button className={tombol} onClick={tambah}>Simpan jadwal</button>
      </div>
      {!jadwal.length && <p>Belum ada jadwal.</p>}
      {HARI.map((h, i) => {
        const isi = jadwal.filter((j) => j.hari === i + 1);
        return isi.length > 0 && (
          <section key={h} className="flex flex-col gap-2">
            <h2 className="text-lg font-black">{h}</h2>
            {isi.map((j) => (
              <div key={j.id} className={kartu}>
                <p className="font-bold">{j.mulai.slice(0, 5)} sampai {j.selesai.slice(0, 5)}, {label(j.kelas)}</p>
                <p>{j.ruang}</p>
                <button className="self-start text-red-600" onClick={() => hapus(j.id)}>Hapus</button>
              </div>
            ))}
          </section>
        );
      })}
    </main>
  );
}
