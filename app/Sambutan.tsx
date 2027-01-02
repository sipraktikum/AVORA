"use client";
import { useEffect, useRef, useState } from "react";

// Pinggiran video memudar ke layar di belakangnya
const pudar = "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)";

export default function Sambutan() {
  const [tampil, setTampil] = useState(false);
  const [masuk, setMasuk] = useState(false);
  const [bisu, setBisu] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  // Hanya setelah login berhasil, dan sekali sehari di perangkat ini
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("baru-login")) return;
      sessionStorage.removeItem("baru-login");
      const hari = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
      if (localStorage.getItem("sambutan") === hari) return;
      localStorage.setItem("sambutan", hari);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTampil(true);
    } catch {} // penyimpanan diblokir: lewati sambutan
  }, []);

  function tutup() {
    setMasuk(false);
    setTimeout(() => setTampil(false), 500);
  }

  useEffect(() => {
    const v = video.current;
    if (!tampil || !v) return;
    // Coba dengan suara; kalau ditolak browser, putar tanpa suara
    v.play().catch(() => {
      v.muted = true;
      setBisu(true);
      v.play().catch(tutup);
    });
    // Sinyal jelek: kalau 2,5 detik belum jalan, langsung masuk
    const lambat = setTimeout(() => { if (v.currentTime === 0) tutup(); }, 2500);
    // Pengaman kalau video macet di tengah
    const batas = setTimeout(tutup, 8000);
    return () => { clearTimeout(lambat); clearTimeout(batas); };
  }, [tampil]);

  if (!tampil) return null;
  return (
    <div className={`fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-white/60 p-4 backdrop-blur-md transition-opacity duration-500 ${masuk ? "opacity-100" : "opacity-0"}`}>
      <video ref={video} src="/sambutan.mp4" playsInline preload="auto" onPlaying={() => setMasuk(true)} onEnded={tutup} onError={tutup}
        className={`max-h-[70dvh] w-auto max-w-full transition-transform duration-700 ${masuk ? "scale-100" : "scale-90"}`}
        style={{ maskImage: pudar, WebkitMaskImage: pudar, maskComposite: "intersect", WebkitMaskComposite: "source-in" }} />
      <div className="flex gap-3">
        {bisu && (
          <button className="rounded-full border bg-white px-5 py-2 text-sm font-bold shadow"
            onClick={() => { if (video.current) video.current.muted = false; setBisu(false); }}>🔊 Nyalakan suara</button>
        )}
        <button className="rounded-full border bg-white px-5 py-2 text-sm font-bold shadow" onClick={tutup}>Lewati</button>
      </div>
    </div>
  );
}
