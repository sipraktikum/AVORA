// File materi yang sudah pernah dibuka disimpan di browser (Cache Storage),
// jadi Supabase tidak perlu mengirimnya lagi. Nama file di server selalu unik,
// sehingga file yang diganti dosen otomatis dianggap file baru.
import { createClient } from "@/utils/supabase/client";

const LEMARI = "avora-materi";

export async function ambilFile(path: string): Promise<Blob> {
  const kunci = `/simpanan-materi/${encodeURIComponent(path)}`;
  let lemari: Cache | null = null;
  try {
    lemari = await caches.open(LEMARI);
    const ada = await lemari.match(kunci);
    if (ada) return await ada.blob();
  } catch {} // browser tidak mendukung atau mode penyamaran: unduh seperti biasa

  const { data, error } = await createClient().storage.from("materi").download(path);
  if (error || !data) throw new Error(error?.message ?? "File tidak ditemukan");
  try {
    await lemari?.put(kunci, new Response(data));
    await navigator.storage?.persist?.(); // minta browser agar tidak menghapusnya sendiri
  } catch {} // memori penuh: file tetap bisa dibuka
  return data;
}

export function unduhBlob(blob: Blob, nama: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

// Penampil PDF dan gambar di dalam website
export async function tampilkan(blob: Blob, ext: string) {
  const d = document.createElement("dialog");
  d.className = "m-0 h-[100dvh] max-h-none w-screen max-w-none flex-col bg-gray-200 p-0 open:flex";
  const atas = document.createElement("div");
  atas.className = "flex justify-end bg-indigo-700 p-3";
  const tutup = document.createElement("button");
  tutup.type = "button";
  tutup.textContent = "✕ Tutup";
  tutup.className = "cursor-pointer rounded-lg bg-white px-5 py-2 text-sm font-bold text-indigo-700";
  const isi = document.createElement("div");
  isi.className = "min-h-0 flex-1 overflow-auto p-2";
  atas.append(tutup);
  d.append(atas, isi);
  document.body.append(d);

  let bersihkan = () => {};
  tutup.onclick = () => d.close();
  d.onclose = () => { bersihkan(); d.remove(); };
  d.showModal();

  const lebarHalaman = "mx-auto mb-2 block w-full max-w-3xl bg-white shadow";
  if (ext !== "pdf") {
    const img = document.createElement("img");
    img.src = URL.createObjectURL(blob);
    img.className = lebarHalaman;
    bersihkan = () => URL.revokeObjectURL(img.src);
    isi.append(img);
    return;
  }

  isi.textContent = "Membuka file...";
  try {
    // Dimuat hanya saat dipakai. Versi legacy supaya jalan di HP lama
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
    const tugas = pdfjs.getDocument({ data: await blob.arrayBuffer() });
    const pdf = await tugas.promise;
    const awal = (await pdf.getPage(1)).getViewport({ scale: 1 });
    isi.textContent = "";

    // Halaman digambar saat mendekati layar, supaya HP tidak berat
    const pengamat = new IntersectionObserver((daftar) => daftar.forEach(async (x) => {
      if (!x.isIntersecting) return;
      const kanvas = x.target as HTMLCanvasElement;
      pengamat.unobserve(kanvas);
      const halaman = await pdf.getPage(Number(kanvas.dataset.nomor));
      const dasar = halaman.getViewport({ scale: 1 });
      const vp = halaman.getViewport({ scale: (kanvas.clientWidth * Math.min(devicePixelRatio, 2)) / dasar.width });
      kanvas.width = vp.width;
      kanvas.height = vp.height;
      kanvas.style.aspectRatio = `${vp.width} / ${vp.height}`;
      await halaman.render({ canvas: kanvas, viewport: vp }).promise;
    }), { root: isi, rootMargin: "600px" });

    for (let n = 1; n <= pdf.numPages; n++) {
      const kanvas = document.createElement("canvas");
      kanvas.dataset.nomor = String(n);
      kanvas.className = lebarHalaman;
      kanvas.style.aspectRatio = `${awal.width} / ${awal.height}`;
      isi.append(kanvas);
      pengamat.observe(kanvas);
    }
    bersihkan = () => { pengamat.disconnect(); tugas.destroy(); };
    if (!d.isConnected) bersihkan(); // sudah ditutup selagi memuat
  } catch {
    isi.textContent = "File tidak bisa ditampilkan. Tutup, lalu pakai tombol Unduh.";
  }
}
