import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SideNav, { type NavItem } from "@/components/SideNav";
import { Icon, Stat } from "@/components/ui";
import { requireDeveloper } from "@/lib/auth";
import { nf } from "@/lib/format";
import { systemCounts } from "@/lib/stats";

export const metadata: Metadata = { title: "Preview" };
export const dynamic = "force-dynamic";

type Item = { slug: string; label: string; icon: string; desc: string };

const PREVIEWS: Record<"user" | "admin", { title: string; roleLabel: string; items: Item[] }> = {
  user: {
    title: "Tampilan Pengguna (simulasi)",
    roleLabel: "Pratinjau Pengguna",
    items: [
      { slug: "", label: "Dashboard", icon: "home", desc: "Ringkasan donor, riwayat terakhir, tips kesehatan, dan notifikasi milik pengguna." },
      { slug: "tiket", label: "Tiket & Screening", icon: "qr", desc: "Pengguna mengisi kuesioner screening untuk kegiatan yang diikuti, lalu mendapat tiket QR." },
      { slug: "riwayat", label: "Riwayat Donor", icon: "drop", desc: "Daftar donor yang sudah selesai dan diverifikasi petugas medis." },
      { slug: "pencapaian", label: "Pencapaian", icon: "award", desc: "Badge dan leaderboard dari jumlah donor yang selesai." },
      { slug: "permintaan", label: "Permintaan Saya", icon: "list", desc: "Permintaan darah yang dibuat pengguna dan statusnya." },
      { slug: "profil", label: "Profil", icon: "user", desc: "Data pendonor: golongan darah, kecamatan, ketersediaan." },
    ],
  },
  admin: {
    title: "Tampilan Admin (simulasi)",
    roleLabel: "Pratinjau Admin",
    items: [
      { slug: "", label: "Dashboard", icon: "home", desc: "Statistik pengguna, pendonor, permintaan, dan kegiatan." },
      { slug: "pengguna", label: "Kelola Pengguna & Donor", icon: "users", desc: "Verifikasi pendonor, aktifkan/nonaktifkan akun pengguna, staff, dan petugas medis." },
      { slug: "petugas", label: "Kelola Petugas", icon: "scan", desc: "Buat akun Staff/Petugas Medis dan tugaskan ke kegiatan donor." },
      { slug: "permintaan", label: "Kelola Permintaan", icon: "list", desc: "Ubah status permintaan darah." },
      { slug: "kegiatan", label: "Kelola Kegiatan", icon: "calendar", desc: "Buat dan atur status kegiatan donor." },
    ],
  },
};

export default async function PreviewPage({ params }: { params: Promise<{ mode: string; menu?: string[] }> }) {
  const dev = await requireDeveloper();
  const { mode, menu } = await params;
  if (mode !== "user" && mode !== "admin") notFound();
  const cfg = PREVIEWS[mode];
  const slug = menu?.[0] ?? "";
  const current = cfg.items.find((i) => i.slug === slug);
  if (!current) notFound();

  const base = `/developer/preview/${mode}`;
  const nav: NavItem[] = cfg.items.map((i) => ({ href: i.slug ? `${base}/${i.slug}` : base, label: i.label, icon: i.icon, exact: !i.slug }));
  const c = current.slug === "" ? await systemCounts() : null;

  return (
    <div className="flex min-h-screen flex-col bg-brand-50/40 md:flex-row">
      <SideNav items={nav} user={{ name: dev.name, avatarUrl: dev.avatarUrl }} roleLabel={cfg.roleLabel} />
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl space-y-5">
          <div role="note" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span><strong>Mode pratinjau.</strong> Ini hanya simulasi tampilan. Kamu tidak mendapat hak akses {mode === "admin" ? "Admin" : "Pengguna"} dan tidak ada data pribadi yang ditampilkan.</span>
            <Link href="/developer" className="font-semibold underline">Kembali ke Developer</Link>
          </div>
          <h1 className="text-2xl font-extrabold">{cfg.title}: {current.label}</h1>
          <section className="card p-5 text-sm">{current.desc}</section>
          {c && (
            <section className="grid gap-3 sm:grid-cols-3" aria-label="Angka sistem">
              <Stat icon={<Icon name="users" />} value={nf(c.users)} label="Akun Pengguna" />
              <Stat icon={<Icon name="calendar" />} value={nf(c.events)} label="Kegiatan Donor" />
              <Stat icon={<Icon name="list" />} value={nf(c.requests)} label="Permintaan Darah" />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
