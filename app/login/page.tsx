"use client";
import { useState } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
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
    window.location.href = p.peran === "dosen" ? "/dosen" : "/mahasiswa";
  }

  const kotak = "border rounded-lg p-3";
  return (
    <main className="mx-auto mt-24 flex max-w-sm flex-col gap-3 p-4">
      <div className="text-center">
        <GraduationCap size={48} className="mx-auto mb-2 text-indigo-600" aria-hidden />
        <h1 className="text-2xl font-bold">SIAKUS</h1>
        <p className="text-gray-500">Sistem Informasi Akademik</p>
      </div>
      <input className={kotak} placeholder="NPM (dosen: email)"
        value={id} onChange={(e) => setId(e.target.value)} />
      <input className={kotak} type="password" placeholder="Password"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={masuk}>Masuk</button>
      <p>{pesan}</p>
      <Link className="text-blue-600" href="/daftar">Belum punya akun? Daftar</Link>
      <Link className="text-blue-600" href="/lupa">Lupa password</Link>
    </main>
  );
}