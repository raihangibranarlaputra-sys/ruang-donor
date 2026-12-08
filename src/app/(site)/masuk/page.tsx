import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { homeFor } from "@/lib/roles";

export const metadata: Metadata = { title: "Masuk" };

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const me = await getCurrentUser();
  if (me) redirect(me.mustChangePassword ? "/ganti-password" : homeFor(me.role));
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-extrabold">Masuk ke BloodConnect</h1>
      <p className="mb-6 text-sm text-muted">Lanjutkan untuk meminta darah, mendaftar kegiatan, atau mengelola profil pendonor.</p>
      <AuthForm mode="login" next={next} />
    </div>
  );
}
