import SideNav, { type NavItem } from "@/components/SideNav";
import { requireRole } from "@/lib/auth";

const ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", exact: true },
  { href: "/dashboard/tiket", label: "Tiket & Screening", icon: "qr" },
  { href: "/dashboard/mandiri", label: "Donor Mandiri", icon: "calendar" },
  { href: "/dashboard/riwayat", label: "Riwayat Donor", icon: "drop" },
  { href: "/dashboard/pencapaian", label: "Pencapaian", icon: "award" },
  { href: "/dashboard/permintaan", label: "Permintaan Saya", icon: "list" },
  { href: "/dashboard/profil", label: "Profil", icon: "user" },
];

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("USER", "ADMIN"); // petugas/Developer punya panel sendiri
  return (
    <div className="flex min-h-screen flex-col bg-brand-50/40 md:flex-row">
      <SideNav items={ITEMS} user={{ name: user.name, avatarUrl: user.avatarUrl }} roleLabel={user.role === "ADMIN" ? "Administrator" : "Pendonor"} />
      <main className="flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
