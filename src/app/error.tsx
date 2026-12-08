"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-extrabold">Terjadi kesalahan</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">Halaman ini gagal dimuat. Coba lagi, atau kembali ke beranda.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">Coba Lagi</button>
        <Link href="/" className="btn border border-brand-200 text-brand-700 hover:bg-brand-50">Ke Beranda</Link>
      </div>
    </main>
  );
}
