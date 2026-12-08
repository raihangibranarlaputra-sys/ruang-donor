import Link from "next/link";
import { Logo } from "./ui";
import { MiniDrop } from "./illustrations";

const MENU = [
  { href: "/", label: "Beranda" },
  { href: "/cari-donor", label: "Cari Donor" },
  { href: "/permintaan-darah", label: "Permintaan Darah" },
  { href: "/kegiatan", label: "Kegiatan" },
];
const HELP = [
  { href: "/tentang", label: "Tentang Kami" },
  { href: "/tentang#faq", label: "FAQ" },
  { href: "/tentang#kontak", label: "Kontak" },
  { href: "/tentang#privasi", label: "Kebijakan Privasi" },
];

export default function Footer() {
  return (
    <footer className="relative mt-20 overflow-hidden bg-navy text-white">
      <MiniDrop className="pointer-events-none absolute -right-4 -top-6 h-40 w-32 rotate-12 opacity-[0.07]" />
      <div className="container-page relative grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
            Platform yang mempertemukan pendonor darah dengan mereka yang membutuhkan, di Bandar Lampung dan sekitarnya.
          </p>
          <Link href="/jadi-pendonor" className="btn btn-primary mt-5">Jadi Pendonor</Link>
        </div>
        <nav aria-label="Menu footer">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white/90">Menu</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-white/70">
            {MENU.map((l) => <li key={l.href}><Link href={l.href} className="transition hover:text-white">{l.label}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="Bantuan">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white/90">Bantuan</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-white/70">
            {HELP.map((l) => <li key={l.href}><Link href={l.href} className="transition hover:text-white">{l.label}</Link></li>)}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-1 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BloodConnect. Semua hak dilindungi.</p>
          <p>Donor Darah, Selamatkan Nyawa.</p>
        </div>
      </div>
    </footer>
  );
}
