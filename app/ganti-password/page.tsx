"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import InputSandi from "../InputSandi";
import { createClient } from "@/utils/supabase/client";

export default function GantiPassword() {
  const [siap, setSiap] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [ulang, setUlang] = useState("");
  const [pesan, setPesan] = useState("");

  // Sesi ada kalau sudah login, atau datang dari link reset di email
  useEffect(() => {
    createClient().auth.getSession().then(({ data }) => setSiap(!!data.session));
  }, []);

  async function simpan() {
    if (password.length < 8) return setPesan("Password minimal 8 karakter");
    if (password !== ulang) return setPesan("Ulangi password tidak sama");
    setPesan("Memproses...");
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setPesan(`Gagal: ${error.message}`);
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  const kotak = "rounded-lg border p-3";
  return (
    <main className="mx-auto mt-16 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Ganti password</h1>
      {siap === null && <p>Memuat...</p>}
      {siap === false && <p>Link tidak valid atau kedaluwarsa. Minta link baru di halaman Lupa password.</p>}
      {siap && (
        <>
          <InputSandi placeholder="Password baru (min. 8)" value={password} ubah={setPassword} />
          <InputSandi placeholder="Ulangi password" value={ulang} ubah={setUlang} />
          <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={simpan}>Simpan password</button>
        </>
      )}
      <p role="status">{pesan}</p>
      <Link className="text-blue-600" href="/login">Ke halaman masuk</Link>
    </main>
  );
}
