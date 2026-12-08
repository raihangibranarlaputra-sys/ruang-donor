import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/app/_actions/password";
import { Flash } from "@/components/ui";

export const metadata: Metadata = { title: "Lupa Password" };
export const dynamic = "force-dynamic";

export default async function LupaPasswordPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-extrabold">Lupa password</h1>
      <p className="mb-6 text-sm text-muted">
        BloodConnect tidak memakai email atau SMS untuk pemulihan. Kirim permintaan di bawah ini, lalu Developer akan memverifikasi
        identitasmu dan memberikan password sementara. Setelah masuk, kamu wajib menggantinya.
      </p>
      <Flash ok={ok} error={error} />
      <form action={requestPasswordReset} className="card space-y-4 p-6">
        <div>
          <label htmlFor="phone" className="label">Nomor HP yang terdaftar</label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="081234567890" className="input" />
        </div>
        <div>
          <label htmlFor="fullName" className="label">Nama lengkap</label>
          <input id="fullName" name="fullName" required minLength={2} maxLength={120} autoComplete="name" className="input" />
        </div>
        <div>
          <label htmlFor="info" className="label">Informasi akun untuk verifikasi (opsional)</label>
          <textarea id="info" name="info" rows={3} maxLength={500} className="input" placeholder="Contoh: kecamatan tempat tinggal, perkiraan tanggal mendaftar, cara termudah dihubungi (WhatsApp/telepon)." />
          <p className="mt-1 text-xs text-muted">Jangan menulis password atau data kesehatan di sini.</p>
        </div>
        <button className="btn btn-primary w-full">Kirim Permintaan</button>
        <p className="text-center text-sm text-muted">
          Sudah ingat? <Link href="/masuk" className="font-semibold text-brand-600 hover:underline">Masuk</Link>
        </p>
      </form>
    </div>
  );
}
