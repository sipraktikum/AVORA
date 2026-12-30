"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

export default function Daftar() {
  const [f, setF] = useState({ npm: "", nama: "", password: "", ulang: "" });
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function daftar() {
    const npm = f.npm.trim();
    if (!/^\d+$/.test(npm)) return setPesan("NPM harus berupa angka");
    if (f.nama.trim().length < 2) return setPesan("Isi nama lengkap");
    if (f.password.length < 8) return setPesan("Password minimal 8 karakter");
    if (f.password !== f.ulang) return setPesan("Ulangi password tidak sama");
    setSibuk(true);
    const { data, error } = await createClient().auth.signUp({
      email: `${npm}@student.upnjatim.ac.id`,
      password: f.password,
      options: { data: { nama: f.nama.trim() } },
    });
    setSibuk(false);
    if (error) {
      if (error.message.includes("already registered"))
        return setPesan("NPM ini sudah punya akun. Pakai Lupa password, atau lapor dosen.");
      if (error.message.includes("Database error"))
        return setPesan("Gagal daftar. Pastikan NPM sudah dimasukkan dosen ke kelas.");
      return setPesan(`Gagal: ${error.message}`);
    }
    if (!data.session) return setPesan("Akun belum aktif. Hubungi dosen.");
    window.location.href = "/mahasiswa";
  }

  const kotak = "rounded-lg border p-3";
  return (
    <main className="mx-auto mt-16 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Daftar mahasiswa</h1>
      <input className={kotak} inputMode="numeric" placeholder="NPM" value={f.npm} onChange={(e) => setF({ ...f, npm: e.target.value })} />
      <input className={kotak} placeholder="Nama lengkap" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
      <input className={kotak} type="password" placeholder="Password baru (min. 8)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      <input className={kotak} type="password" placeholder="Ulangi password" value={f.ulang} onChange={(e) => setF({ ...f, ulang: e.target.value })} />
      <button className="rounded-lg bg-blue-600 p-3 text-white" disabled={sibuk} onClick={daftar}>Daftar</button>
      <p role="status">{pesan}</p>
      <Link className="text-blue-600" href="/login">Sudah punya akun? Masuk</Link>
    </main>
  );
}
