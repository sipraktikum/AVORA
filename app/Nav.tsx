"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Award, CalendarDays, ClipboardList, ExternalLink, GraduationCap, Home, KeyRound, LogOut, Menu, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function Nav() {
  const path = usePathname();
  const dosen = path.startsWith("/dosen");
  const [buka, setBuka] = useState(false);
  if (!dosen && !path.startsWith("/mahasiswa")) return null;

  const menu = dosen
    ? [["/dosen", "Beranda", Home], ["/dosen/kelas", "Kelas Saya", GraduationCap], ["/dosen/jadwal", "Jadwal", CalendarDays],
       ["/dosen/perkuliahan", "Kuliah", ClipboardList], ["/dosen/nilai", "Nilai", Award],
       ["/ganti-password", "Sandi", KeyRound]] as const
    : [["/mahasiswa", "Kelas", Home]] as const;

  // Di HP, menu dosen selain ini disembunyikan di tombol "Lainnya"
  const utama = ["/dosen", "/dosen/kelas", "/dosen/perkuliahan", "/dosen/nilai"];
  const lain = dosen ? menu.filter(([href]) => !utama.includes(href)) : [];

  const siamik = dosen
    ? "https://siamik.upnjatim.ac.id/prapa2019/index.html"
    : "https://siamik.upnjatim.ac.id/html/siamik/index.asp";

  async function keluar() {
    await createClient().auth.signOut();
    window.location.assign("/login");
  }

  const item = "flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-bold"
    + " md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-3 md:text-sm";
  return (
    <>
      <header className={`sticky top-0 z-10 bg-indigo-600 px-5 py-4 text-lg font-black text-white shadow md:pl-60`}><span className="flex items-center gap-3"><img src="/logo.png" alt="" width={44} height={36} className="box-content rounded-lg bg-white p-1" /><span>AVORA <span className="block text-xs font-normal opacity-80">Academic Virtual Organization & Resource Administration</span></span></span></header>
      <nav className={`fixed inset-x-3 bottom-3 z-20 mx-auto flex max-w-md rounded-3xl bg-white p-2 shadow-xl md:inset-y-0 md:left-0 md:right-auto md:!bottom-0 md:w-56 md:flex-col md:justify-start md:gap-1 md:rounded-none md:!bg-[#17324d] md:p-3 md:pt-6`}>
        {buka && (
          <div className="absolute inset-x-0 bottom-full mb-2 grid grid-cols-3 gap-1 rounded-3xl border bg-white p-2 shadow-xl md:hidden">
            {lain.map(([href, label, Ikon]) => (
              <Link key={href} href={href} onClick={() => setBuka(false)}
                className={`${item} ${path === href ? "bg-indigo-100 text-indigo-700" : "text-gray-500"}`}>
                <Ikon size={22} />{label}
              </Link>
            ))}
            <a href={siamik} target="_blank" rel="noopener noreferrer" onClick={() => setBuka(false)}
              className={`${item} text-gray-500`}><ExternalLink size={22} />SIAMIK</a>
            <button onClick={keluar} className={`${item} text-red-500`}><LogOut size={22} />Keluar</button>
          </div>
        )}
        {menu.map(([href, label, Ikon]) => {
          const aktif = path === href || (href === (dosen ? "/dosen/kelas" : "/mahasiswa") && (path.includes("/kelas/") || path.includes("/rombel/")));
          return (
            <Link key={href} href={href} onClick={() => setBuka(false)}
              className={`${item} ${lain.some(([h]) => h === href) ? "max-md:!hidden" : ""} ${aktif ? "bg-indigo-100 text-indigo-700" : `text-gray-500 md:text-slate-200`}`}>
              <Ikon size={22} />{label}
            </Link>
          );
        })}
        <a href={siamik} target="_blank" rel="noopener noreferrer"
          className={`${item} text-gray-500 md:text-slate-200 ${dosen ? "max-md:!hidden" : ""}`}><ExternalLink size={22} />SIAMIK</a>
        <button onClick={keluar} className={`${item} text-red-500 ${dosen ? "max-md:!hidden" : ""}`}><LogOut size={22} />Keluar</button>
        {dosen && (
          <button onClick={() => setBuka(!buka)} aria-expanded={buka}
            className={`${item} md:!hidden ${buka || lain.some(([h]) => h === path) ? "bg-indigo-100 text-indigo-700" : "text-gray-500"}`}>
            {buka ? <X size={22} /> : <Menu size={22} />}{buka ? "Tutup" : "Lainnya"}
          </button>
        )}
      </nav>
    </>
  );
}