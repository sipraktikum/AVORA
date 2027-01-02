"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Form from "../../../Form";
import Peserta from "../../../Peserta";
import { hapusMateri, hapusTugas, hapusJawaban, hapusMatkul } from "../../../hapus";
import { supabase, ambilMateri, buka, waktu, kartu, kotak, Tab, DaftarMateri, Soal, LinkTugas, Materi } from "../../../ui";
import { tanya, beritahu } from "../../../dialog";

type Kumpul = { dikunci: boolean; id: string; mahasiswa_id: string; file_path: string | null; tautan: string | null; dikumpulkan_pada: string; nilai: number | null; file_dihapus: boolean };
type Tugas = { perpanjangan: { mahasiswa_id: string; sampai: string }[]; tautan: string | null; file_path: string | null; id: string; judul: string; instruksi: string | null; deadline: string; pengumpulan: Kumpul[] };
type Anggota = { mahasiswa_id: string; profiles: { nama: string; npm: string } };

export default function Kelas() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState("Materi");
  const [nama, setNama] = useState("");
  const [rombel, setRombel] = useState<{ id: string; nama: string } | null>(null);
  const [materi, setMateri] = useState<Materi[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [anggota, setAnggota] = useState<Anggota[]>([]);
  const [dipilih, setDipilih] = useState("");
  const [baru, setBaru] = useState("");
  const [semester, setSemester] = useState<{ id: string; nama: string }[]>([]);
  const [smt, setSmt] = useState("");

  const muat = useCallback(() => {
    Promise.all([
      supabase.from("kelas").select("nama, semester_id, rombel(id, nama)").eq("id", id).single(),
      ambilMateri(id),
      supabase.from("tugas").select("id, judul, instruksi, deadline, file_path, tautan, perpanjangan(mahasiswa_id, sampai), pengumpulan(dikunci, id, mahasiswa_id, file_path, tautan, dikumpulkan_pada, nilai, file_dihapus)")
        .eq("kelas_id", id).order("deadline"),
      supabase.from("anggota_kelas").select("mahasiswa_id, profiles(nama, npm)").eq("kelas_id", id),
    ]).then(([k, m, t, a]) => {
      setNama(k.data?.nama ?? "");
      setSmt(k.data?.semester_id ?? "");
      setRombel((k.data?.rombel ?? null) as unknown as { id: string; nama: string } | null);
      setMateri(m);
      setTugas(t.data ?? []);
      if (t.error) beritahu(`Gagal memuat tugas: ${t.error.message}`);
      setAnggota((a.data ?? []) as unknown as Anggota[]);
    });
  }, [id]);

  useEffect(() => { muat(); }, [muat]);
  useEffect(() => {
    supabase.from("semester").select("id, nama").order("nama").then(({ data }) => setSemester(data ?? []));
  }, []);

  async function aturSemester(x: string) {
    const { error } = await supabase.from("kelas").update({ semester_id: x || null }).eq("id", id);
    if (error) beritahu(error.message);
    else setSmt(x);
  }

  async function beriNilai(kumpulId: string, teks: string) {
    if (teks === "") return;
    const { error } = await supabase.from("pengumpulan").update({ nilai: Number(teks) }).eq("id", kumpulId);
    if (error) beritahu(error.message);
    muat();
  }

  async function perpanjang(tugas_id: string, mahasiswa_id?: string) {
    if (!baru) return beritahu("Isi dulu batas waktu baru di atas");
    const waktuBaru = new Date(baru + "+07:00");
    if (waktuBaru.getTime() <= Date.now()) return beritahu("Batas baru harus setelah sekarang");
    const sampai = waktuBaru.toISOString();
    const { error } = mahasiswa_id
      ? await supabase.from("perpanjangan").upsert({ tugas_id, mahasiswa_id, sampai })
      : await supabase.from("tugas").update({ deadline: sampai }).eq("id", tugas_id);
    beritahu(error ? error.message : "Tenggat diperpanjang");
    muat();
  }

  async function kunci(ids: string[]) {
    if (!ids.length) return beritahu("Tidak ada jawaban yang bisa dikunci");
    if (!await tanya(`Kunci ${ids.length} jawaban? Kunci tidak bisa dibuka lagi.`)) return;
    const { error } = await supabase.from("pengumpulan").update({ dikunci: true }).in("id", ids);
    if (error) beritahu(error.message);
    muat();
  }

  async function hapus(pertanyaan: string, aksi: () => Promise<string>) {
    if (!await tanya(`${pertanyaan}\n\nTidak bisa dikembalikan.`)) return;
    const galat = await aksi();
    beritahu(galat || "Berhasil dihapus");
    muat();
  }

  async function hapusSemua() {
    if (!await tanya(`Hapus mata kuliah ${nama}?\n\nMateri, tugas, jawaban, presensi, dan NILAI ikut terhapus.\n\nTidak bisa dikembalikan.`)) return;
    const galat = await hapusMatkul(id);
    if (galat) return beritahu(galat);
    window.location.assign(rombel ? `/dosen/rombel/${rombel.id}` : "/dosen/kelas");
  }

  const t = tugas.find((x) => x.id === dipilih) ?? tugas[0];

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href={rombel ? `/dosen/rombel/${rombel.id}` : "/dosen/kelas"}>
        ← {rombel?.nama ?? "Kelas Saya"}
      </Link>
      <h1 className="text-2xl font-bold">{nama}</h1>
      {rombel && <p>{rombel.nama}</p>}
      <select className={kotak} aria-label="Semester mata kuliah" value={smt} onChange={(e) => aturSemester(e.target.value)}>
        <option value="">Semester belum dipilih</option>
        {semester.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
      </select>
      <Tab daftar={["Materi", "Tugas", "Nilai", "Mahasiswa"]} aktif={tab} pilih={setTab} />

      {tab === "Materi" && <><Form key="m" jenis="materi" kelasId={id} selesai={muat} /><DaftarMateri materi={materi} hapus={(m) => hapus(`Hapus materi "${m.judul}" dari kelas ini?`, () => hapusMateri(m.id, id, m.file_path))} /></>}

      {tab === "Mahasiswa" && (rombel
        ? <Peserta kelasId={id} rombelId={rombel.id} />
        : <p>Masukkan dulu mata kuliah ini ke sebuah kelas lewat Beranda.</p>)}

      {tab === "Tugas" && (
        <>
          <Form key="t" jenis="tugas" kelasId={id} selesai={muat} />
          {tugas.map((x) => (
            <div key={x.id} className={kartu}>
              <p className="font-bold">{x.judul}</p>
              <p className="whitespace-pre-wrap">{x.instruksi}</p>
              <LinkTugas url={x.tautan} /><Soal path={x.file_path} judul={x.judul} />
              <p>Deadline: {waktu(x.deadline)}</p>
              <p>{x.pengumpulan.length} dari {anggota.length} mahasiswa mengumpulkan</p>
              <button className="self-start font-bold text-red-600" onClick={() => hapus(
                `Hapus tugas "${x.judul}"? Semua jawaban DAN NILAI tugas ini ikut terhapus.`,
                () => hapusTugas(x.id, x.file_path))}>Hapus tugas</button>
            </div>
          ))}
        </>
      )}

      {tab === "Nilai" && (!t ? <p>Belum ada tugas</p> : (
        <>
          <select className={kotak} value={t.id} onChange={(e) => setDipilih(e.target.value)}>
            {tugas.map((x) => <option key={x.id} value={x.id}>{x.judul}</option>)}
          </select>
          <div className={kartu}>
            <p>Deadline: {waktu(t.deadline)}</p>
            <label className="font-bold">Batas waktu baru (WIB)</label>
            <input className={kotak} type="datetime-local" value={baru} onChange={(e) => setBaru(e.target.value)} />
            <button className="self-start text-blue-600" onClick={() => perpanjang(t.id)}>Perpanjang untuk semua</button>
            <button className="self-start font-bold text-red-600" onClick={() => kunci(t.pengumpulan.filter((x) => !x.dikunci).map((x) => x.id))}>🔒 Kunci semua yang sudah mengumpulkan</button>
            <button className="self-start font-bold text-red-600" onClick={() => hapus(
              `Hapus semua file PDF jawaban "${t.judul}"? Nilai tetap tersimpan. Unduh dulu kalau masih perlu.`,
              () => hapusJawaban(t.id))}>Hapus file jawaban (nilai tetap)</button>
          </div>
          {anggota.map((a) => {
            const p = t.pengumpulan.find((x) => x.mahasiswa_id === a.mahasiswa_id);
            const e = t.perpanjangan.find((x) => x.mahasiswa_id === a.mahasiswa_id);
            return (
              <div key={t.id + a.mahasiswa_id} className={kartu}>
                <p className="font-bold">{a.profiles.nama} ({a.profiles.npm})</p>
                {e && <p>Diperpanjang sampai {waktu(e.sampai)}</p>}
                <button className="self-start text-blue-600" onClick={() => perpanjang(t.id, a.mahasiswa_id)}>Perpanjang mahasiswa ini</button>
                {!p ? <p className="text-red-600">Belum mengumpulkan</p> : (
                  <>
                    <p>{waktu(p.dikumpulkan_pada)}{new Date(p.dikumpulkan_pada) > new Date(t.deadline) && " (terlambat)"}</p>
                    {p.dikunci || p.nilai !== null
                      ? <p className="font-bold">🔒 Terkunci</p>
                      : <button className="self-start text-red-600" onClick={() => kunci([p.id])}>Kunci jawaban</button>}
                    {p.file_dihapus ? <p>File sudah dihapus</p>
                      : p.file_path && <button className="self-start text-blue-600" onClick={() => buka("tugas", p.file_path!)}>Buka file</button>}
                    {p.tautan && <a className="self-start text-blue-600" href={p.tautan} target="_blank" rel="noreferrer">Buka link</a>}
                    <input className={kotak} type="number" min={0} max={100} placeholder="Nilai"
                      defaultValue={p.nilai ?? ""} onBlur={(e) => beriNilai(p.id, e.target.value)} />
                  </>
                )}
              </div>
            );
          })}
        </>
      ))}
      <button className="mt-6 self-start font-bold text-red-600" onClick={hapusSemua}>Hapus mata kuliah ini</button>
      <div id="pratinjau" className="overflow-auto text-black" />
    </main>
  );
}
