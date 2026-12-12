import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate, fmtTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "Kegiatan Petugas Medis" };
export const dynamic = "force-dynamic";

export default async function MedisHome({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const medic = await requireMedic();
  const { ok, error } = await searchParams;
  const rows = await prisma.eventAssignment.findMany({
    where: { userId: medic.id, event: { status: { not: "DRAFT" } } },
    orderBy: { event: { startsAt: "desc" } }, take: 30,
    select: { event: { select: { id: true, title: true, locationName: true, startsAt: true, endsAt: true } } },
  });
  const counts = await Promise.all(rows.map(async ({ event }) => ({
    id: event.id,
    waiting: await prisma.screeningSubmission.count({ where: { eventId: event.id, status: { not: "REVIEWED" }, registration: { ticket: { checkedInAt: { not: null } } } } }),
    reviewed: await prisma.screeningSubmission.count({ where: { eventId: event.id, status: "REVIEWED" } }),
    donated: await prisma.donation.count({ where: { eventId: event.id, status: "COMPLETED" } }),
  })));

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-extrabold">Kegiatan yang jadi tanggung jawabmu</h1>
      <p className="mb-4 text-sm text-muted">Kamu hanya melihat screening peserta yang sudah check-in di kegiatan yang ditugaskan padamu.</p>
      <Flash ok={ok} error={error} />
      {rows.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">Belum ada kegiatan yang ditugaskan. Hubungi Admin.</div>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ event: e }) => {
            const c = counts.find((x) => x.id === e.id)!;
            return (
              <li key={e.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-bold">{e.title}</div>
                  <div className="text-xs text-muted">{fmtDate(e.startsAt)} • {fmtTimeRange(e.startsAt, e.endsAt)} • {e.locationName}</div>
                  <div className="mt-1 text-xs">Perlu ditinjau: <span className="font-semibold">{c.waiting}</span> • Sudah ditinjau: <span className="font-semibold">{c.reviewed}</span> • Donor selesai: <span className="font-semibold">{c.donated}</span></div>
                </div>
                <Link href={`/medis/kegiatan/${e.id}`} className="btn btn-primary !px-4 !py-1.5">Buka Daftar Peserta</Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
