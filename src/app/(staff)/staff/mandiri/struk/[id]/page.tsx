import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { BLOOD_LABEL } from "@/lib/blood";
import { fmtTime } from "@/lib/format";
import { fmtDay } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Struk Antrian Donor Mandiri" };
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function StrukMandiri({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff();
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!UUID.test(id)) notFound();
  const sd = await prisma.selfDonation.findUnique({
    where: { id },
    select: {
      queueNumber: true, queueDate: true, checkedInAt: true,
      hospital: { select: { name: true } },
      user: { select: { name: true, donorProfile: { select: { bloodType: true } } } },
    },
  });
  if (!sd || !sd.queueNumber || !sd.queueDate || !sd.checkedInAt) notFound();
  const bt = sd.user.donorProfile?.bloodType;

  return (
    <div className="mx-auto max-w-sm space-y-4">
      <div className="space-y-3 print:hidden">
        <Link href="/staff/mandiri" className="text-sm font-semibold text-brand-600 hover:underline">← Pindai pendonor berikutnya</Link>
        <Flash ok={ok} error={error} />
      </div>
      <section className="card space-y-3 p-6 text-center">
        <div className="text-sm font-extrabold tracking-wide">RUANG DONOR</div>
        <div className="text-xs text-muted">{sd.hospital.name}</div>
        <div className="text-xs font-bold uppercase tracking-wide text-muted">Nomor antrian</div>
        <div className="text-7xl font-extrabold leading-none">{sd.queueNumber}</div>
        <div className="border-t border-dashed border-brand-200 pt-3 text-left text-sm">
          <div><b>Nama:</b> {sd.user.name}</div>
          <div><b>Gol. darah:</b> {bt ? BLOOD_LABEL[bt] : "—"}</div>
          <div><b>Tanggal:</b> {fmtDay(sd.queueDate)}</div>
          <div><b>Didaftarkan:</b> {fmtTime(sd.checkedInAt)} WIB</div>
        </div>
        <p className="border-t border-dashed border-brand-200 pt-3 text-xs text-muted">
          Bawa struk ini ke ruang pemeriksaan dan tunggu nomormu dipanggil.
        </p>
      </section>
      <div className="text-center"><PrintButton /></div>
    </div>
  );
}
