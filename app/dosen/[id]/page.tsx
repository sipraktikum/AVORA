"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

type Kumpul = { id: string; mahasiswa_id: string; file_path: string | null;
  dikumpulkan_pada: string; nilai: number | null };
type Tugas = { id: string; judul: string; instruksi: string | null; deadline: string;
  pengumpulan: Kumpul[] };
type Materi = { id: string; judul: string; file_path: string | null; tautan: string | null };
type Anggota = { mahasiswa_id: string; profiles: { nama: string; npm: string } };

const supabase = createClient();
const waktu = (s: string) =>
  new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB";

export default function DetailKelas() {
  const { id } = useParams<{ id: string }>();
  const [nama, setNama] = useState("");
  const [materi, setMateri] = useState<Materi[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [anggota, setAnggota] = useState<Anggota[]>([]);
  const [npm, setNpm] = useState<string[]>([]);
  const [pesan, setPesan] = useState("");

  const muat = useCallback(async () => {
    const [k, m, t, a, n] = await Promise.all([
      supabase.from("kelas").select("nama").eq("id", id).single(),
      supabase.from("materi").select("id, judul, file_path, tautan, materi_kelas!inner(kelas_id)")
        .eq("materi_kelas.kelas_id", id),
      supabase.from("tugas").select("id, judul, instruksi, deadline, pengumpulan(id, mahasiswa_id, file_path, dikumpulkan_pada, nilai)")
        .eq("kelas_id", id).order("deadline"),
      supabase.from("anggota_kelas").select("mahasiswa_id, profiles(nama, npm)").eq("kelas_id", id),
      supabase.from("npm_diizinkan").select("npm").eq("kelas_id", id),
    ]);
    const error = k.error || m.error || t.error || a.error || n.error;
    if (error) return setPesan(error.message);
    setNama(k.data!.nama);
    setMateri(m.data ?? []);
    setTugas(t.data ?? []);
    setAnggota((a.data ?? []) as unknown as Anggota[]);
    setNpm((n.data ?? []).map((x) => x.npm));
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function buka(bucket: string, path: string) {
    const tab = window.open("", "_blank");
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
    if (error) {
      tab?.close();
      return setPesan(error.message);
    }
    if (tab) tab.location.href = data.signedUrl;
  }

  async function beriNilai(kumpulId: string, teks: string) {
    if (teks === "") return;
    const { error } = await supabase.from("pengumpulan")
      .update({ nilai: Number(teks) }).eq("id", kumpulId);
    setPesan(error ? error.message : "Nilai tersimpan");
    muat();
  }

  const belumMasuk = npm.filter((x) => !anggota.some((a) => a.profiles.npm === x));

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href="/dosen">← Kelas Saya</Link>
      <h1 className="text-2xl font-bold">{nama}</h1>
      <p>{anggota.length} dari {npm.length} mahasiswa sudah masuk</p>
      {belumMasuk.length > 0 && (
        <details><summary>Belum pernah masuk ({belumMasuk.length})</summary>
          {belumMasuk.join(", ")}</details>
      )}
      <p>{pesan}</p>

      <h2 className="text-xl font-bold">Materi ({materi.length})</h2>
      {materi.map((m) => (
        <div key={m.id} className="flex justify-between rounded-lg border p-3">
          <span>{m.judul}</span>
          {m.file_path
            ? <button className="text-blue-600" onClick={() => buka("materi", m.file_path!)}>Buka</button>
            : <a className="text-blue-600" href={m.tautan!} target="_blank">Tautan</a>}
        </div>
      ))}

      <h2 className="text-xl font-bold">Tugas ({tugas.length})</h2>
      {tugas.map((t) => (
        <details key={t.id} className="rounded-lg border p-3">
          <summary className="font-bold">
            {t.judul} — {t.pengumpulan.length}/{npm.length} mengumpulkan
          </summary>
          <p className="whitespace-pre-wrap">{t.instruksi}</p>
          <p>Deadline: {waktu(t.deadline)}</p>
          {anggota.map((a) => {
            const p = t.pengumpulan.find((x) => x.mahasiswa_id === a.mahasiswa_id);
            return (
              <div key={a.mahasiswa_id} className="border-t py-2">
                <p>{a.profiles.nama} ({a.profiles.npm})</p>
                {!p ? <p className="text-red-600">Belum mengumpulkan</p> : (
                  <div className="flex flex-wrap items-center gap-3">
                    <span>{waktu(p.dikumpulkan_pada)}
                      {new Date(p.dikumpulkan_pada) > new Date(t.deadline) && " (terlambat)"}</span>
                    {p.file_path && <button className="text-blue-600"
                      onClick={() => buka("tugas", p.file_path!)}>Buka file</button>}
                    <input className="w-24 rounded border p-1" type="number" min={0} max={100}
                      placeholder="Nilai" defaultValue={p.nilai ?? ""}
                      onBlur={(e) => beriNilai(p.id, e.target.value)} />
                  </div>
                )}
              </div>
            );
          })}
          {belumMasuk.length > 0 && <p className="text-red-600">
            Belum masuk web, belum mengumpulkan: {belumMasuk.join(", ")}</p>}
        </details>
      ))}
    </main>
  );
}