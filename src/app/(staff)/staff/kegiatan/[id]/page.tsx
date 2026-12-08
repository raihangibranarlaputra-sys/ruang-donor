import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Scanner from "@/components/Scanner";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { fmtDate, fmtTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "Pemindai Tiket" };
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function StaffScanPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  // hanya kegiatan yang ditugaskan ke staff ini
  const a = await prisma.eventAssignment.findUnique({
    where: { eventId_userId: { eventId: id, userId: staff.id } },
    select: { event: { select: { title: true, locationName: true, startsAt: true, endsAt: true } } },
  });
  if (!a) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/staff" className="text-sm font-semibold text-brand-600 hover:underline">← Kegiatan saya</Link>
      <header>
        <h1 className="text-2xl font-extrabold">{a.event.title}</h1>
        <p className="text-sm text-muted">{fmtDate(a.event.startsAt)} • {fmtTimeRange(a.event.startsAt, a.event.endsAt)} • {a.event.locationName}</p>
      </header>
      <Scanner eventId={id} />
    </div>
  );
}
