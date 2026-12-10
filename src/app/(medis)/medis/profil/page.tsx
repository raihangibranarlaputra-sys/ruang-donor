import type { Metadata } from "next";
import { requireMedic } from "@/lib/auth";
import AvatarPage from "@/components/AvatarPage";

export const metadata: Metadata = { title: "Foto Profil" };
export const dynamic = "force-dynamic";

export default async function FotoProfil() {
  const me = await requireMedic(); // peran dicek di server
  return <AvatarPage name={me.name} avatarUrl={me.avatarUrl} roleLabel="Petugas Medis" />;
}
