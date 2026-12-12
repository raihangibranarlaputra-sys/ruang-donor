import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { BarChart, LineChart } from "@/components/charts";
import { Icon, Stat } from "@/components/ui";
import { nf } from "@/lib/format";
import { ambilStatistik } from "@/lib/statistik";
import { perBulan, perTahun, persen } from "@/lib/statistik-hitung";

export const metadata: Metadata = { title: "Statistik Pendonor" };
export const dynamic = "force-dynamic";

export default async function AdminStatistik({ searchParams }: { searchParams: Promise<{ tahun?: string }> }) {
  await requireAdmin();
  const { tahun } = await searchParams;
  const { donasi, baru, totalDonor, years, year, upTo } = await ambilStatistik(tahun);

  const donasiTahun = perTahun(donasi, year), donasiLalu = perTahun(donasi, year - 1);
  const baruTahun = perTahun(baru, year), baruLalu = perTahun(baru, year - 1);
  const yearly = [...years].reverse().map((y) => ({ label: String(y), value: perTahun(baru, y) }));
  const yearlyDonasi = [...years].reverse().map((y) => ({ label: String(y), value: perTahun(donasi, y) }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Statistik Perkembangan Pendonor</h1>
          <p className="text-sm text-muted">Pertumbuhan jumlah pendonor baru dan donor selesai, per bulan dan per tahun (WIB). Rincian per golongan darah ada di <Link href="/admin/laporan" className="font-semibold text-brand-600 hover:underline">Laporan Donor</Link>.</p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <nav aria-label="Pilih tahun" className="flex flex-wrap gap-2">
            {years.map((y) => (
              <Link key={y} href={`/admin/statistik?tahun=${y}`} aria-current={y === year ? "page" : undefined}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${y === year ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`}>{y}</Link>
            ))}
          </nav>
          <div className="flex flex-wrap gap-2">
            <a href={`/api/admin/statistik-export?tahun=${year}&format=xlsx`} className="btn btn-primary !px-3 !py-1.5 text-xs">Ekspor Excel</a>
            <a href={`/api/admin/statistik-export?tahun=${year}&format=csv`} className="btn btn-outline !px-3 !py-1.5 text-xs">Ekspor CSV</a>
          </div>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ringkasan">
        <Stat icon={<Icon name="users" />} value={nf(totalDonor)} label="Total Pendonor Terdaftar" />
        <Stat icon={<Icon name="user" />} value={<>{nf(baruTahun)} <span className="text-xs font-semibold text-muted">{persen(baruTahun, baruLalu)}</span></>} label={`Pendonor Baru ${year}`} />
        <Stat icon={<Icon name="drop" />} value={<>{nf(donasiTahun)} <span className="text-xs font-semibold text-muted">{persen(donasiTahun, donasiLalu)}</span></>} label={`Donor Selesai ${year}`} />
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
