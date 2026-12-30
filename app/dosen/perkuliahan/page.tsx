"use client";
import { useState, useEffect } from "react";
import { supabase, kartu, kotak, tombol, buka } from "../../ui";

type Presensi = { npm: string; status: string };
type Pertemuan = { id: string; nomor: number; materi_rencana: string; tanggal_realisasi: string | null;
  materi_realisasi: string; status: string; presensi: Presensi[] };
type Kelas = { id: string; nama: string; rps_path: string | null; npm_diizinkan: { npm: string }[] };
const STATUS = ["Hadir", "Izin", "Sakit", "Alfa"];

export default function Perkuliahan() {
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [kelasId, setKelasId] = useState("");
  const [daftar, setDaftar] = useState<Pertemuan[]>([]);
  const [nama, setNama] = useState<Record<string, string>>({});
  const [p, setP] = useState<Pertemuan | null>(null);
  const [isi, setIsi] = useState<Record<string, string>>({});
  const [jumlah, setJumlah] = useState("16");
  const [pesan, setPesan] = useState("");

  async function muatKelas() {
    const { data, error } = await supabase.from("kelas").select("id, nama, rps_path, npm_diizinkan(npm)").order("nama");
    if (error) return setPesan(`Gagal memuat: ${error.message}`);
    setKelas(data ?? []);
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muatKelas();
  }, []);

  async function muat(id: string) {
    const [t, a] = await Promise.all([
      supabase.from("pertemuan").select("*, presensi(npm, status)").eq("kelas_id", id).order("nomor"),
      supabase.from("anggota_kelas").select("profiles(nama, npm)").eq("kelas_id", id),
    ]);
    const error = t.error || a.error;
    if (error) return setPesan(`Gagal memuat: ${error.message}`);
    setDaftar(t.data ?? []);
    const anggota = (a.data ?? []) as unknown as { profiles: { nama: string; npm: string } }[];
    setNama(Object.fromEntries(anggota.map((x) => [x.profiles.npm, x.profiles.nama])));
  }

  const k = kelas.find((x) => x.id === kelasId);
  const npm = (k?.npm_diizinkan.map((x) => x.npm) ?? []).sort();

  function pilihKelas(id: string) {
    setKelasId(id); setP(null); setDaftar([]); setPesan("");
    if (id) muat(id);
  }
  function pilih(x: Pertemuan | undefined) {
    setP(x ?? null);
    setIsi(Object.fromEntries((x?.presensi ?? []).map((r) => [r.npm, r.status])));
  }

  async function buat() {
    const n = Number(jumlah);
    if (!Number.isInteger(n) || n < 1 || n > 32) return setPesan("Jumlah pertemuan 1 sampai 32");
    const { error } = await supabase.from("pertemuan").upsert(
      Array.from({ length: n }, (_, i) => ({ kelas_id: kelasId, nomor: i + 1 })),
      { onConflict: "kelas_id,nomor", ignoreDuplicates: true });
    setPesan(error ? `Gagal: ${error.message}` : "Pertemuan dibuat");
    muat(kelasId);
  }

  async function unggah(f: File | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf" || f.size > 5 * 1024 * 1024) return setPesan("RPS harus PDF, maksimal 5 MB");
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return setPesan("Silakan login ulang");
    const path = `${u.user.id}/rps-${Date.now()}.pdf`;
    let { error }: { error: { message: string } | null } = await supabase.storage.from("materi").upload(path, f);
    if (!error) error = (await supabase.from("kelas").update({ rps_path: path }).eq("id", kelasId)).error;
    setPesan(error ? `Gagal: ${error.message}` : "RPS diunggah");
    muatKelas();
  }

  async function simpan() {
    if (!p) return;
    let { error } = await supabase.from("pertemuan").update({
      materi_rencana: p.materi_rencana, materi_realisasi: p.materi_realisasi,
      tanggal_realisasi: p.tanggal_realisasi || null, status: p.status }).eq("id", p.id);
    const baris = npm.filter((x) => isi[x]).map((x) => ({ pertemuan_id: p.id, npm: x, status: isi[x] }));
    if (!error && baris.length) error = (await supabase.from("presensi").upsert(baris)).error;
    setPesan(error ? `Gagal: ${error.message}` : `Pertemuan ${p.nomor} disimpan, presensi ${baris.length} mahasiswa`);
    muat(kelasId);
  }

  const hitung = (n: string, s: string) => daftar.filter((t) => t.presensi.some((r) => r.npm === n && r.status === s)).length;

  function ekspor() {
    const aman = (s: string) => `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
    const baris = [["NPM", "Nama", ...STATUS], ...npm.map((n) => [n, nama[n] ?? "", ...STATUS.map((s) => String(hitung(n, s)))])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + baris.map((r) => r.map(aman).join(";")).join("\r\n")], { type: "text/csv" }));
    a.download = `presensi-${k?.nama}.csv`;
    a.click();
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-4">
      <h1 className="text-2xl">Perkuliahan dan presensi</h1>
      <p role="status">{pesan}</p>
      <select aria-label="Kelas" value={kelasId} onChange={(e) => pilihKelas(e.target.value)}>
        <option value="">Pilih kelas</option>
        {kelas.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
      </select>
      {k && (
        <>
          <div className={kartu}>
            <p className="font-bold">RPS</p>
            {k.rps_path && <button className="self-start text-blue-600" onClick={() => buka("materi", k.rps_path!)}>Buka RPS</button>}
            <input key={k.id + k.rps_path} type="file" accept=".pdf" onChange={(e) => unggah(e.target.files?.[0])} />
          </div>
          <div className={kartu}>
            <label>Jumlah pertemuan</label>
            <input type="number" min={1} max={32} value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
            <button className={tombol} onClick={buat}>Buat pertemuan</button>
            <p>{daftar.filter((t) => t.status === "terlaksana").length} dari {daftar.length} terlaksana</p>
          </div>
          <select aria-label="Pertemuan" value={p?.id ?? ""} onChange={(e) => pilih(daftar.find((t) => t.id === e.target.value))}>
            <option value="">Pilih pertemuan</option>
            {daftar.map((t) => <option key={t.id} value={t.id}>Pertemuan {t.nomor} ({t.status})</option>)}
          </select>
          {p && (
            <div className={kartu}>
              <label>Rencana materi</label>
              <textarea className={kotak} value={p.materi_rencana} onChange={(e) => setP({ ...p, materi_rencana: e.target.value })} />
              <label>Materi yang disampaikan</label>
              <textarea className={kotak} value={p.materi_realisasi} onChange={(e) => setP({ ...p, materi_realisasi: e.target.value })} />
              <label>Tanggal pelaksanaan</label>
              <input type="date" value={p.tanggal_realisasi ?? ""} onChange={(e) => setP({ ...p, tanggal_realisasi: e.target.value })} />
              <select aria-label="Status pertemuan" value={p.status} onChange={(e) => setP({ ...p, status: e.target.value })}>
                <option value="rencana">Rencana</option><option value="terlaksana">Terlaksana</option><option value="ditunda">Ditunda</option>
              </select>
              <p className="font-bold">Presensi</p>
              <button className="self-start text-blue-600" onClick={() => setIsi(Object.fromEntries(npm.map((n) => [n, "Hadir"])))}>Tandai semua hadir</button>
              {npm.map((n) => (
                <label key={n} className="flex flex-col gap-1">{nama[n] ?? "Belum daftar"} ({n})
                  <select value={isi[n] ?? ""} onChange={(e) => setIsi({ ...isi, [n]: e.target.value })}>
                    <option value="" disabled>Belum diisi</option>
                    {STATUS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              ))}
              <button className={tombol} onClick={simpan}>Simpan pertemuan</button>
            </div>
          )}
          <h2 className="text-lg font-black">Rekap presensi</h2>
          <div className="overflow-x-auto">
            <table className="w-full bg-white text-sm">
              <thead><tr><th className="p-2 text-left">Mahasiswa</th>{STATUS.map((s) => <th key={s} className="p-2">{s}</th>)}</tr></thead>
              <tbody>{npm.map((n) => (
                <tr key={n} className="border-t"><td className="p-2">{nama[n] ?? n}</td>
                  {STATUS.map((s) => <td key={s} className="p-2 text-center">{hitung(n, s)}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
          <button className={tombol} onClick={ekspor}>Unduh rekap (CSV)</button>
        </>
      )}
    </main>
  );
}
