import { supabase } from "./ui";

export const pecah = (t: string) => [...new Set(t.split(/[\s,;]+/).filter((x) => /^\d+$/.test(x)))];

export async function simpanNpm(kelas_id: string, teks: string) {
  const baris = pecah(teks).map((npm) => ({ kelas_id, npm }));
  if (!baris.length) return "Tidak ada NPM yang valid";
  const { error } = await supabase.from("npm_diizinkan").upsert(baris, { ignoreDuplicates: true });
  return error?.message;
}
