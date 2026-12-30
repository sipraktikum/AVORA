"use client";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pesan, setPesan] = useState("");

  async function masuk() {
    setPesan("Memproses...");
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setPesan(error.message);
    const { data: p, error: e } = await supabase
      .from("profiles").select("nama, peran").eq("id", data.user.id).single();
    setPesan(e ? e.message : `Berhasil: ${p.nama} (${p.peran})`);
  }

  const kotak = "border rounded-lg p-3";
  return (
    <main className="mx-auto mt-24 flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Masuk SIAKUS</h1>
      <input className={kotak} type="email" placeholder="Email"
        value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={kotak} type="password" placeholder="Password"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="rounded-lg bg-blue-600 p-3 text-white" onClick={masuk}>Masuk</button>
      <p>{pesan}</p>
    </main>
  );
}