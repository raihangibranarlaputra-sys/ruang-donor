import type { Metadata } from "next";
import Link from "next/link";
import { BloodDrop } from "@/components/ui";

export const metadata: Metadata = { title: "Halaman Tidak Ditemukan" };

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <BloodDrop className="h-24 w-20" />
      <p className="mt-6 text-sm font-bold text-brand-600">404</p>
      <h1 className="mt-1 text-2xl font-extrabold">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">Alamat yang kamu buka tidak ada atau sudah dipindahkan.</p>
      <Link href="/" className="btn btn-primary mt-6">Kembali ke Beranda</Link>
    </main>
  );
}
