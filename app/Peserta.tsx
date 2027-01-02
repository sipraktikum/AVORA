"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, kartu, kotak, tombol } from "./ui";
import { pecah } from "./npm";

// Centang = ikut mata kuliah ini
export default function Peserta({ kelasId, rombelId }: { kelasId: string; rombelId: string }) {
  const [semua, setSemua] = useState<string[]>([]);
  const [ikut, setIkut] = useState<string[]>([]);
  const [teks, setTeks] = useState("");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    const [r, k] = await Promise.all([
      supabase.from("rombel_npm").select("npm").eq("rombel_id", rombelId).order("npm"),
      supabase.from("npm_diizinkan").select("npm").eq("kelas_id", kelasId),
    ]);
    const error = r.error || k.error;
    if (error) return setPesan(error.message);
    setSemua((r.data ?? []).map((x) => x.npm));
    setIkut((k.data ?? []).map((x) => x.npm));
  }, [kelasId, rombelId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function atur(npm: string[], masuk: boolean) {
    if (!npm.length) return;
    setSibuk(true);
    const { error } = masuk
      ? await supabase.from("npm_diizinkan").upsert(npm.map((x) => ({ kelas_id: kelasId, npm: x })), { ignoreDuplicates: true })
      : await supabase.from("npm_diizinkan").delete().eq("kelas_id", kelasId).in("npm", npm);
    setPesan(error ? error.message : "Peserta disimpan");
    await muat();
    setSibuk(false);
  }

  // Untuk mahasiswa yang belum ada di daftar kelas, misalnya mengulang
  async function tambah() {
    const npm = pecah(teks);
    if (!npm.length) return setPesan("Tidak ada NPM yang valid");
    const { error } = await supabase.from("rombel_npm")
      .upsert(npm.map((x) => ({ rombel_id: rombelId, npm: x })), { ignoreDuplicates: true });
    if (error) return setPesan(error.message);
    setTeks("");
    await atur(npm, true);
  }

  return (
    <>
      <div className={kartu}>
        <p className="font-bold">{ikut.length} dari {semua.length} mahasiswa ikut mata kuliah ini</p>
        <div className="flex gap-4">
          <button className="text-blue-600" disabled={sibuk} onClick={() => atur(semua, true)}>Centang semua</button>
          <button className="text-red-600" disabled={sibuk} onClick={() => atur(ikut, false)}>Kosongkan semua</button>
        </div>
        <textarea className={kotak} rows={3} aria-label="Tambah NPM peserta" placeholder="Tempel NPM yang ikut" value={teks} onChange={(e) => setTeks(e.target.value)} />
        <button className={tombol} disabled={sibuk} onClick={tambah}>Tambahkan sebagai peserta</button>
        <p role="status">{pesan}</p>
      </div>
      {semua.map((x) => (
        <label key={x} className="flex gap-3 rounded-lg border p-3">
          <input type="checkbox" checked={ikut.includes(x)} disabled={sibuk} onChange={(e) => atur([x], e.target.checked)} />
          {x}
        </label>
      ))}
    </>
  );
}
