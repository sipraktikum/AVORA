"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Form from "../../../Form";
import Mahasiswa from "../../../Mahasiswa";
import { supabase, ambilMateri, buka, waktu, kartu, kotak, Tab, DaftarMateri, Soal, Materi } from "../../../ui";

type Kumpul = { id: string; mahasiswa_id: string; file_path: string | null; tautan: string | null; dikumpulkan_pada: string; nilai: number | null };
type Tugas = { file_path: string | null; id: string; judul: string; instruksi: string | null; deadline: string; pengumpulan: Kumpul[] };
type Anggota = { mahasiswa_id: string; profiles: { nama: string; npm: string } };

export default function Kelas() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState("Materi");
  const [nama, setNama] = useState("");
  const [materi, setMateri] = useState<Materi[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [anggota, setAnggota] = useState<Anggota[]>([]);
  const [dipilih, setDipilih] = useState("");

  const muat = useCallback(() => {
    Promise.all([
      supabase.from("kelas").select("nama").eq("id", id).single(),
      ambilMateri(id),
      supabase.from("tugas").select("id, judul, instruksi, deadline, file_path, pengumpulan(id, mahasiswa_id, file_path, tautan, dikumpulkan_pada, nilai)")
        .eq("kelas_id", id).order("deadline"),
      supabase.from("anggota_kelas").select("mahasiswa_id, profiles(nama, npm)").eq("kelas_id", id),
    ]).then(([k, m, t, a]) => {
      setNama(k.data?.nama ?? "");
      setMateri(m);
      setTugas(t.data ?? []);
      setAnggota((a.data ?? []) as unknown as Anggota[]);
    });
  }, [id]);

  useEffect(() => { muat(); }, [muat]);

  async function beriNilai(kumpulId: string, teks: string) {
    if (teks === "") return;
    const { error } = await supabase.from("pengumpulan").update({ nilai: Number(teks) }).eq("id", kumpulId);
    if (error) alert(error.message);
    muat();
  }

  const t = tugas.find((x) => x.id === dipilih) ?? tugas[0];

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href="/dosen">← Kelas Saya</Link>
      <h1 className="text-2xl font-bold">{nama}</h1>
      <Tab daftar={["Materi", "Tugas", "Nilai", "Mahasiswa"]} aktif={tab} pilih={setTab} />

      {tab === "Materi" && <><Form key="m" jenis="materi" kelasId={id} selesai={muat} /><DaftarMateri materi={materi} /></>}

      {tab === "Mahasiswa" && <Mahasiswa kelasId={id} />}

      {tab === "Tugas" && (
        <>
          <Form key="t" jenis="tugas" kelasId={id} selesai={muat} />
          {tugas.map((x) => (
            <div key={x.id} className={kartu}>
              <p className="font-bold">{x.judul}</p>
              <p className="whitespace-pre-wrap">{x.instruksi}</p>
              <Soal path={x.file_path} judul={x.judul} />
              <p>Deadline: {waktu(x.deadline)}</p>
              <p>{x.pengumpulan.length} dari {anggota.length} mahasiswa mengumpulkan</p>
            </div>
          ))}
        </>
      )}

      {tab === "Nilai" && (!t ? <p>Belum ada tugas</p> : (
        <>
          <select className={kotak} value={t.id} onChange={(e) => setDipilih(e.target.value)}>
            {tugas.map((x) => <option key={x.id} value={x.id}>{x.judul}</option>)}
          </select>
          {anggota.map((a) => {
            const p = t.pengumpulan.find((x) => x.mahasiswa_id === a.mahasiswa_id);
            return (
              <div key={t.id + a.mahasiswa_id} className={kartu}>
                <p className="font-bold">{a.profiles.nama} ({a.profiles.npm})</p>
                {!p ? <p className="text-red-600">Belum mengumpulkan</p> : (
                  <>
                    <p>{waktu(p.dikumpulkan_pada)}{new Date(p.dikumpulkan_pada) > new Date(t.deadline) && " (terlambat)"}</p>
                    {p.file_path && <button className="self-start text-blue-600" onClick={() => buka("tugas", p.file_path!)}>Buka file</button>}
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
      <div id="pratinjau" className="overflow-auto text-black" />
    </main>
  );
}
