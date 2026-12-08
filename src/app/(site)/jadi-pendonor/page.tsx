import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Pintasan "Jadi Pendonor": belum login → daftar akun dulu, sudah login → lengkapi profil pendonor.
export default async function JadiPendonor() {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard/profil" : "/daftar?next=/dashboard/profil");
}
