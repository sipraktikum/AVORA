"use client";
import { useState, useEffect } from "react";
import { supabase, kartu, kotak, tombol, buka } from "../../ui";
import { tanya } from "../../dialog";
import { label } from "../../kelas";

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
  const [rps, setRps] = useState<{ file: File; url: string } | null>(null);
  const [kirim, setKirim] = useState(false);
  const [versi, setVersi] = useState(0);

  async function muatKelas() {
    const { data, error } = await supabase.from("kelas").select("id, nama, rps_path, npm_diizinkan(npm), rombel(nama)").order("nama");
    if (error) return setPesan(`Gagal memuat: ${error.message}`);
    setKelas(((data ?? []) as unknown as (Kelas & { rombel: { nama: string } | null })[]).map((x) => ({ ...x, nama: label(x) })));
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

  function pilihRps(f: File | undefined) {
    if (rps) URL.revokeObjectURL(rps.url);
    setRps(null);
    if (!f) return setVersi((v) => v + 1);
    if (f.type !== "application/pdf" || f.size > 5 * 1024 * 1024) return setPesan("RPS harus PDF, maksimal 5 MB");
    setPesan("");
    setRps({ file: f, url: URL.createObjectURL(f) });
  }

  function pilihKelas(id: string) {
    pilihRps(undefined);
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

  async function unggah() {
    if (!rps || kirim) return;
    const f = rps.file;
    setKirim(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { setKirim(false); return setPesan("Silakan login ulang"); }
    const path = `${u.user.id}/rps-${Date.now()}.pdf`;
    let { error }: { error: { message: string } | null } = await supabase.storage.from("materi").upload(path, f);
    if (!error) error = (await supabase.from("kelas").update({ rps_path: path }).eq("id", kelasId)).error;
    setPesan(error ? `Gagal: ${error.message}` : "RPS diunggah");
    setKirim(false);
    if (!error) pilihRps(undefined);
    muatKelas();
  }

  // presensi: "semua" = semua hadir, "pilihan" = yang dicentang tidak masuk, "tanpa" = materi saja
  async function simpan(presensi: "semua" | "pilihan" | "tanpa") {
    if (!p) return;
    const absen = presensi !== "tanpa";
    if (absen && !npm.length) return setPesan("Belum ada mahasiswa di kelas ini");
    if (presensi === "semua" && Object.values(isi).some((s) => s !== "Hadir") && !await tanya("Tandai SEMUA mahasiswa hadir?")) return;
    const hasil: Record<string, string> = Object.fromEntries(npm.map((n) => [n, presensi === "semua" ? "Hadir" : isi[n] ?? "Hadir"]));
    const data = {
      materi_rencana: p.materi_rencana, materi_realisasi: p.materi_realisasi,
      tanggal_realisasi: p.tanggal_realisasi || (absen ? new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }) : null),
      status: absen ? "terlaksana" : p.status };
    let { error } = await supabase.from("pertemuan").update(data).eq("id", p.id);
    if (!error && absen) error = (await supabase.from("presensi").upsert(npm.map((n) => ({ pertemuan_id: p.id, npm: n, status: hasil[n] })))).error;
    if (error) return setPesan(`Gagal: ${error.message}`);
    const masuk = npm.filter((n) => hasil[n] === "Hadir").length;
    setPesan(absen ? `Pertemuan ${p.nomor} disimpan: ${masuk} hadir, ${npm.length - masuk} tidak masuk` : `Materi pertemuan ${p.nomor} disimpan`);
    setP({ ...p, ...data });
    if (absen) setIsi(hasil);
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
      <select aria-label="Mata kuliah" value={kelasId} onChange={(e) => pilihKelas(e.target.value)}>
        <option value="">Pilih mata kuliah</option>
        {kelas.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
      </select>
      {k && (
        <>
          <div className={kartu}>
            <p className="font-bold">RPS</p>
            {k.rps_path && <button className="self-start text-blue-600" onClick={() => buka("materi", k.rps_path!)}>Buka RPS</button>}
            <input key={k.id + k.rps_path + versi} type="file" accept=".pdf" onChange={(e) => pilihRps(e.target.files?.[0])} />
            {rps && (
              <>
                <p>Belum dikirim: {rps.file.name}</p>
                <a className="self-start text-blue-600" href={rps.url} target="_blank" rel="noreferrer">Lihat dulu</a>
                <button className={tombol} disabled={kirim} onClick={unggah}>{kirim ? "Mengirim..." : "Kirim RPS"}</button>
                <button className="self-start text-red-600" disabled={kirim} onClick={() => pilihRps(undefined)}>Batal</button>
              </>
            )}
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
              <button className={tombol} onClick={() => simpan("semua")}>✓ Masuk semua (langsung simpan)</button>
              <p className="text-sm text-gray-500">Atau centang yang tidak masuk. Yang tidak dicentang dihitung hadir.</p>
              {npm.map((n) => {
                const tidak = !!isi[n] && isi[n] !== "Hadir";
                return (
                  <div key={n} className="flex flex-col gap-2">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={tidak} onChange={(e) => setIsi({ ...isi, [n]: e.target.checked ? "Alfa" : "Hadir" })} />
                      {nama[n] ?? "Belum daftar"} ({n})
                    </label>
                    {tidak && (
                      <select aria-label={`Keterangan ${n}`} value={isi[n]} onChange={(e) => setIsi({ ...isi, [n]: e.target.value })}>
                        {STATUS.slice(1).map((s) => <option key={s}>{s}</option>)}
                      </select>
                    )}
                  </div>
                );
              })}
              <button className={tombol} onClick={() => simpan("pilihan")}>Simpan presensi</button>
              <button className="self-start text-blue-600" onClick={() => simpan("tanpa")}>Simpan materi saja (tanpa presensi)</button>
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