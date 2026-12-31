import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { BarChart, LineChart } from "@/components/charts";
import { Icon, Stat } from "@/components/ui";
import { BLOOD_LABEL, BLOOD_ORDER } from "@/lib/blood";
import { nf } from "@/lib/format";
import { BULAN, ambilLaporan, tahunSekarang, tahunTersedia } from "@/lib/laporan";
import { sekarangWib } from "@/lib/statistik-hitung";

export const metadata: Metadata = { title: "Laporan Donor" };
export const dynamic = "force-dynamic";

export default async function AdminLaporan({ searchParams }: { searchParams: Promise<{ tahun?: string }> }) {
  await requireAdmin();
  const { tahun } = await searchParams;
  const years = await tahunTersedia();
  const picked = Number(tahun);
  const year = years.includes(picked) ? picked : tahunSekarang();
  const lap = await ambilLaporan(year);

  // Tahun berjalan: bulan yang belum terjadi disembunyikan agar grafik tidak terlihat "turun ke 0".   
  const [thnNow, blnNow] = sekarangWib();   
  const upTo = year === thnNow ? blnNow : 12;   
  const perBulan = BULAN.slice(0, upTo).map((label, i) => ({ label, value: lap.perBulan[i]! }));
  const perGolongan = BLOOD_ORDER.map((b) => ({ label: BLOOD_LABEL[b], value: lap.perGolongan[b] }));
  const terbanyak = [...perGolongan].sort((a, b) => b.value - a.value)[0];
  const q = `tahun=${year}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Laporan Donor Darah</h1>
          <p className="text-sm text-muted">Donor yang selesai per bulan dan per golongan darah (WIB). Data agregat, tanpa nama pendonor.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/admin/laporan-export?${q}&format=xlsx`} className="btn btn-primary">Ekspor Excel</a>
          <a href={`/api/admin/laporan-export?${q}&format=csv`} className="btn btn-outline">Ekspor CSV</a>
        </div>
      </header>

      <nav aria-label="Pilih tahun" className="flex flex-wrap gap-2">
        {years.map((y) => (
          <Link key={y} href={`/admin/laporan?tahun=${y}`} aria-current={y === year ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${y === year ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`}>{y}</Link>
        ))}
      </nav>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Ringkasan">
        <Stat icon={<Icon name="drop" />} value={nf(lap.total)} label={`Donor Selesai ${year}`} />
        <Stat icon={<Icon name="chart" />} value={nf(lap.kantong)} label="Kantong Darah Terkumpul" />
        <Stat icon={<Icon name="heart" />} value={lap.total ? terbanyak!.label : "—"} label="Golongan Terbanyak" />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Donor per Bulan <span className="text-xs font-medium text-muted">({year})</span></h2>
          <LineChart data={perBulan} />
        </section>
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Donor per Golongan Darah <span className="text-xs font-medium text-muted">({year})</span></h2>
          <BarChart data={perGolongan} unit="donor" label={`Donor per golongan darah ${year}`} />
        </section>
      </div>

      <section className="card overflow-x-auto p-5">
        <h2 className="mb-3 font-extrabold">Rincian Bulan × Golongan Darah</h2>
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-brand-100 text-left text-xs text-muted">
              <th className="py-2 pr-3">Bulan</th>
              {BLOOD_ORDER.map((b) => <th key={b} className="px-2 py-2 text-right">{BLOOD_LABEL[b]}</th>)}
              <th className="py-2 pl-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {BULAN.slice(0, upTo).map((bln, i) => (
              <tr key={bln} className="border-b border-brand-50">
                <td className="py-1.5 pr-3 font-semibold">{bln}</td>
                {BLOOD_ORDER.map((b) => <td key={b} className="px-2 py-1.5 text-right tabular-nums">{lap.matriks[i]![b]}</td>)}
                <td className="py-1.5 pl-2 text-right font-bold tabular-nums">{lap.perBulan[i]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-extrabold">
              <td className="py-2 pr-3">Total</td>
              {BLOOD_ORDER.map((b) => <td key={b} className="px-2 py-2 text-right tabular-nums">{lap.perGolongan[b]}</td>)}
              <td className="py-2 pl-2 text-right tabular-nums">{lap.total}</td>
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
  );
}
