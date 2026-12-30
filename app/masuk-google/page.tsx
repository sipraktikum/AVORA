"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

export default function MasukGoogle() {
  const [pesan, setPesan] = useState("Memproses...");

  useEffect(() => {
    async function cek() {
      const supabase = createClient();
      const galat = new URLSearchParams(window.location.search).get("error_description");
      if (galat) return setPesan(`Gagal masuk: ${galat}`);
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return setPesan("Gagal masuk. Silakan coba lagi.");
      const { data: p, error } = await supabase.from("profiles").select("peran").eq("id", u.user.id).single();
      if (error) return setPesan(`Gagal: ${error.message}`);
      if (p.peran === "dosen") return window.location.replace("/dosen");
      if (!u.user.email?.toLowerCase().endsWith("@student.upnjatim.ac.id")) {
        await supabase.auth.signOut();
        return setPesan("Pakai akun Google kampus (NPM@student.upnjatim.ac.id).");
      }
      window.location.replace("/mahasiswa");
    }
    cek();
  }, []);

  return (
    <main className="mx-auto mt-24 flex max-w-sm flex-col gap-3 p-4">
      <p role="status">{pesan}</p>
      <Link className="text-blue-600" href="/login">Kembali ke halaman masuk</Link>
    </main>
  );
}
