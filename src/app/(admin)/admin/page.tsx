import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Donut, LineChart } from "@/components/charts";
import { BloodBadge, Icon, SectionHead, Stat, StatusBadge } from "@/components/ui";
import { BLOOD_LABEL, BLOOD_ORDER } from "@/lib/blood";
import { fmtDate, monthShort, nf } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard Admin" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const since = new Date();
  since.setMonth(since.getMonth() - 5, 1);
  since.setHours(0, 0, 0, 0);

  const [users, donors, pending, events, byType, donations, recent] = await Promise.all([
    prisma.user.count(),
    prisma.donorProfile.count(),
    // "aktif" = belum selesai: termasuk yang kantongnya sudah terpenuhi / darah siap diambil tapi belum diserahkan
    prisma.bloodRequest.count({ where: { status: { in: ["PENDING", "APPROVED", "FULFILLED", "READY"] } } }),
    // sama dengan halaman Kegiatan pendonor: kegiatan yang waktunya sudah lewat dianggap selesai
    prisma.donationEvent.count({ where: { status: "PUBLISHED", endsAt: { gte: new Date() } } }),
    prisma.donorProfile.groupBy({ by: ["bloodType"], _count: { _all: true } }),
    prisma.donation.findMany({ where: { status: "COMPLETED", donatedAt: { gte: since } }, select: { donatedAt: true } }),
    prisma.bloodRequest.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, bloodType: true, status: true, createdAt: true, patientName: true, unitsNeeded: true } }),
  ]);

  // donasi per bulan, 6 bulan terakhir
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(since.getFullYear(), since.getMonth() + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: monthShort(d), value: 0 };
  });
  for (const d of donations) {
    const k = `${d.donatedAt.getFullYear()}-${d.donatedAt.getMonth()}`;
    const m = months.find((x) => x.key === k);
    if (m) m.value++;
  }
  const typeData = BLOOD_ORDER.map((t) => ({ label: BLOOD_LABEL[t], value: byType.find((b) => b.bloodType === t)?._count._all ?? 0 }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="text-2xl font-extrabold">Dashboard Admin</h1>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ringkasan">
        <Stat icon={<Icon name="users" />} value={nf(users)} label="Total Pengguna" />
        <Stat icon={<Icon name="drop" />} value={nf(donors)} label="Total Pendonor" />
        <Stat icon={<Icon name="list" />} value={nf(pending)} label="Permintaan Aktif" />
        <Stat icon={<Icon name="calendar" />} value={nf(events)} label="Kegiatan Aktif" />
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Statistik Donor Darah <span className="text-xs font-medium text-muted">(6 bulan terakhir)</span></h2>
          <LineChart data={months} />
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-extrabold">Golongan Darah Pendonor</h2>
          <Donut data={typeData} />
        </section>
      </div>

      <section className="card p-5">
        <SectionHead title="Permintaan Terbaru" href="/admin/permintaan" />
        <ul className="divide-y divide-brand-100">
          {recent.length === 0 && <li className="py-6 text-center text-sm text-muted">Belum ada permintaan.</li>}
          {recent.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <BloodBadge type={r.bloodType} size="lg" />
              <div className="flex-1 text-sm"><span className="font-bold">{r.patientName}</span> <span className="text-xs text-muted">• {r.unitsNeeded} kantong</span></div>
              <StatusBadge status={r.status} />
              <span className="w-24 text-right text-xs text-muted">{fmtDate(r.createdAt)}</span>
            </li>
          ))}
        </ul>
        <Link href="/admin/permintaan" className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline">Kelola permintaan →</Link>
      </section>
    </div>
  );
}
