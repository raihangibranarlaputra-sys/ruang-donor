import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate, fmtTimeRange } from "@/lib/format";
import { TICKET_LABEL, ticketState } from "@/lib/tickets";

export const metadata: Metadata = { title: "Tiket & Screening" };
export const dynamic = "force-dynamic";

const SCREEN_LABEL = { SUBMITTED: "Menunggu pemeriksaan", NEEDS_MEDICAL: "Perlu pemeriksaan medis", REVIEWED: "Sudah ditinjau" } as const;

export default async function TiketListPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireUser();
  const { ok, error } = await searchParams;
  const regs = await prisma.eventRegistration.findMany({
    where: { userId: me.id, status: { not: "CANCELLED" } },
    orderBy: { event: { startsAt: "desc" } }, take: 30,
    include: {
      event: { select: { title: true, status: true, startsAt: true, endsAt: true, locationName: true } },
      ticket: { select: { checkedInAt: true } },
      screening: { select: { status: true } },
      donation: { select: { id: true } },
    },
  });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-extrabold">Tiket & Screening</h1>
      <p className="mb-4 text-sm text-muted">Isi screening untuk kegiatan yang kamu ikuti, lalu tunjukkan tiket QR ke Staff di lokasi.</p>
      <Flash ok={ok} error={error} />
      {regs.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">
          Kamu belum mendaftar kegiatan. <Link href="/kegiatan" className="font-semibold text-brand-600 hover:underline">Lihat kegiatan donor →</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {regs.map((r) => {
            const st = r.ticket ? ticketState(r.ticket, r, r.event) : null;
            return (
              <li key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-bold">{r.event.title}</div>
                  <div className="text-xs text-muted">{fmtDate(r.event.startsAt)} • {fmtTimeRange(r.event.startsAt, r.event.endsAt)} • {r.event.locationName}</div>
                  <div className="mt-1 text-xs">
                    Screening: <span className="font-semibold">{r.screening ? SCREEN_LABEL[r.screening.status] : "Belum diisi"}</span>
                    {st && <> • Tiket: <span className="font-semibold">{TICKET_LABEL[st.state]}</span></>}
                    {r.donation && <> • <span className="font-semibold text-emerald-700">Donor selesai</span></>}
                  </div>
                </div>
                <Link href={`/dashboard/tiket/${r.id}`} className="btn btn-primary !px-4 !py-1.5">{r.screening ? "Lihat Tiket" : "Isi Screening"}</Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
