// Pengganti confirm() dan alert() bawaan browser, dengan tampilan sesuai website
const tombol = "rounded-lg px-5 py-2.5 text-sm font-bold cursor-pointer";

function buka(pesan: string, bisaBatal: boolean) {
  return new Promise<boolean>((selesai) => {
    const bahaya = bisaBatal && /hapus|cabut|kunci|batalkan/i.test(pesan);
    const d = document.createElement("dialog");
    d.className = "m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border-t-4 border-indigo-600 bg-white p-6 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm";

    const teks = document.createElement("p");
    teks.className = "whitespace-pre-line text-base";
    teks.textContent = pesan;

    const baris = document.createElement("div");
    baris.className = "mt-6 flex justify-end gap-3";

    const tutup = (hasil: boolean) => { d.close(); d.remove(); selesai(hasil); };
    const buat = (label: string, gaya: string, hasil: boolean) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.className = `${tombol} ${gaya}`;
      b.onclick = () => tutup(hasil);
      baris.append(b);
    };

    if (bisaBatal) buat("Batal", "border border-gray-300 bg-white text-gray-600", false);
    buat(bisaBatal ? "Ya, lanjutkan" : "Oke", bahaya ? "bg-red-600 text-white" : "bg-indigo-600 text-white", true);

    d.oncancel = (e) => { e.preventDefault(); tutup(false); }; // tombol Esc
    d.append(teks, baris);
    document.body.append(d);
    d.showModal(); // fokus awal di tombol pertama (Batal), jadi aman dari salah tekan
  });
}

export const tanya = (pesan: string) => buka(pesan, true);
export const beritahu = async (pesan: string) => { await buka(pesan, false); };
