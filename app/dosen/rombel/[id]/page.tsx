"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Mahasiswa from "../../../Mahasiswa";
import { supabase, kartu, kotak, tombol, Tab } from "../../../ui";
import { hapusKelas } from "../../../hapus";
import { tanya, beritahu } from "../../../dialog";
import { terbaruDulu } from "../../../semester";

type Matkul = { id: string; nama: string; semester_id: string | null; npm_diizinkan: { npm: string }[] };
type Semester = { id: string; nama: string };

export default function Kelas() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState("Mata kuliah");
  const [nama, setNama] = useState("");
  const [matkul, setMatkul] = useState<Matkul[]>([]);
  const [semester, setSemester] = useState<Semester[]>([]);
  const [aktif, setAktif] = useState("");
  const [baru, setBaru] = useState("");
  const [smtBaru, setSmtBaru] = useState("");
  const [info, setInfo] = useState("");

  const muat = useCallback(async () => {
    const [r, k, s] = await Promise.all([
      supabase.from("rombel").select("nama").eq("id", id).single(),
      supabase.from("kelas").select("id, nama, semester_id, npm_diizinkan(npm)").eq("rombel_id", id).order("nama"),
      supabase.from("semester").select("id, nama"),
    ]);
    const error = r.error || k.error || s.error;
    if (error) return setInfo(`Gagal memuat: ${error.message}`);
    setNama(r.data?.nama ?? "");
    setMatkul(k.data ?? []);
    const smt = (s.data ?? []).sort((a, b) => terbaruDulu(a.nama, b.nama));
    setSemester(smt);
    // Pakai semester yang terakhir dipilih di perangkat ini
    let simpan: string | null = null;
    try { simpan = localStorage.getItem("semester"); } catch {}
    setAktif(simpan === "" ? "" : smt.find((x) => x.id === simpan)?.id ?? smt[0]?.id ?? "");
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  function pilihSemester(x: string) {
    setAktif(x);
    try { localStorage.setItem("semester", x); } catch {}
  }

  async function tambahSemester() {
    if (!smtBaru.trim()) return setInfo("Isi nama semester");
    const { data, error } = await supabase.from("semester").insert({ nama: smtBaru.trim() }).select("id").single();
    if (error) return setInfo(error.code === "23505" ? "Semester itu sudah ada" : error.message);
    setSmtBaru("");
    pilihSemester(data.id);
    setInfo("Semester ditambahkan");
    muat();
  }

  async function tambah() {
    if (!baru.trim()) return setInfo("Isi nama mata kuliah");
    const { error } = await supabase.from("kelas").insert({ nama: baru.trim(), rombel_id: id, semester_id: aktif || null });
    setInfo(error ? error.message : `${baru.trim()} ditambahkan`);
    if (!error) setBaru("");
    muat();
  }

  async function hapus() {
    if (!await tanya(`Hapus ${nama}?\n\n${matkul.length} mata kuliah di dalamnya (semua semester), beserta materi, tugas, jawaban, presensi, dan NILAI ikut terhapus.\n\nTidak bisa dikembalikan. Unduh dulu nilai dan presensi kalau masih perlu.`)) return;
    setInfo("Menghapus...");
    const galat = await hapusKelas(id);
    if (!galat) return window.location.assign("/dosen/kelas");
    setInfo("");
    beritahu(galat);
    muat();
  }

  const tampil = matkul.filter((k) => !aktif || !k.semester_id || k.semester_id === aktif);

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href="/dosen/kelas">← Kelas Saya</Link>
      <h1 className="text-2xl font-bold">{nama}</h1>
      <Tab daftar={["Mata kuliah", "Daftar mahasiswa"]} aktif={tab} pilih={setTab} />
      <p role="status">{info}</p>

      {tab === "Daftar mahasiswa" ? (
        <>
          <p>Daftar semua mahasiswa kelas ini. Peserta tiap mata kuliah diatur di tab Mahasiswa pada mata kuliahnya.</p>
          <Mahasiswa rombelId={id} />
        </>
      ) : (
        <>
          <select className={kotak} aria-label="Semester" value={aktif} onChange={(e) => pilihSemester(e.target.value)}>
            <option value="">Semua semester</option>
            {semester.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
          </select>

          {!tampil.length && <p>Belum ada mata kuliah di semester ini.</p>}
          {tampil.map((k) => (
            <Link key={k.id} href={`/dosen/kelas/${k.id}`} className={kartu}>
              <span className="text-lg font-black">{k.nama}</span>
              <span className="text-sm text-gray-500">
                {k.npm_diizinkan.length} peserta, {semester.find((s) => s.id === k.semester_id)?.nama ?? "semester belum dipilih"}
              </span>
            </Link>
          ))}

          <div className={kartu}>
            <input className={kotak} aria-label="Mata kuliah baru" placeholder="Nama mata kuliah baru" value={baru}
              onChange={(e) => setBaru(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") tambah(); }} />
            <button className={tombol} onClick={tambah}>Tambah mata kuliah</button>
          </div>

          <details className={kartu}>
            <summary className="font-bold">Tambah semester baru</summary>
            <div className="mt-2 flex flex-col gap-2">
              <input className={kotak} aria-label="Semester baru" placeholder="Contoh: Ganjil 2026/2027" value={smtBaru} onChange={(e) => setSmtBaru(e.target.value)} />
              <button className={tombol} onClick={tambahSemester}>Tambah semester</button>
            </div>
          </details>

          <button className="mt-6 self-start font-bold text-red-600" onClick={hapus}>Hapus kelas ini</button>
        </>
      )}
    </main>
  );
}
