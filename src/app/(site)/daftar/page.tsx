import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { homeFor } from "@/lib/roles";

export const metadata: Metadata = { title: "Daftar" };

export default async function DaftarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const me = await getCurrentUser();
  if (me) redirect(me.mustChangePassword ? "/ganti-password" : homeFor(me.role));
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-extrabold">Buat akun BloodConnect</h1>
      <p className="mb-6 text-sm text-muted">Gratis. Setelah mendaftar kamu bisa melengkapi profil pendonor.</p>
      <AuthForm mode="register" next={next} />
    </div>
  );
}
