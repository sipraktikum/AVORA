"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const supabase = createClient();

export default function Daftar() {
  const [npm, setNpm] = useState("");
  const [f, setF] = useState({ kode: "", nama: "", password: "" });
  const [tahap, setTahap] = useState<"email" | "kode" | "simpan">("email");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const email = `${npm.trim()}@student.upnjatim.ac.id`;

  async function kirimKode() {
    if (!/^\d+$/.test(npm.trim())) return setPesan("NPM harus berupa angka");
    setSibuk(true);
    const { error } = await supabase.auth.signInWithOtp({ email });
    setSibuk(false);
    if (error) return setPesan(`Gagal mengirim kode: ${error.message}`);
    setTahap("kode");
    setPesan(`Kode dikirim ke ${email}. Cek juga folder spam.`);
  }

  async function aktifkan() {
    if (f.nama.trim().length < 2 || f.password.length < 8) return setPesan("Isi nama, dan password minimal 8 karakter");
    setSibuk(true);
    if (tahap === "kode") {
      const { error } = await supabase.auth.verifyOtp({ email, token: f.kode.trim(), type: "email" });
      if (error) { setSibuk(false); return setPesan("Kode salah atau kedaluwarsa"); }
      setTahap("simpan");
    }
    const error = (await supabase.auth.updateUser({ password: f.password })).error
      ?? (await supabase.rpc("set_nama", { nama_baru: f.nama })).error;
    setSibuk(false);
    if (error) return setPesan(`Gagal: ${error.message}`);
    window.location.href = "/mahasiswa";
  }

  const kotak = "rounded-lg border p-3";
  const tombol = "rounded-lg bg-blue-600 p-3 text-white";
  return (
    <main className="mx-auto mt-16 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Aktivasi akun mahasiswa</h1>
      <input className={kotak} inputMode="numeric" placeholder="NPM" value={npm} disabled={tahap !== "email"} onChange={(e) => setNpm(e.target.value)} />
      {tahap === "email" ? (
        <button className={tombol} disabled={sibuk} onClick={kirimKode}>Kirim kode ke email kampus</button>
      ) : (
        <>
          {tahap === "kode" && <input className={kotak} inputMode="numeric" placeholder="Kode dari email" value={f.kode} onChange={(e) => setF({ ...f, kode: e.target.value })} />}
          <input className={kotak} placeholder="Nama lengkap" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
          <input className={kotak} type="password" placeholder="Password baru" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <button className={tombol} disabled={sibuk} onClick={aktifkan}>Aktifkan akun</button>
          {tahap === "kode" && <button onClick={() => setTahap("email")}>Ganti NPM atau kirim ulang</button>}
        </>
      )}
      <p role="status">{pesan}</p>
      <Link className="text-blue-600" href="/login">Sudah punya akun? Masuk</Link>
    </main>
  );
}
