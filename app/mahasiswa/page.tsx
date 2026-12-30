"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

type Kelas = { id: string; nama: string };
type Tugas = { id: string; judul: string; deadline: string; kelas_id: string; pengumpulan: { id: string }[] };
const supabase = createClient();

export default function Mahasiswa() {
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [belum, setBelum] = useState<Tugas[]>([]);
  const [nama, setNama] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [pesan, setPesan] = useState("Memuat...");

  useEffect(() => {
    async function muat() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return window.location.assign("/login");
      const { error: e } = await supabase.rpc("gabung_otomatis");
      if (e) return setPesan(e.message);
      const [p, k, t] = await Promise.all([
        supabase.from("profiles").select("nama").eq("id", u.user.id).single(),
        supabase.from("kelas").select("id, nama").order("nama"),
        supabase.from("tugas").select("id, judul, deadline, kelas_id, pengumpulan(id)").order("deadline"),
      ]);
      const error = p.error || k.error || t.error;
      if (error) return setPesan(error.message);
      setNama(p.data!.nama);
      setKelas(k.data ?? []);
      setBelum((t.data ?? []).filter((x) => !x.pengumpulan.length));
      setTanggal(new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }));
      setPesan(k.data?.length ? "" : "NPM Anda belum terdaftar di kelas mana pun.");
    }
    muat();
  }, []);

  const angka = "rounded-3xl bg-white p-4 shadow-sm";
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-500 p-6 text-white shadow-lg">
        <p className="text-sm opacity-80">{tanggal}</p>
        <h1 className="text-2xl font-bold">Halo, {nama} 👋</h1>
        <p className="opacity-90">
          {belum.length ? `Ada ${belum.length} tugas yang menunggu.` : "Tidak ada tugas yang tertunda."}
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className={angka}><p className="text-3xl font-black text-indigo-600">{kelas.length}</p>Kelas</div>
        <div className={angka}><p className="text-3xl font-black text-orange-500">{belum.length}</p>Belum dikumpulkan</div>
      </div>
      <p>{pesan}</p>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-black">Kelas Saya</h2>
          {kelas.map((k) => (
            <Link key={k.id} href={`/mahasiswa/kelas/${k.id}`}
              className="flex items-center gap-4 rounded-lg border p-4 font-bold">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-lg text-indigo-700">
                {k.nama.replace(/^kelas\s+/i, "").charAt(0)}
              </span>
              <span className="flex-1">{k.nama}</span>
              <span className="text-blue-600">→</span>
            </Link>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-black">Tugas Menunggu</h2>
          {!belum.length && <div className="rounded-lg border p-6 text-center">🎉 Semua tugas sudah beres</div>}
          {belum.map((t) => (
            <Link key={t.id} href={`/mahasiswa/kelas/${t.kelas_id}`} className="rounded-lg border p-4">
              <p className="font-bold">{t.judul}</p>
              <p className="text-sm text-gray-500">{kelas.find((k) => k.id === t.kelas_id)?.nama}</p>
              <p className="text-sm font-bold text-orange-600">
                Deadline {new Date(t.deadline).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })} WIB
              </p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}