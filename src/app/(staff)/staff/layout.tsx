import SideNav, { type NavItem } from "@/components/SideNav";
import { requireStaff } from "@/lib/auth";

const ITEMS: NavItem[] = [
  { href: "/staff", label: "Kegiatan Saya", icon: "scan", exact: true },
  { href: "/staff/mandiri", label: "Donor Mandiri", icon: "qr" },
  { href: "/staff/sampel", label: "Sampel Pemohon", icon: "list" },
  { href: "/staff/serah-terima", label: "Serah Terima", icon: "check" },
  { href: "/staff/profil", label: "Foto Profil", icon: "user" },
];

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff(); // hanya peran STAFF
  return (
    <div className="flex min-h-screen flex-col bg-brand-50/40 md:flex-row">
      <SideNav items={ITEMS} user={{ name: staff.name, avatarUrl: staff.avatarUrl }} roleLabel="Staff Lapangan" />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
