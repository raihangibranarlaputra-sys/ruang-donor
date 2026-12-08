"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { homeFor, type RoleName } from "@/lib/roles";

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isLogin = mode === "login";
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Terjadi kesalahan, coba lagi.");
        return;
      }
      router.push(data.user?.mustChangePassword ? "/ganti-password" : (safeNext ?? homeFor((data.user?.role ?? "USER") as RoleName)));
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6" noValidate={false}>
      {error && <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}
      {!isLogin && (
        <div>
          <label htmlFor="name" className="label">Nama lengkap</label>
          <input id="name" name="name" required minLength={2} maxLength={120} autoComplete="name" className="input" />
        </div>
      )}
      {isLogin ? (
        <div>
          <label htmlFor="identifier" className="label">Nomor HP atau email</label>
          <input id="identifier" name="identifier" required autoComplete="username" inputMode="text" placeholder="081234567890" className="input" />
        </div>
      ) : (
        <>
          <div>
            <label htmlFor="phone" className="label">Nomor HP</label>
            <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="081234567890" className="input" />
            <p className="mt-1 text-xs text-muted">Dipakai untuk masuk. Pastikan nomor aktif, karena pemulihan password diverifikasi lewat nomor ini.</p>
          </div>
          <div>
            <label htmlFor="email" className="label">Email (opsional)</label>
            <input id="email" name="email" type="email" autoComplete="email" className="input" />
          </div>
        </>
      )}
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" required minLength={isLogin ? 1 : 8} maxLength={72} autoComplete={isLogin ? "current-password" : "new-password"} className="input" />
        {!isLogin && <p className="mt-1 text-xs text-muted">Minimal 8 karakter.</p>}
        {isLogin && (
          <p className="mt-1 text-right text-xs">
            <Link href="/lupa-password" className="font-semibold text-brand-600 hover:underline">Lupa password?</Link>
          </p>
        )}
      </div>
      <button disabled={loading} className="btn btn-primary w-full">{loading ? "Memproses..." : isLogin ? "Masuk" : "Buat Akun"}</button>
      <p className="text-center text-sm text-muted">
        {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
        <Link href={`${isLogin ? "/daftar" : "/masuk"}${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ""}`} className="font-semibold text-brand-600 hover:underline">
          {isLogin ? "Daftar" : "Masuk"}
        </Link>
      </p>
    </form>
  );
}
