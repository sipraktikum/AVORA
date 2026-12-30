"use client";
import { useEffect, useState } from "react";
import { supabase, kartu } from "../ui";
import { rataTugas, nilaiAkhir, Komponen } from "../penilaian";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
type Jadwal = { id: string; hari: number; mulai: string; selesai: string; ruang: string };
type Pertemuan = { id: string; nomor: number; materi_rencana: string; materi_realisasi: string; presensi: { status: string }[] };
type Nilai = Komponen & { nilai_komponen: { nilai: number }[] };
type Data = { jadwal: Jadwal[]; pertemuan: Pertemuan[]; komponen: Nilai[]; dibagikan: boolean; akhir: number | null };

export default function Info({ kelasId, tab }: { kelasId: string; tab: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [pesan, setPesan] = useState("Memuat...");

  useEffect(() => {
    async function muat() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return window.location.assign("/login");
      const [j, p, k, c, t] = await Promise.all([
        supabase.from("jadwal").select("*").eq("kelas_id", kelasId).order("hari").order("mulai"),
        supabase.from("pertemuan").select("id, nomor, materi_rencana, materi_realisasi, presensi(status)").eq("kelas_id", kelasId).order("nomor"),
        supabase.from("komponen").select("*, nilai_komponen(nilai)").eq("kelas_id", kelasId).order("urutan"),
        supabase.from("kelas").select("nilai_dibagikan").eq("id", kelasId).single(),
        supabase.from("tugas").select("deadline, pengumpulan(mahasiswa_id, nilai), perpanjangan(mahasiswa_id, sampai)").eq("kelas_id", kelasId),
      ]);
      const error = j.error || p.error || k.error || c.error || t.error;
      if (error) return setPesan(`Gagal memuat: ${error.message}`);
      const komponen = (k.data ?? []) as Nilai[];
      const dibagikan = !!c.data?.nilai_dibagikan;
      const akhir = dibagikan && komponen.length
        ? nilaiAkhir(komponen, (x) => x.dari_tugas ? rataTugas(t.data ?? [], u.user!.id)
          : komponen.find((y) => y.id === x.id)!.nilai_komponen[0]?.nilai ?? null)
        : null;
      setD({ jadwal: j.data ?? [], pertemuan: p.data ?? [], komponen, dibagikan, akhir });
      setPesan("");
    }
    muat();
  }, [kelasId]);

  if (!d) return <p>{pesan}</p>;

  if (tab === "Jadwal") return (
    <>
      {!d.jadwal.length && <p>Jadwal belum diisi dosen.</p>}
      {d.jadwal.map((j) => (
        <div key={j.id} className={kartu}>
          <p className="font-bold">{HARI[j.hari - 1]}, {j.mulai.slice(0, 5)} sampai {j.selesai.slice(0, 5)}</p>
          <p>{j.ruang}</p>
        </div>
      ))}
    </>
  );

  if (tab === "Kehadiran") {
    const rekam = d.pertemuan.flatMap((p) => p.presensi);
    return (
      <>
        <p className="font-bold">Hadir {rekam.filter((r) => r.status === "Hadir").length} dari {rekam.length} pertemuan yang sudah diisi</p>
        {!d.pertemuan.length && <p>Pertemuan belum dibuat dosen.</p>}
        {d.pertemuan.map((p) => (
          <div key={p.id} className={kartu}>
            <p className="font-bold">Pertemuan {p.nomor}: {p.presensi[0]?.status ?? "Belum diisi"}</p>
            <p className="whitespace-pre-wrap">{p.materi_realisasi || p.materi_rencana}</p>
          </div>
        ))}
      </>
    );
  }

  return (
    <div className={kartu}>
      <p className="font-bold">Nilai akhir: {!d.dibagikan ? "Belum dibagikan dosen" : d.akhir ?? "Belum lengkap"}</p>
      {d.komponen.map((k) => (
        <p key={k.id}>{k.nama} ({k.bobot}%){d.dibagikan && !k.dari_tugas && `: ${k.nilai_komponen[0]?.nilai ?? "belum dinilai"}`}</p>
      ))}
    </div>
  );
}
