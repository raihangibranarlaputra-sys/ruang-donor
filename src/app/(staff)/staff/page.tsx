import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate, fmtTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "Kegiatan Staff" };
export const dynamic = "force-dynamic";

export default async function StaffHome({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireStaff();
  const { ok, error } = await searchParams;
  const rows = await prisma.eventAssignment.findMany({
    where: { userId: staff.id, event: { status: { not: "DRAFT" } } },
    orderBy: { event: { startsAt: "desc" } }, take: 30,
    select: { event: { select: { id: true, title: true, locationName: true, startsAt: true, endsAt: true, status: true } } },
  });
  // Hanya angka: jumlah tiket dan check-in per kegiatan.
  const ids = rows.map((r) => r.event.id);
  const counts = await Promise.all(ids.map(async (id) => ({
    id,
    tickets: await prisma.ticket.count({ where: { registration: { eventId: id } } }),
    checkedIn: await prisma.ticket.count({ where: { registration: { eventId: id }, checkedInAt: { not: null } } }),
  })));

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-extrabold">Kegiatan yang jadi tanggung jawabmu</h1>
      <p className="mb-4 text-sm text-muted">Tugasmu: memindai QR tiket peserta dan melakukan check-in.</p>
      <Flash ok={ok} error={error} />
      {rows.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">Belum ada kegiatan yang ditugaskan. Hubungi Admin.</div>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ event: e }) => {
            const c = counts.find((x) => x.id === e.id);
            return (
              <li key={e.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-bold">{e.title}</div>
                  <div className="text-xs text-muted">{fmtDate(e.startsAt)} • {fmtTimeRange(e.startsAt, e.endsAt)} • {e.locationName}</div>
                  <div className="mt-1 text-xs">Tiket terbit: <span className="font-semibold">{c?.tickets ?? 0}</span> • Sudah check-in: <span className="font-semibold">{c?.checkedIn ?? 0}</span></div>
                </div>
                <Link href={`/staff/kegiatan/${e.id}`} className="btn btn-primary !px-4 !py-1.5">Buka Pemindai</Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
