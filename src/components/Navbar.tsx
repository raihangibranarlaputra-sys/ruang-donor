"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Icon, Logo } from "./ui";
import ThemeToggle from "./ThemeToggle";
import { homeFor, type RoleName } from "@/lib/roles";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/permintaan-darah", label: "Permintaan Darah" },
  { href: "/kegiatan", label: "Kegiatan" },
  { href: "/peta", label: "Peta" },
  { href: "/tentang", label: "Tentang" },
];

type U = { name: string; role: RoleName; avatarUrl: string | null } | null;

export default function Navbar({ user, unread }: { user: U; unread: number }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));

  // bayangan halus muncul setelah halaman digulir; menu mobile menutup saat pindah halaman
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className={`sticky top-0 z-40 border-b bg-surface/90 backdrop-blur-md transition-shadow duration-300 ${scrolled ? "border-brand-100 shadow-[0_6px_24px_-12px_rgba(23,35,60,0.18)]" : "border-transparent"}`}>
      <nav className="container-page flex h-[68px] items-center justify-between gap-4" aria-label="Navigasi utama">
        <Link href="/" aria-label="Ruang Donor — beranda" className="shrink-0"><Logo /></Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active(l.href) ? "page" : undefined}
                className={`group relative block rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active(l.href) ? "text-brand-600" : "text-ink/80 hover:text-brand-600"
                }`}
              >
                {l.label}
                <span
                  className={`absolute inset-x-3.5 -bottom-[13px] h-[3px] origin-center rounded-full bg-brand-600 transition-transform duration-300 ${
                    active(l.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50"
                  }`}
                />
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          {user ? (
            <>
              <Link href={homeFor(user.role)} className="relative rounded-full p-2 text-ink hover:bg-brand-50" aria-label={`Notifikasi (${unread} belum dibaca)`}>
                <Icon name="bell" />
                {unread > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-brand-600 ring-2 ring-surface" />}
              </Link>
              <Link href={homeFor(user.role)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition hover:bg-brand-50">
                <Avatar name={user.name} url={user.avatarUrl} size={34} />
                <span className="max-w-28 truncate text-sm font-semibold">{user.name.split(" ")[0]}</span>
              </Link>
              <button onClick={logout} className="text-sm font-semibold text-muted transition hover:text-brand-700">Keluar</button>
            </>
          ) : (
            <>
              <Link href="/masuk" className="btn btn-outline">Masuk</Link>
              <Link href="/daftar" className="btn btn-primary">Daftar</Link>
            </>
          )}
        </div>

        <ThemeToggle className="ml-auto lg:hidden" />
        <button
          className="rounded-xl p-2 text-ink transition hover:bg-brand-50 lg:hidden"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>
      </nav>

      <div
        id="menu-mobile"
        className={`grid overflow-hidden border-t border-brand-100 bg-surface transition-[grid-template-rows,opacity] duration-300 lg:hidden ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] border-transparent opacity-0"}`}
        aria-hidden={!open}
      >
        <div className="min-h-0">
          <div className="container-page pb-5 pt-2">
            <ul className="flex flex-col py-2">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    tabIndex={open ? 0 : -1}
                    aria-current={active(l.href) ? "page" : undefined}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${active(l.href) ? "bg-brand-50 text-brand-700" : "text-ink hover:bg-brand-50/70"}`}
                  >
                    {l.label}
                    {active(l.href) && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                  </Link>
                </li>
              ))}
            </ul>
            {user ? (
              <div className="flex gap-2">
                <Link href={homeFor(user.role)} tabIndex={open ? 0 : -1} className="btn btn-primary flex-1">Dashboard</Link>
                <button onClick={logout} tabIndex={open ? 0 : -1} className="btn btn-outline flex-1">Keluar</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/masuk" tabIndex={open ? 0 : -1} className="btn btn-outline flex-1">Masuk</Link>
                <Link href="/daftar" tabIndex={open ? 0 : -1} className="btn btn-primary flex-1">Daftar</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
