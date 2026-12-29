import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { cancelBloodRequest } from "@/app/actions";
import { BloodBadge, Flash, StatusBadge } from "@/components/ui";
import { fmtDate, timeAgo } from "@/lib/format";
import { UDD_NAME } from "@/lib/udd";

export const metadata: Metadata = { title: "Permintaan Saya" };
export const dynamic = "force-dynamic";

export default async function PermintaanSayaPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const user = await requireUser();
  const [requests, regs] = await Promise.all([
    prisma.bloodRequest.findMany({
      where: { requesterId: user.id }, orderBy: { createdAt: "desc" },
      include: {
        hospital: { select: { name: true } },
        _count: { select: { selfDonations: { where: { status: { in: ["SCHEDULED", "CHECKED_IN"] } } } } },
      },
    }),
    prisma.eventRegistration.findMany({
      where: { userId: user.id, status: { not: "CANCELLED" } }, orderBy: { event: { startsAt: "asc" } },
      include: { event: { select: { title: true, startsAt: true, locationName: true } } },
    }),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">Permintaan Saya</h1>
          <Link href="/permintaan-darah/baru" className="btn btn-primary">Buat Permintaan</Link>
        </div>
        <Flash ok={ok} error={error} />
        <ul className="space-y-3">
          {requests.length === 0 && <li className="card p-8 text-center text-sm text-muted">Kamu belum membuat permintaan darah.</li>}
          {requests.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-center gap-3 p-4">
              <BloodBadge type={r.bloodType} size="lg" />
              <div className="flex-1">
                <div className="font-bold">{r.hospital.name}</div>
                <div className="text-xs text-muted">Pasien: {r.patientName} • {r.unitsFilled}/{r.unitsNeeded} kantong • {r._count.selfDonations} pendonor terjadwal • {timeAgo(r.createdAt)}</div>
                {r.status === "PENDING" && <p className="mt-2 text-sm text-muted">Menunggu admin memeriksa suratmu.</p>}
                {r.status === "APPROVED" && (
                  <div className="mt-2 space-y-1 text-sm">
                    <p>{r.sampleReceivedAt ? `✓ Sampel pasien sudah diterima UDD (${fmtDate(r.sampleReceivedAt)}).` : `Langkah berikutnya: minta perawat atau lab rumah sakit mengambil sampel darah pasien, lalu bawa sampel itu bersama surat permintaan asli ke ${UDD_NAME}.`}</p>
                    <p className="text-muted">Pendonor yang cocok sudah diberi tahu. Kantong terisi saat petugas medis menyatakan donor selesai.</p>
                  </div>
                )}
                {r.status === "FULFILLED" && (
                  <p className="mt-2 text-sm">{r.sampleReceivedAt ? "Donor sudah mencukupi. UDD sedang menguji kecocokan darahnya." : `Donor sudah mencukupi. Segera bawa sampel darah pasien dan surat asli ke ${UDD_NAME}.`}</p>
                )}
                {r.status === "READY" && <p className="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-900">Darah siap diambil di {UDD_NAME}. Bawa surat permintaan dari rumah sakit.</p>}
                {r.status === "COLLECTED" && <p className="mt-2 text-sm">{r.collectedAt ? `✓ Darah sudah diambil pada ${fmtDate(r.collectedAt)}.` : "✓ Darah sudah diambil."} Semoga pasien lekas pulih.</p>}
              </div>
              <StatusBadge status={r.status} />
              {(r.status === "PENDING" || r.status === "APPROVED") && r.unitsFilled === 0 && !r.sampleReceivedAt && (
                <details className="text-right">
                  <summary className="cursor-pointer text-xs font-semibold text-brand-700 hover:underline">Batalkan</summary>
                  <form action={cancelBloodRequest} className="mt-2">
                    <input type="hidden" name="id" value={r.id} />
                    <button className="btn btn-outline !px-3 !py-1.5">Ya, batalkan</button>
                  </form>
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">Kegiatan yang Saya Ikuti</h2>
        <ul className="space-y-3">
          {regs.length === 0 && <li className="card p-6 text-center text-sm text-muted">Belum ada pendaftaran kegiatan. <Link href="/kegiatan" className="font-semibold text-brand-600 hover:underline">Lihat kegiatan</Link></li>}
          {regs.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="font-bold">{r.event.title}</div>
              <div className="text-xs text-muted">{fmtDate(r.event.startsAt)} • {r.event.locationName}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
