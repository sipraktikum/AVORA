"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function LayoutDosen({ children }: { children: React.ReactNode }) {
  const [boleh, setBoleh] = useState(false);
  const [pesan, setPesan] = useState("Memeriksa akses...");

  useEffect(() => {
    async function cek() {
      const supabase = createClient();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return window.location.replace("/login");
      const { data: p, error } = await supabase
        .from("profiles").select("peran").eq("id", u.user.id).single();
      if (error) return setPesan("Gagal memeriksa akses. Muat ulang halaman.");
      if (p.peran !== "dosen") return window.location.replace("/mahasiswa");
      setBoleh(true);
    }
    cek();
  }, []);

  return <div className="md:pl-56">{boleh ? children : <p className="p-4">{pesan}</p>}</div>;
}
