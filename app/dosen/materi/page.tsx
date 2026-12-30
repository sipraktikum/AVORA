import Form from "../../Form";

export default function Halaman() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Kirim materi ke banyak kelas</h1>
      <Form jenis="materi" />
    </main>
  );
}
