import SideNav, { type NavItem } from "@/components/SideNav";
import { requireMedic } from "@/lib/auth";

const ITEMS: NavItem[] = [
  { href: "/medis", label: "Kegiatan Saya", icon: "heart", exact: true },
  { href: "/medis/mandiri", label: "Donor Mandiri", icon: "drop" },
  { href: "/medis/permintaan", label: "Permintaan Darah", icon: "list" },
  { href: "/medis/profil", label: "Foto Profil", icon: "user" },
];

export default async function MedisLayout({ children }: { children: React.ReactNode }) {
  const medic = await requireMedic(); // hanya peran MEDIC
  return (
    <div className="flex min-h-screen flex-col bg-brand-50/40 md:flex-row">
      <SideNav items={ITEMS} user={{ name: medic.name, avatarUrl: medic.avatarUrl }} roleLabel="Petugas Medis" />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
