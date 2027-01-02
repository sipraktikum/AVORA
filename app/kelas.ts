import { supabase } from "./ui";

// Baris tabel "kelas" = satu mata kuliah untuk satu kelas (rombel)
export const label = (k: { nama: string; rombel?: { nama: string } | null }) =>
  k.rombel ? `${k.nama} (${k.rombel.nama})` : k.nama;

export async function ambilKelas() {
  const { data, error } = await supabase.from("kelas").select("id, nama, rombel(nama)").order("nama");
  const baris = (data ?? []) as unknown as { id: string; nama: string; rombel: { nama: string } | null }[];
  return { data: baris.map((k) => ({ id: k.id, nama: label(k) })), error };
}
