"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

export const supabase = createClient();
export type Materi = { id: string; judul: string; file_path: string | null; tautan: string | null };
export const waktu = (s: string) =>
  new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB";
export const kartu = "flex flex-col gap-2 rounded-lg border p-4";
export const kotak = "rounded-lg border p-3";
export const tombol = "rounded-lg bg-blue-600 p-3 text-white";
const ext = (p: string) => p.split(".").pop()!.toLowerCase();

export async function ambilMateri(kelasId: string) {
  const { data } = await supabase.from("materi")
    .select("id, judul, file_path, tautan, materi_kelas!inner(kelas_id)")
    .eq("materi_kelas.kelas_id", kelasId).order("dibuat_pada", { ascending: false });
  return (data ?? []) as Materi[];
}

export async function buka(bucket: string, path: string, nama?: string) {
  const tab = nama ? null : window.open("", "_blank");
  const { data, error } = await supabase.storage.from(bucket)
    .createSignedUrl(path, 60, nama ? { download: nama } : undefined);
  if (error) { tab?.close(); return alert(error.message); }
  if (tab) tab.location.href = data.signedUrl;
  else window.location.assign(data.signedUrl);
}

async function lihat(path: string) {
  if (ext(path) !== "docx") return buka("materi", path);
  const { data, error } = await supabase.storage.from("materi").download(path);
  if (error) return alert(error.message);
  const wadah = document.getElementById("pratinjau")!;
  wadah.innerHTML = "";
  const { renderAsync } = await import("docx-preview");
  await renderAsync(data, wadah);
  wadah.scrollIntoView();
}

export function Tab({ daftar, aktif, pilih }: { daftar: string[]; aktif: string; pilih: (t: string) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 shadow">
      {daftar.map((t) => (
        <button key={t} onClick={() => pilih(t)}
          className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold ${aktif === t ? "bg-indigo-600 text-white" : "text-gray-500"}`}>
          {t}
        </button>
      ))}
    </div>
  );
}

export function DaftarMateri({ materi, hapus }: { materi: Materi[]; hapus?: (m: Materi) => void }) {
  return (
    <>
      {!materi.length && <p>Belum ada materi</p>}
      {materi.map((m) => (
        <div key={m.id} className={kartu}>
          <p className="font-bold">{m.judul}</p>
          <div className="flex flex-wrap items-center gap-4">
            {m.file_path && ["pdf", "jpg", "jpeg", "png", "docx"].includes(ext(m.file_path)) &&
              <button className="text-blue-600" onClick={() => lihat(m.file_path!)}>Lihat</button>}
            {m.file_path && <button className="text-blue-600"
              onClick={() => buka("materi", m.file_path!, `${m.judul}.${ext(m.file_path!)}`)}>Unduh</button>}
            {m.tautan && <a className="text-blue-600" href={m.tautan} target="_blank">Buka tautan</a>}
            {hapus && <button className="ml-auto font-bold text-red-600" onClick={() => hapus(m)}>Hapus</button>}
          </div>
        </div>
      ))}
    </>
  );
}

export function LinkTugas({ url }: { url: string | null }) {
  if (!url) return null;
  return <a className="self-start text-blue-600" href={url} target="_blank" rel="noreferrer">▶ Buka link video / bahan</a>;
}

export function Soal({ path, judul }: { path: string | null; judul: string }) {
  if (!path) return null;
  return (
    <div className="flex gap-4">
      {ext(path) !== "doc" && <button className="text-blue-600" onClick={() => lihat(path)}>Lihat soal</button>}
      <button className="text-blue-600" onClick={() => buka("materi", path, `${judul}.${ext(path)}`)}>Unduh soal</button>
    </div>
  );
}

export function Tenggat({ batas, sudah, className = "" }: { batas: string; sudah?: boolean; className?: string }) {
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const sisa = Date.parse(batas) - kini;
  const mepet = !sudah && sisa > 0 && sisa <= 60 * 60 * 1000;
  return (
    <p className={mepet ? "kedip" : className}>
      Deadline: {waktu(batas)}{mepet && ` (sisa ${Math.ceil(sisa / 60000)} menit!)`}
    </p>
  );
}
