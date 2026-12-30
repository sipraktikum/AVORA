"use client";
import { useSyncExternalStore } from "react";

// Menghitung permintaan ke Supabase yang sedang berjalan
let baca = 0;
let tulis = 0;
const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((f) => f());
const langganan = (f: () => void) => {
  pendengar.add(f);
  return () => { pendengar.delete(f); };
};

if (typeof window !== "undefined") {
  const asli = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL!) || url.includes("grant_type=refresh_token"))
      return asli(input, init);
    const metode = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const ambil = metode === "GET" || metode === "HEAD";
    if (ambil) baca++; else tulis++;
    kabari();
    try {
      return await asli(input, init);
    } finally {
      if (ambil) baca--; else tulis--;
      kabari();
    }
  };
}

export default function Memuat() {
  const status = useSyncExternalStore(langganan, () => (tulis ? "tulis" : baca ? "baca" : ""), () => "");
  if (!status) return null;
  return (
    // Saat mengirim data, layar ditahan supaya tombol tidak terpencet dua kali
    <div role="status" className={`fixed inset-0 z-50 flex items-start justify-center pt-24 ${status === "tulis" ? "cursor-wait bg-black/20" : "pointer-events-none"}`}>
      <div className="flex items-center gap-3 rounded-full border bg-white px-5 py-3 text-sm font-bold shadow-xl">
        <span className="h-5 w-5 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" aria-hidden />
        {status === "tulis" ? "Memproses..." : "Memuat..."}
      </div>
    </div>
  );
}
