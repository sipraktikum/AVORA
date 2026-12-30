"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Info from "../../Info";
import { supabase, ambilMateri, waktu, kartu, Tab, DaftarMateri, Soal, Materi } from "../../../ui";

type Tugas = { file_path: string | null; id: string; judul: string; instruksi: string | null; deadline: string;
  pengumpulan: { dikumpulkan_pada: string; nilai: number | null; file_path: string | null; tautan: string | null }[] };

export default function Kelas() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState("Materi");
  const [nama, setNama] = useState("");
  const [materi, setMateri] = useState<Materi[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [pesan, setPesan] = useState("");
  const [link, setLink] = useState<Record<string, string>>({});
  const [file, setFile] = useState<Record<string, File | undefined>>({});
  const [sibuk, setSibuk] = useState("");
  const [versi, setVersi] = useState(0);

  const muat = useCallback(() => {
    Promise.all([
      supabase.from("kelas").select("nama").eq("id", id).single(),
      ambilMateri(id),
      supabase.from("tugas").select("id, judul, instruksi, deadline, file_path, pengumpulan(dikumpulkan_pada, nilai, file_path, tautan)")
        .eq("kelas_id", id).order("deadline"),
    ]).then(([k, m, t]) => {
      setNama(k.data?.nama ?? "");
      setMateri(m);
      setTugas(t.data ?? []);
    });
  }, [id]);

  useEffect(() => { muat(); }, [muat]);

  async function kirim(tugas_id: string) {
    const f = file[tugas_id];
    const tautan = (link[tugas_id] ?? "").trim();
    if (!f && !tautan) return alert("Pilih file PDF atau isi link dulu");
    if (f && tautan) return alert("Pilih salah satu saja: PDF atau link");
    if (f && (f.type !== "application/pdf" || f.size > 1024 * 1024)) return alert("Harus PDF, maksimal 1 MB");
    if (!f && !tautan.startsWith("https://")) return alert("Link harus diawali https://");
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return alert("Silakan login ulang");
    setSibuk(tugas_id);
    const file_path = f ? `${tugas_id}/${u.user.id}.pdf` : null;
    let error: { message: string } | null = null;
    if (f) error = (await supabase.storage.from("tugas").upload(file_path!, f, { upsert: true })).error;
    if (!error) error = (await supabase.from("pengumpulan").upsert(
      { tugas_id, mahasiswa_id: u.user.id, file_path, tautan: tautan || null },
      { onConflict: "tugas_id,mahasiswa_id" })).error;
    setSibuk("");
    if (error) return alert(error.message);
    setFile((x) => ({ ...x, [tugas_id]: undefined }));
    setLink((x) => ({ ...x, [tugas_id]: "" }));
    setVersi((v) => v + 1);
    alert("Tugas terkumpul");
    muat();
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href="/mahasiswa">← Kelas Saya</Link>
      <h1 className="text-2xl font-bold">{nama}</h1>
      <Tab daftar={["Materi", "Tugas", "Pengumpulan", "Nilai", "Kehadiran", "Jadwal"]} aktif={tab} pilih={(x) => { setTab(x); setPesan(""); }} />
      <p>{pesan}</p>

      {tab === "Materi" && <DaftarMateri materi={materi} />}
      {["Nilai", "Kehadiran", "Jadwal"].includes(tab) && <Info key={id + tab} kelasId={id} tab={tab} />}
      {["Tugas", "Pengumpulan", "Nilai"].includes(tab) && !tugas.length && <p>Belum ada tugas</p>}
      {["Tugas", "Pengumpulan", "Nilai"].includes(tab) && tugas.map((t) => {
        const p = t.pengumpulan[0];
        return (
          <div key={t.id} className={kartu}>
            <p className="font-bold">{t.judul}</p>
            {tab === "Tugas" && <><p className="whitespace-pre-wrap">{t.instruksi}</p><p>Deadline: {waktu(t.deadline)}</p><Soal path={t.file_path} judul={t.judul} /></>}
            {tab === "Pengumpulan" && (
              <>
                <p>{p ? `Dikumpulkan: ${waktu(p.dikumpulkan_pada)}` : "Belum dikumpulkan"}
                  {p && new Date(p.dikumpulkan_pada) > new Date(t.deadline) && " (terlambat)"}</p>
                {p?.tautan && <a className="break-all text-blue-600" href={p.tautan} target="_blank" rel="noreferrer">{p.tautan}</a>}
                {p?.file_path && <p>File PDF sudah terkirim</p>}
                <label className="font-bold">Unggah PDF (maks. 1 MB)</label>
                <input key={versi} type="file" accept=".pdf" onChange={(e) => setFile({ ...file, [t.id]: e.target.files?.[0] })} />
                <label className="font-bold">Atau kumpulkan link</label>
                <input className="rounded-lg border p-3" type="url" placeholder="https://..."
                  value={link[t.id] ?? ""} onChange={(e) => setLink({ ...link, [t.id]: e.target.value })} />
                <button className="rounded-lg bg-blue-600 p-3 text-white" disabled={sibuk === t.id} onClick={() => kirim(t.id)}>
                  {sibuk === t.id ? "Mengirim..." : "Selesai"}</button>
              </>
            )}
            {tab === "Nilai" && <p className="text-2xl font-black">{p?.nilai ?? "Belum dinilai"}</p>}
          </div>
        );
      })}
      <div id="pratinjau" className="overflow-auto text-black" />
    </main>
  );
}
