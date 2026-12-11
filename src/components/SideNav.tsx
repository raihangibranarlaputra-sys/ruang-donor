"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Icon, Logo } from "./ui";
import ThemeToggle from "./ThemeToggle";

export type NavItem = { href: string; label: string; icon: string; exact?: boolean };

export default function SideNav({
  items, user, roleLabel,
}: {
  items: NavItem[];
  user: { name: string; avatarUrl: string | null };
  roleLabel: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const isActive = (i: NavItem) => (i.exact ? path === i.href : path.startsWith(i.href));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
      <aside className="border-b border-brand-100 bg-surface print:hidden md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-4 py-3 md:block md:py-5">
        <Link href="/" aria-label="Ruang Donor — beranda"><Logo /></Link>
        <div className="flex items-center gap-2 md:mt-6 md:rounded-xl md:bg-brand-50 md:p-3">
          <Avatar name={user.name} url={user.avatarUrl} size={40} />
          <div className="hidden min-w-0 md:block">
            <div className="truncate text-sm font-bold">{user.name}</div>
            <div className="text-xs text-muted">{roleLabel}</div>
          </div>
        </div>
      </div>
      <nav aria-label="Menu dashboard" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-3 md:pb-0">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={isActive(i) ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              isActive(i) ? "bg-brand-600 text-white shadow-sm" : "text-ink hover:bg-brand-50"
            }`}
          >
            <Icon name={i.icon} className="h-[18px] w-[18px]" /> {i.label}
          </Link>
        ))}
        <Link href="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[13px] font-semibold text-ink hover:bg-brand-50">
          <Icon name="back" className="h-[18px] w-[18px]" /> Kembali ke Halaman Utama
        </Link>
        <ThemeToggle withLabel className="shrink-0 px-3 py-2.5" />
        <button onClick={logout} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted hover:bg-brand-50 md:mt-6">
          <Icon name="logout" className="h-[18px] w-[18px]" /> Keluar
        </button>
      </nav>
    </aside>
  );
}
