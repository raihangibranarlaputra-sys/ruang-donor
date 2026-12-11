import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { BarChart, LineChart } from "@/components/charts";
import { Icon, Stat } from "@/components/ui";
import { nf } from "@/lib/format";

export const metadata: Metadata = { title: "Statistik Pendonor" };
export const dynamic = "force-dynamic";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
type Row = { y: number; m: number; n: number };

/** Bulan dan tahun dihitung menurut WIB, bukan zona waktu server. */
const donasiPerBulan = () => prisma.$queryRaw<Row[]>`
  SELECT EXTRACT(YEAR FROM donated_at AT TIME ZONE 'Asia/Jakarta')::int AS y,
         EXTRACT(MONTH FROM donated_at AT TIME ZONE 'Asia/Jakarta')::int AS m, COUNT(*)::int AS n
  FROM donations WHERE status = 'COMPLETED' GROUP BY 1, 2`;
const pendonorBaruPerBulan = () => prisma.$queryRaw<Row[]>`
  SELECT EXTRACT(YEAR FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS y,
         EXTRACT(MONTH FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS m, COUNT(*)::int AS n
  FROM donor_profiles GROUP BY 1, 2`;

// Untuk tahun berjalan, bulan yang belum terjadi tidak ditampilkan agar tidak terlihat seperti penurunan.
const perBulan = (rows: Row[], year: number, upTo = 12) =>
  BULAN.slice(0, upTo).map((label, i) => ({ label, value: rows.find((r) => r.y === year && r.m === i + 1)?.n ?? 0 }));
const perTahun = (rows: Row[], year: number) => rows.filter((r) => r.y === year).reduce((s, r) => s + r.n, 0);

export default async function AdminStatistik({ searchParams }: { searchParams: Promise<{ tahun?: string }> }) {
  await requireAdmin();
  const { tahun } = await searchParams;
  const [donasi, baru, totalDonor] = await Promise.all([donasiPerBulan(), pendonorBaruPerBulan(), prisma.donorProfile.count()]);

  const [now, nowMonth] = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()).split("-").map(Number) as [number, number];
  const first = Math.min(now, ...donasi.map((r) => r.y), ...baru.map((r) => r.y));
  const years = Array.from({ length: now - first + 1 }, (_, i) => now - i); // terbaru dulu
  const picked = Number(tahun);
  const year = years.includes(picked) ? picked : now;
  const upTo = year === now ? nowMonth : 12;

  const donasiTahun = perTahun(donasi, year), donasiLalu = perTahun(donasi, year - 1);
  const baruTahun = perTahun(baru, year), baruLalu = perTahun(baru, year - 1);
  const pct = (a: number, b: number) => (b === 0 ? "" : `${a >= b ? "+" : "−"}${Math.round((Math.abs(a - b) / b) * 100)}%`); // tahun lalu 0: tidak ada pembanding
  const yearly = [...years].reverse().map((y) => ({ label: String(y), value: perTahun(baru, y) }));
  const yearlyDonasi = [...years].reverse().map((y) => ({ label: String(y), value: perTahun(donasi, y) }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Statistik Perkembangan Pendonor</h1>
          <p className="text-sm text-muted">Pertumbuhan jumlah pendonor baru dan donor selesai, per bulan dan per tahun (WIB). Rincian per golongan darah dan ekspor ada di <Link href="/admin/laporan" className="font-semibold text-brand-600 hover:underline">Laporan Donor</Link>.</p>
        </div>
        <nav aria-label="Pilih tahun" className="flex flex-wrap gap-2">
          {years.map((y) => (
            <Link key={y} href={`/admin/statistik?tahun=${y}`} aria-current={y === year ? "page" : undefined}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${y === year ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`}>{y}</Link>
          ))}
        </nav>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ringkasan">
        <Stat icon={<Icon name="users" />} value={nf(totalDonor)} label="Total Pendonor Terdaftar" />
        <Stat icon={<Icon name="user" />} value={<>{nf(baruTahun)} <span className="text-xs font-semibold text-muted">{pct(baruTahun, baruLalu)}</span></>} label={`Pendonor Baru ${year}`} />
        <Stat icon={<Icon name="drop" />} value={<>{nf(donasiTahun)} <span className="text-xs font-semibold text-muted">{pct(donasiTahun, donasiLalu)}</span></>} label={`Donor Selesai ${year}`} />
        <Stat icon={<Icon name="chart" />} value={nf(donasi.reduce((s, r) => s + r.n, 0))} label="Total Donor Selesai" />
      </section>
      <p className="-mt-3 text-xs text-muted">Persentase membandingkan dengan tahun {year - 1}; tidak ditampilkan jika tahun {year - 1} belum ada data.</p>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Pendonor Baru per Bulan <span className="text-xs font-medium text-muted">({year})</span></h2>
          <BarChart data={perBulan(baru, year, upTo)} unit="pendonor baru" label={`Pendonor baru per bulan ${year}`} />
        </section>
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Donor Selesai per Bulan <span className="text-xs font-medium text-muted">({year})</span></h2>
          <LineChart data={perBulan(donasi, year, upTo)} />
        </section>
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Pendonor Baru per Tahun</h2>
          <BarChart data={yearly} unit="pendonor baru" label="Pendonor baru per tahun" />
        </section>
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Donor Selesai per Tahun</h2>
          <BarChart data={yearlyDonasi} unit="donor" label="Donor selesai per tahun" />
        </section>
      </div>
    </div>
  );
}
