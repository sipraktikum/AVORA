"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

export default function Lupa() {
  const [f, setF] = useState({ npm: "", kode: "", password: "" });
  const [pesan, setPesan] = useState("");
  const [dosen, setDosen] = useState(false);
  const [email, setEmail] = useState("");

  async function simpan() {
    if (f.password.length < 8) return setPesan("Password minimal 8 karakter");
    setPesan("Memproses...");
    const { data, error } = await createClient().rpc("reset_password", {
      p_npm: f.npm.trim(), p_kode: f.kode, p_password: f.password,
    });
    if (error) return setPesan(`Gagal: ${error.message}`);
    setPesan(data ? "Password diganti. Silakan masuk." : "Kode salah atau kedaluwarsa. Minta kode baru ke dosen.");
  }

  async function kirimLink() {
    if (!email.includes("@")) return setPesan("Isi email yang benar");
    setPesan("Mengirim...");
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/ganti-password`,
    });
    if (error) return setPesan(`Gagal: ${error.message}`);
    setPesan("Kalau email terdaftar, link reset sudah dikirim. Buka di browser ini, cek juga folder spam.");
  }

  const tab = (aktif: boolean) =>
    `flex-1 rounded-lg p-2 ${aktif ? "bg-blue-600 text-white" : "border"}`;
  const kotak = "rounded-lg border p-3";
  return (
    <main className="mx-auto mt-16 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Lupa password</h1>
      <div className="flex gap-2">
        <button className={tab(!dosen)} onClick={() => { setDosen(false); setPesan(""); }}>Mahasiswa</button>
        <button className={tab(dosen)} onClick={() => { setDosen(true); setPesan(""); }}>Dosen</button>
      </div>
      {dosen ? (
        <>
          <p>Link reset akan dikirim ke email kamu.</p>
          <input className={kotak} type="email" placeholder="Email dosen" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={kirimLink}>Kirim link reset</button>
        </>
      ) : (
        <>
          <p>Minta kode reset ke dosen kamu.</p>
          <input className={kotak} inputMode="numeric" placeholder="NPM" value={f.npm} onChange={(e) => setF({ ...f, npm: e.target.value })} />
          <input className={kotak} placeholder="Kode dari dosen" value={f.kode} onChange={(e) => setF({ ...f, kode: e.target.value })} />
          <input className={kotak} type="password" placeholder="Password baru (min. 8)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={simpan}>Ganti password</button>
        </>
      )}
      <p role="status">{pesan}</p>
      <Link className="text-blue-600" href="/login">Kembali ke halaman masuk</Link>
    </main>
  );
}
