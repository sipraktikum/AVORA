"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, kartu, kotak, tombol } from "../../ui";
import { ambilNilai, rataTugas, nilaiAkhir, unduhCsv, Komponen } from "../../penilaian";
import { tanya } from "../../dialog";
import { ambilKelas } from "../../kelas";

type Baris = { id: string; nama: string; bobot: string; dari_tugas: boolean };
const CONTOH: Record<string, [string, number, boolean][]> = {
  "Tugas 30, UTS 30, UAS 40": [["Tugas", 30, true], ["UTS", 30, false], ["UAS", 40, false]],
  "Tugas 20, Kuis 10, UTS 30, UAS 40": [["Tugas", 20, true], ["Kuis", 10, false], ["UTS", 30, false], ["UAS", 40, false]],
  "Tugas 20, Praktikum 20, UTS 25, UAS 35": [["Tugas", 20, true], ["Praktikum", 20, false], ["UTS", 25, false], ["UAS", 35, false]],
};

export default function Nilai() {
  const [kelas, setKelas] = useState<{ id: string; nama: string }[]>([]);
  const [kelasId, setKelasId] = useState("");
  const [data, setData] = useState<Awaited<ReturnType<typeof ambilNilai>> | null>(null);
  const [baris, setBaris] = useState<Baris[]>([]);
  const [isi, setIsi] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState("");
  const [bagi, setBagi] = useState(false);

  useEffect(() => {
    ambilKelas().then(({ data, error }) => {
      if (error) setPesan(`Gagal memuat: ${error.message}`);
      setKelas(data);
    });
  }, []);

  async function muat(id: string) {
    setData(null);
    if (!id) return;
    const c = await supabase.from("kelas").select("nilai_dibagikan").eq("id", id).single();
    setBagi(!!c.data?.nilai_dibagikan);
    try {
      const d = await ambilNilai(id);
      setData(d);
      setBaris(d.komponen.map((k) => ({ id: k.id, nama: k.nama, bobot: String(k.bobot), dari_tugas: k.dari_tugas })));
      setIsi(Object.fromEntries(d.komponen.flatMap((k) => k.nilai_komponen.map((n) => [`${k.id}:${n.npm}`, String(n.nilai)]))));
    } catch (e) { setPesan(`Gagal memuat: ${(e as Error).message}`); }
  }

  const total = baris.reduce((a, b) => a + (Number(b.bobot) || 0), 0);
  const ubah = (i: number, x: Partial<Baris>) => setBaris(baris.map((b, j) => (j === i ? { ...b, ...x } : b)));
  const nilai = (k: Komponen, mhs: string, npm: string) => {
    if (k.dari_tugas) return rataTugas(data!.tugas, mhs);
    const v = isi[`${k.id}:${npm}`];
    return v ? Number(v) : null;
  };

  async function simpanBobot() {
    if (baris.some((b) => !b.nama.trim() || !(Number(b.bobot) > 0))) return setPesan("Setiap komponen perlu nama dan bobot di atas 0");
    if (Math.abs(total - 100) > 0.001) return setPesan(`Total bobot harus 100, sekarang ${total}`);
    const hapus = data!.komponen.filter((k) => !baris.some((b) => b.id === k.id));
    if (hapus.length && !await tanya(`Menghapus ${hapus.map((k) => k.nama).join(", ")} juga menghapus nilainya. Lanjutkan?`)) return;
    let { error } = await supabase.from("komponen").upsert(baris.map((b, i) => (
      { id: b.id, kelas_id: kelasId, nama: b.nama.trim(), bobot: Number(b.bobot), urutan: i, dari_tugas: b.dari_tugas })));
    if (!error && hapus.length) error = (await supabase.from("komponen").delete().in("id", hapus.map((k) => k.id))).error;
    setPesan(error ? `Gagal: ${error.message}` : "Bobot disimpan");
    muat(kelasId);
  }

  async function simpanNilai(komponen_id: string, npm: string) {
    const v = isi[`${komponen_id}:${npm}`] ?? "";
    if (v !== "" && !(Number(v) >= 0 && Number(v) <= 100)) return setPesan("Nilai harus 0 sampai 100");
    const { error } = v === ""
      ? await supabase.from("nilai_komponen").delete().match({ komponen_id, npm })
      : await supabase.from("nilai_komponen").upsert({ komponen_id, npm, nilai: Number(v) });
    setPesan(error ? `Gagal: ${error.message}` : "Nilai disimpan");
  }

  async function bagikan(x: boolean) {
    const { error } = await supabase.from("kelas").update({ nilai_dibagikan: x }).eq("id", kelasId);
    if (!error) setBagi(x);
    setPesan(error ? `Gagal: ${error.message}` : x ? "Nilai dibagikan" : "Nilai disembunyikan");
  }

  function ekspor() {
    unduhCsv(`nilai-${kelas.find((k) => k.id === kelasId)?.nama}`, [
      ["NPM", "Nama", ...data!.komponen.map((k) => `${k.nama} (${k.bobot}%)`), "Nilai akhir"],
      ...data!.anggota.map((a) => {
        const f = (k: Komponen) => nilai(k, a.mahasiswa_id, a.profiles.npm);
        return [a.profiles.npm, a.profiles.nama, ...data!.komponen.map((k) => f(k) ?? ""), nilaiAkhir(data!.komponen, f) ?? "Belum lengkap"];
      }),
    ]);
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-4">
      <h1 className="text-2xl">Penilaian</h1>
      <Link className="text-blue-600" href="/dosen/laporan">Buka laporan akademik</Link>
      <p role="status">{pesan}</p>
      <select aria-label="Mata kuliah" value={kelasId} onChange={(e) => { setKelasId(e.target.value); setPesan(""); muat(e.target.value); }}>
        <option value="">Pilih mata kuliah</option>
        {kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
      </select>
      {data && (
        <>
          <label className="flex gap-2"><input type="checkbox" checked={bagi} onChange={(e) => bagikan(e.target.checked)} />Bagikan nilai ke mahasiswa</label>
          <div className={kartu}>
            <p className="font-bold">Bobot penilaian (total {total}%)</p>
            <select aria-label="Contoh bobot" value="" onChange={(e) => {
              setBaris(CONTOH[e.target.value].map(([nama, bobot, dari_tugas]) => ({
                id: data.komponen.find((k) => k.nama === nama)?.id ?? crypto.randomUUID(), nama, bobot: String(bobot), dari_tugas })));
            }}>
              <option value="" disabled>Pakai contoh bobot</option>
              {Object.keys(CONTOH).map((c) => <option key={c}>{c}</option>)}
            </select>
            {baris.map((b, i) => (
              <div key={b.id} className="flex flex-col gap-2 border-t pt-2">
                <input className={kotak} aria-label="Nama komponen" placeholder="Nama komponen" value={b.nama} onChange={(e) => ubah(i, { nama: e.target.value })} />
                <input className={kotak} aria-label="Bobot persen" type="number" placeholder="Bobot (%)" value={b.bobot} onChange={(e) => ubah(i, { bobot: e.target.value })} />
                <label className="flex gap-2"><input type="checkbox" checked={b.dari_tugas} onChange={(e) => ubah(i, { dari_tugas: e.target.checked })} />Ambil dari rata-rata tugas di web</label>
                <button className="self-start text-red-600" onClick={() => setBaris(baris.filter((x) => x.id !== b.id))}>Hapus komponen</button>
              </div>
            ))}
            <button className="self-start text-blue-600" onClick={() => setBaris([...baris, { id: crypto.randomUUID(), nama: "", bobot: "", dari_tugas: false }])}>Tambah komponen</button>
            <button className={tombol} onClick={simpanBobot}>Simpan bobot</button>
          </div>
          {data.komponen.length > 0 && data.anggota.map((a) => {
            const akhir = nilaiAkhir(data.komponen, (k) => nilai(k, a.mahasiswa_id, a.profiles.npm));
            return (
              <div key={a.mahasiswa_id} className={kartu}>
                <p className="font-bold">{a.profiles.nama} ({a.profiles.npm})</p>
                {data.komponen.map((k) => {
                  const kunci = `${k.id}:${a.profiles.npm}`;
                  return (
                    <label key={k.id} className="flex flex-col gap-1">{k.nama} ({k.bobot}%)
                      {k.dari_tugas
                        ? <span>{rataTugas(data.tugas, a.mahasiswa_id)?.toFixed(2) ?? "Belum lengkap"}</span>
                        : <input type="number" min={0} max={100} value={isi[kunci] ?? ""}
                            onChange={(e) => setIsi({ ...isi, [kunci]: e.target.value })} onBlur={() => simpanNilai(k.id, a.profiles.npm)} />}
                    </label>
                  );
                })}
                <p className="text-lg font-black">Nilai akhir: {akhir ?? "Belum lengkap"}</p>
              </div>
            );
          })}
          {data.komponen.length > 0 && <button className={tombol} onClick={ekspor}>Unduh nilai (CSV)</button>}
        </>
      )}
    </main>
  );
}
