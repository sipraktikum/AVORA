"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, kartu, kotak, tombol } from "./ui";
import { pecah } from "./npm";
import { tanya } from "./dialog";

export default function Mahasiswa({ rombelId }: { rombelId: string }) {
  const [npm, setNpm] = useState<string[]>([]);
  const [teks, setTeks] = useState("");
  const [pesan, setPesan] = useState("");

  const muat = useCallback(() => {
    supabase.from("rombel_npm").select("npm").eq("rombel_id", rombelId).order("npm")
      .then(({ data }) => setNpm((data ?? []).map((x) => x.npm)));
  }, [rombelId]);

  useEffect(() => { muat(); }, [muat]);

  async function tambah() {
    const baris = pecah(teks).map((x) => ({ rombel_id: rombelId, npm: x }));
    if (!baris.length) return setPesan("Tidak ada NPM yang valid");
    const galat = (await supabase.from("rombel_npm").upsert(baris, { ignoreDuplicates: true })).error?.message;
    setPesan(galat ?? "NPM disimpan");
    if (!galat) setTeks("");
    muat();
  }

  async function kodeReset(x: string) {
    const { data, error } = await supabase.rpc("buat_kode_reset", { p_npm: x });
    setPesan(error ? error.message : `Kode reset ${x}: ${data} (berlaku 24 jam, kirim secara pribadi)`);
  }

  async function hapus(x: string) {
    if (!await tanya(`Cabut NPM ${x} dari semua mata kuliah di kelas ini?`)) return;
    const { error } = await supabase.from("rombel_npm").delete().match({ rombel_id: rombelId, npm: x });
    if (error) setPesan(error.message);
    muat();
  }

  return (
    <>
      <div className={kartu}>
        <textarea className={kotak} rows={3} placeholder="Tambah NPM" value={teks} onChange={(e) => setTeks(e.target.value)} />
        <button className={tombol} onClick={tambah}>Tambah NPM</button>
        <p>{pesan}</p>
      </div>
      {npm.map((x) => (
        <div key={x} className="flex justify-between rounded-lg border p-4">
          <span>{x}</span>
          <div className="flex gap-4">
            <button className="text-blue-600" onClick={() => kodeReset(x)}>Kode reset</button>
            <button className="text-red-600" onClick={() => hapus(x)}>Cabut</button>
          </div>
        </div>
      ))}
    </>
  );
}
