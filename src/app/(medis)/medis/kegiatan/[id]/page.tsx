import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { fmtDate, fmtTime } from "@/lib/format";

export const metadata: Metadata = { title: "Peserta Check-in" };
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MedisEventPage({ params }: { params: Promise<{ id: string }> }) {
  const medic = await requireMedic();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const a = await prisma.eventAssignment.findUnique({ where: { eventId_userId: { eventId: id, userId: medic.id } }, select: { event: { select: { title: true } } } });
  if (!a) notFound();

  // Hanya peserta yang sudah check-in. Isi jawaban TIDAK dimuat di daftar ini.
  const rows = await prisma.eventRegistration.findMany({
    where: { eventId: id, ticket: { checkedInAt: { not: null } }, screening: { isNot: null } },
    orderBy: { ticket: { checkedInAt: "asc" } }, take: 300,
    select: {
      user: { select: { name: true } },
      ticket: { select: { checkedInAt: true } },
      screening: { select: { id: true, status: true, outcome: true } },
      donation: { select: { id: true } },
    },
  });
  const order = { NEEDS_MEDICAL: 0, SUBMITTED: 1, REVIEWED: 2 } as const;
  rows.sort((x, y) => order[x.screening!.status] - order[y.screening!.status]);
  const LABEL = { SUBMITTED: "Menunggu pemeriksaan", NEEDS_MEDICAL: "Perlu pemeriksaan medis", REVIEWED: "Sudah ditinjau" } as const;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/medis" className="text-sm font-semibold text-brand-600 hover:underline">← Kegiatan saya</Link>
      <h1 className="text-2xl font-extrabold">{a.event.title}</h1>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted"><tr><th className="px-4 py-3">Peserta</th><th className="px-4 py-3">Check-in</th><th className="px-4 py-3">Screening</th><th className="px-4 py-3">Donor</th><th className="px-4 py-3"></th></tr></thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Belum ada peserta yang check-in.</td></tr>}
            {rows.map((r) => (
              <tr key={r.screening!.id}>
                <td className="px-4 py-3 font-semibold">{r.user.name}</td>
                <td className="px-4 py-3">{fmtDate(r.ticket!.checkedInAt!)} {fmtTime(r.ticket!.checkedInAt!)}</td>
                <td className="px-4 py-3">
                  <span className={r.screening!.status === "NEEDS_MEDICAL" ? "font-bold text-rose-700" : ""}>{LABEL[r.screening!.status]}</span>
                  {r.screening!.outcome && <span className="text-xs text-muted"> • {r.screening!.outcome === "ELIGIBLE" ? "layak" : "ditunda"}</span>}
                </td>
                <td className="px-4 py-3">
                  {r.donation ? (
                    <span className="font-semibold text-emerald-700">Selesai</span>
                  ) : r.screening!.outcome === "DEFERRED" ? (
                    <span className="font-semibold text-rose-700">Tidak donor</span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3"><Link href={`/medis/screening/${r.screening!.id}`} className="font-semibold text-brand-600 hover:underline">Periksa →</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
