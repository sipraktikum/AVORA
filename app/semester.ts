// Untuk mengurutkan: tahun ajaran dulu, lalu Genap setelah Ganjil
export const urutan = (s: string) => (s.match(/\d{4}.*/)?.[0] ?? "") + (/genap/i.test(s) ? "2" : "1");
export const terbaruDulu = (a: string, b: string) => urutan(b).localeCompare(urutan(a));
