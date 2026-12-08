import type { Metadata } from "next";
import { changePassword } from "@/app/_actions/password";
import { Flash } from "@/components/ui";
import { requireSignedIn } from "@/lib/auth";

export const metadata: Metadata = { title: "Ganti Password" };
export const dynamic = "force-dynamic";

export default async function GantiPasswordPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireSignedIn();
  const { ok, error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-extrabold">Ganti password</h1>
      <p className="mb-6 text-sm text-muted">
        {me.mustChangePassword
          ? "Kamu masuk dengan password sementara. Buat password baru dulu sebelum memakai BloodConnect."
          : "Masukkan password saat ini, lalu password baru."}
      </p>
      <Flash ok={ok} error={error} />
      <form action={changePassword} className="card space-y-4 p-6">
        <div>
          <label htmlFor="current" className="label">{me.mustChangePassword ? "Password sementara" : "Password saat ini"}</label>
          <input id="current" name="current" type="password" required autoComplete="current-password" className="input" />
        </div>
        <div>
          <label htmlFor="next" className="label">Password baru</label>
          <input id="next" name="next" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="input" />
          <p className="mt-1 text-xs text-muted">Minimal 8 karakter.</p>
        </div>
        <div>
          <label htmlFor="confirm" className="label">Ulangi password baru</label>
          <input id="confirm" name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="input" />
        </div>
        <button className="btn btn-primary w-full">Simpan Password</button>
      </form>
    </div>
  );
}
