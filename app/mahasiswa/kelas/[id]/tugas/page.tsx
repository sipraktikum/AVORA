import { redirect } from "next/navigation";

export default async function Halaman({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/mahasiswa/kelas/${(await params).id}`);
}
