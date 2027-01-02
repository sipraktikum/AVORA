"use client";
import { useState } from "react";
import Link from "next/link";
import InputSandi from "../InputSandi";
import { createClient } from "@/utils/supabase/client";

export default function Login() {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [pesan, setPesan] = useState("");

  async function masuk() {
    setPesan("Memproses...");
    const supabase = createClient();
    const email = id.includes("@") ? id.trim() : `${id.trim()}@student.upnjatim.ac.id`;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setPesan("NPM/email atau password salah");
    const { data: p, error: e } = await supabase
      .from("profiles").select("peran").eq("id", data.user.id).single();
    if (e) return setPesan(e.message);
    if (p.peran !== "dosen") try { sessionStorage.setItem("baru-login", "1"); } catch {}
    window.location.href = p.peran === "dosen" ? "/dosen" : "/mahasiswa";
  }

  const kotak = "border rounded-lg p-3";
  return (
    <main className="mx-auto mt-24 flex max-w-sm flex-col gap-3 p-4">
      <div className="text-center">
        <img src="/logo.png" alt="Logo AVORA" width={96} height={76} className="mx-auto mb-3" />
        <h1 className="text-2xl font-bold">AVORA</h1>
        <p className="text-gray-500">Academic Virtual Organization & Resource Administration</p>
      </div>
      <input className={kotak} placeholder="NPM (dosen: email)"
        value={id} onChange={(e) => setId(e.target.value)} />
      <InputSandi placeholder="Password" value={password} ubah={setPassword} />
      <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={masuk}>Masuk</button>
      <p>{pesan}</p>
      <Link className="text-blue-600" href="/daftar">Belum punya akun? Daftar</Link>
      <Link className="text-blue-600" href="/lupa">Lupa password</Link>
    </main>
  );
}