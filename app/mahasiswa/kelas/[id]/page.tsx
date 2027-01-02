"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Info from "../../Info";
import { supabase, ambilMateri, buka, waktu, kartu, Tab, DaftarMateri, Soal, LinkTugas, Tenggat, Materi } from "../../../ui";
import { tanya, beritahu } from "../../../dialog";

type Tugas = { perpanjangan: { sampai: string }[]; tautan: string | null; file_path: string | null; id: string; judul: string; instruksi: string | null; deadline: string;
  pengumpulan: { dikunci: boolean; dikumpulkan_pada: string; nilai: number | null; file_path: string | null; tautan: string | null }[] };

export default function Kelas() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState("Materi");
  const [nama, setNama] = useState("");
  const [rombel, setRombel] = useState("");
  const [rps, setRps] = useState<string | null>(null);
  const [materi, setMateri] = useState<Materi[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [pesan, setPesan] = useState("");
  const [link, setLink] = useState<Record<string, string>>({});
  const [file, setFile] = useState<Record<string, File | undefined>>({});
  const [sibuk, setSibuk] = useState("");
  const [versi, setVersi] = useState(0);
  const [kini, setKini] = useState(0);

  const muat = useCallback(() => {
    Promise.all([
      supabase.from("kelas").select("nama, rps_path, rombel(nama)").eq("id", id).single(),
      ambilMateri(id),
      supabase.from("tugas").select("id, judul, instruksi, deadline, file_path, tautan, perpanjangan(sampai), pengumpulan(dikunci, dikumpulkan_pada, nilai, file_path, tautan)")
        .eq("kelas_id", id).order("deadline"),
    ]).then(([k, m, t]) => {
      setKini(Date.now());
      setNama(k.data?.nama ?? "");
      setRombel((k.data?.rombel as unknown as { nama: string } | null)?.nama.trim() ?? "");
      setRps(k.data?.rps_path ?? null);
      setMateri(m);
      setTugas(t.data ?? []);
      if (t.error) setPesan(`Gagal memuat tugas: ${t.error.message}`);
    });
  }, [id]);

  useEffect(() => { muat(); }, [muat]);

  // Perbarui jam berkala supaya pengumpulan tertutup sendiri saat tenggat lewat
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  async function kirim(tugas_id: string) {
    const f = file[tugas_id];
    const tautan = (link[tugas_id] ?? "").trim();
    if (!f && !tautan) return beritahu("Pilih file PDF atau isi link dulu");
    if (f && tautan) return beritahu("Pilih salah satu saja: PDF atau link");
    if (f && (f.type !== "application/pdf" || f.size > 1024 * 1024)) return beritahu("Harus PDF, maksimal 1 MB");
    if (!f && !tautan.startsWith("https://")) return beritahu("Link harus diawali https://");
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return beritahu("Silakan login ulang");
    if (!await tanya(`Kirim ${f ? f.name : tautan}?\n\nPeriksa dengan teliti. Jika dosen sudah mengunci atau menilai, jawaban TIDAK BISA diganti dengan alasan apa pun.`)) return;
    setSibuk(tugas_id);
    const file_path = f ? `${tugas_id}/${u.user.id}.pdf` : null;
    let error: { message: string } | null = null;
    if (f) error = (await supabase.storage.from("tugas").upload(file_path!, f, { upsert: true })).error;
    if (!error) error = (await supabase.from("pengumpulan").upsert(
      { tugas_id, mahasiswa_id: u.user.id, file_path, tautan: tautan || null, file_dihapus: false },
      { onConflict: "tugas_id,mahasiswa_id" })).error;
    // ganti PDF dengan link: hapus PDF lama supaya tidak tertinggal di Storage
    if (!error && !f) await supabase.storage.from("tugas").remove([`${tugas_id}/${u.user.id}.pdf`]);
    setSibuk("");
    if (error) return beritahu(error.message);
    setFile((x) => ({ ...x, [tugas_id]: undefined }));
    setLink((x) => ({ ...x, [tugas_id]: "" }));
    setVersi((v) => v + 1);
    beritahu("Tugas terkumpul");
    muat();
  }

  async function batal(tugas_id: string, path: string | null) {
    if (!await tanya("Batalkan pengumpulan? Kirim lagi sebelum tenggat, atau tugasmu dianggap belum dikumpulkan.")) return;
    setSibuk(tugas_id);
    // hapus file dulu selagi masih diizinkan; kalau gagal, unggahan berikutnya menimpanya
    if (path) await supabase.storage.from("tugas").remove([path]);
    const { error } = await supabase.rpc("batal_kumpul", { p_tugas: tugas_id });
    setSibuk("");
    if (error) beritahu(error.message);
    muat();
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href={rombel ? `/mahasiswa/rombel/${encodeURIComponent(rombel)}` : "/mahasiswa"}>
        ← {rombel || "Kelas Saya"}
      </Link>
      <h1 className="text-2xl font-bold">{nama}</h1>
      <div className={kartu}>
        <p className="font-bold">RPS (Rencana Pembelajaran Semester)</p>
        {rps ? (
          <div className="flex gap-4">
            <button className="text-blue-600" onClick={() => buka("materi", rps)}>Lihat RPS</button>
            <button className="text-blue-600" onClick={() => buka("materi", rps, `RPS - ${nama}.pdf`)}>Unduh RPS</button>
          </div>
        ) : <p>RPS belum diunggah dosen.</p>}
      </div>
      <Tab daftar={["Materi", "Tugas", "Pengumpulan", "Nilai", "Kehadiran", "Jadwal"]} aktif={tab} pilih={(x) => { setTab(x); setPesan(""); }} />
      <p>{pesan}</p>

      {tab === "Materi" && <DaftarMateri materi={materi} />}
      {["Nilai", "Kehadiran", "Jadwal"].includes(tab) && <Info key={id + tab} kelasId={id} tab={tab} />}
      {["Tugas", "Pengumpulan", "Nilai"].includes(tab) && !tugas.length && <p>Belum ada tugas</p>}
      {["Tugas", "Pengumpulan", "Nilai"].includes(tab) && tugas.map((t) => {
        const p = t.pengumpulan[0];
        const batas = new Date(Math.max(Date.parse(t.deadline), Date.parse(t.perpanjangan[0]?.sampai ?? t.deadline))).toISOString();
        const tutup = kini > Date.parse(batas);
        const kunci = !!p && (p.dikunci || p.nilai !== null);
        return (
          <div key={t.id} className={kartu}>
            <p className="font-bold">{t.judul}</p>
            {tab === "Tugas" && <><p className="whitespace-pre-wrap">{t.instruksi}</p><Tenggat batas={batas} sudah={!!p} />{batas !== new Date(t.deadline).toISOString() && <p className="font-bold">Sudah diperpanjang dosen</p>}<LinkTugas url={t.tautan} /><Soal path={t.file_path} judul={t.judul} /></>}
            {tab === "Pengumpulan" && (
              <>
                <Tenggat batas={batas} sudah={!!p} />
                <p>{p ? `Dikumpulkan: ${waktu(p.dikumpulkan_pada)}` : "Belum dikumpulkan"}
                  {p && new Date(p.dikumpulkan_pada) > new Date(t.deadline) && " (terlambat)"}</p>
                {p?.tautan && <a className="break-all text-blue-600" href={p.tautan} target="_blank" rel="noreferrer">{p.tautan}</a>}
                {p?.file_path && <p>File PDF sudah terkirim</p>}
                {kunci ? <p className="font-bold text-red-600">🔒 Jawaban sudah dikunci. Tidak bisa diganti atau dibatalkan.</p>
                : tutup ? <p className="text-red-600">Pengumpulan ditutup. Minta perpanjangan ke dosen.</p> : <>
                <p className="rounded-lg bg-yellow-100 p-3 text-sm text-yellow-900">⚠️ Hati-hati dan teliti. Jawaban yang sudah dikunci atau dinilai dosen tidak bisa diganti dengan alasan apa pun.</p>
                {p && <button className="self-start text-red-600" disabled={sibuk === t.id} onClick={() => batal(t.id, p.file_path)}>Batalkan pengumpulan</button>}
                <label className="font-bold">Unggah PDF (maks. 1 MB)</label>
                <input key={versi} type="file" accept=".pdf" onChange={(e) => setFile({ ...file, [t.id]: e.target.files?.[0] })} />
                {(file[t.id]?.size ?? 0) > 1024 * 1024 && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    <p>Ukuran file {(file[t.id]!.size / 1024 / 1024).toFixed(1)} MB, melebihi batas 1 MB. Kompres dulu, cek hasilnya masih terbaca, lalu pilih file yang baru.</p>
                    <a className="font-bold underline" href="https://www.ilovepdf.com/compress_pdf" target="_blank" rel="noreferrer">Kompres di iLovePDF</a>
                  </div>
                )}
                <label className="font-bold">Atau kumpulkan link</label>
                <input className="rounded-lg border p-3" type="url" placeholder="https://..."
                  value={link[t.id] ?? ""} onChange={(e) => setLink({ ...link, [t.id]: e.target.value })} />
                <button className="rounded-lg bg-blue-600 p-3 text-white" disabled={sibuk === t.id} onClick={() => kirim(t.id)}>
                  {sibuk === t.id ? "Mengirim..." : "Selesai"}</button>
                </>}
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
