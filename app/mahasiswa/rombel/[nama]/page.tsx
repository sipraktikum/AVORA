"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase, kartu } from "../../../ui";
import { terbaruDulu } from "../../../semester";

type Matkul = { id: string; nama: string; rombel: { nama: string } | null; semester: { nama: string } | null };

export default function Halaman() {
  const nama = decodeURIComponent(useParams<{ nama: string }>().nama);
  const [matkul, setMatkul] = useState<Matkul[]>([]);
  const [pesan, setPesan] = useState("Memuat...");

  useEffect(() => {
    supabase.from("kelas").select("id, nama, rombel(nama), semester(nama)").order("nama").then(({ data, error }) => {
      const semua = (data ?? []) as unknown as Matkul[];
      setMatkul(semua.filter((k) => (k.rombel?.nama ?? "Lainnya").trim().toLowerCase() === nama.toLowerCase()));
      setPesan(error ? error.message : "");
    });
  }, [nama]);

  const semester = [...new Set(matkul.map((k) => k.semester?.nama ?? ""))]
    .sort(terbaruDulu);

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-4">
      <Link className="text-blue-600" href="/mahasiswa">← Kelas Saya</Link>
      <h1 className="text-2xl font-bold">{matkul[0]?.rombel?.nama ?? nama}</h1>
      <p>{pesan}</p>
      {semester.map((s) => (
        <section key={s} className="flex flex-col gap-3">
          <h2 className="text-lg font-black">{s || "Tanpa semester"}</h2>
          {matkul.filter((k) => (k.semester?.nama ?? "") === s).map((k) => (
            <Link key={k.id} href={`/mahasiswa/kelas/${k.id}`} className={`${kartu} font-bold`}>{k.nama}</Link>
          ))}
        </section>
      ))}
    </main>
  );
}
