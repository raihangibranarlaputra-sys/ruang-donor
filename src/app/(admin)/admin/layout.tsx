import SideNav, { type NavItem } from "@/components/SideNav";
import { requireAdmin } from "@/lib/auth";

const ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "home", exact: true },
  { href: "/admin/pengguna", label: "Kelola Pengguna & Donor", icon: "users" },
  { href: "/admin/petugas", label: "Kelola Petugas", icon: "scan" },
  { href: "/admin/permintaan", label: "Kelola Permintaan", icon: "list" },
  { href: "/admin/kegiatan", label: "Kelola Kegiatan", icon: "calendar" },
  { href: "/admin/stok", label: "Stok Darah", icon: "drop" },
  { href: "/admin/statistik", label: "Pertumbuhan Pendonor", icon: "chart" },
  { href: "/admin/laporan", label: "Laporan Donor", icon: "list" },
  { href: "/admin/tips", label: "Tips Kesehatan", icon: "heart" },
  { href: "/admin/profil", label: "Foto Profil", icon: "user" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin(); // cek peran di server untuk SEMUA halaman /admin
  return (
    <div className="flex min-h-screen flex-col bg-brand-50/40 md:flex-row">
      <SideNav items={ITEMS} user={{ name: admin.name, avatarUrl: admin.avatarUrl }} roleLabel="Administrator" />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
