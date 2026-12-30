"use client";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pesan, setPesan] = useState("");

  async function google() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/masuk-google`,
        queryParams: { hd: "student.upnjatim.ac.id", prompt: "select_account" },
      },
    });
    if (error) setPesan(`Gagal: ${error.message}`);
  }

  async function masukDosen() {
    setPesan("Memproses...");
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) return setPesan("Email atau password salah");
    window.location.href = "/masuk-google";
  }

  const kotak = "border rounded-lg p-3";
  return (
    <main className="mx-auto mt-24 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Masuk SIAKUS</h1>
      <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={google}>Masuk dengan Google kampus</button>
      <details>
        <summary>Masuk sebagai dosen</summary>
        <div className="mt-3 flex flex-col gap-3">
          <input className={kotak} type="email" placeholder="Email dosen" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={kotak} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={masukDosen}>Masuk</button>
        </div>
      </details>
      <p role="status">{pesan}</p>
    </main>
  );
}
