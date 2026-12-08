import SideNav, { type NavItem } from "@/components/SideNav";
import { requireDeveloper } from "@/lib/auth";

const ITEMS: NavItem[] = [
  { href: "/developer", label: "Dashboard", icon: "server", exact: true },
  { href: "/developer/reset-password", label: "Reset Password", icon: "key" },
  { href: "/developer/audit", label: "Audit Log", icon: "list" },
  { href: "/developer/error-log", label: "Error Log", icon: "shield" },
  { href: "/developer/preview/user", label: "Preview User", icon: "eye" },
  { href: "/developer/preview/admin", label: "Preview Admin", icon: "eye" },
];

export default async function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const dev = await requireDeveloper(); // hanya peran DEVELOPER; tidak otomatis punya hak Admin/User
  return (
    <div className="flex min-h-screen flex-col bg-brand-50/40 md:flex-row">
      <SideNav items={ITEMS} user={{ name: dev.name, avatarUrl: dev.avatarUrl }} roleLabel="Developer" />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
