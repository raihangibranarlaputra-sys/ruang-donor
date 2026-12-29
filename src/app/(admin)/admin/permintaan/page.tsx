import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { approveRequest, rejectRequest } from "@/app/_actions/permintaan";
import { BloodBadge, Flash, StatusBadge } from "@/components/ui";
import { URGENCY_LABEL } from "@/lib/blood";
import { fileUrl } from "@/lib/files";
import { fmtDate } from "@/lib/format";
import { requesterMessage, waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Kelola Permintaan" };
export const dynamic = "force-dynamic";

export default async function AdminPermintaan({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin(); // halaman ini menampilkan surat pasien dan nomor HP pemohon
  const { ok, error } = await searchParams;
  const rows = await prisma.bloodRequest.findMany({
    orderBy: { createdAt: "desc" }, take: 100,
    include: { hospital: { select: { name: true } }, requester: { select: { name: true } }, collectedBy: { select: { name: true } } },
  });

  const info = (r: (typeof rows)[number]) => ({ bloodType: r.bloodType, unitsNeeded: r.unitsNeeded, urgency: r.urgency, hospitalName: r.hospital.name });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Kelola Permintaan Darah</h1>
        <a href="/api/admin/permintaan-export" className="btn btn-outline">Ekspor CSV</a>
      </div>
      <Flash ok={ok} error={error} />
      <p className="mb-3 text-sm text-muted">Periksa surat tiap permintaan. Kalau asli, setujui: permintaan diumumkan ke pendonor dan pemohon diberi langkah berikutnya.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Gol.</th><th className="px-4 py-3">Pasien / Surat</th><th className="px-4 py-3">Pemohon</th><th className="px-4 py-3">Kantong</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Tindakan</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Belum ada permintaan.</td></tr>}
            {rows.map((r) => {
              const letter = fileUrl(r.letterKey);
              const wa = waLink(r.contactPhone, requesterMessage(r.requester.name, info(r)));
              return (
                <tr key={r.id}>
                  <td className="px-4 py-3"><BloodBadge type={r.bloodType} /></td>
                  <td className="px-4 py-3">
                    <div className="font-bold">{r.patientName}</div>
                    <div className="text-xs text-muted">{URGENCY_LABEL[r.urgency]} • {fmtDate(r.createdAt)}{r.neededBy ? ` • butuh sebelum ${fmtDate(r.neededBy)}` : ""}</div>
                    {r.treatingHospital && <div className="text-xs text-muted">Dirawat di {r.treatingHospital}</div>}
                    {letter ? (
                      <a href={letter} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline">Lihat surat</a>
                    ) : (
                      <div className="mt-1 text-xs font-semibold text-amber-700">Tidak ada surat (permintaan lama)</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div>{r.requester.name}</div>
                    <div className="text-xs text-muted">{r.contactPhone}</div>
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-emerald-700 hover:underline">Hubungi via WhatsApp</a>}
                  </td>
                  <td className="px-4 py-3">{r.unitsFilled}/{r.unitsNeeded}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                    {r.status === "APPROVED" && <div className="mt-1 text-xs text-muted">{r.sampleReceivedAt ? `Sampel diterima ${fmtDate(r.sampleReceivedAt)}` : "Sampel belum diterima"}</div>}
                    {r.status === "COLLECTED" && (
                      <div className="mt-1 space-y-0.5 text-xs text-muted">
                        <div>{r.collectedAt ? `Diambil ${fmtDate(r.collectedAt)}` : "Diambil"}{r.collectorName ? ` oleh ${r.collectorName}` : ""}</div>
                        {r.collectedBy && <div>Dicatat Staff {r.collectedBy.name}</div>}
                        {r.handoverNote && <div>Catatan: {r.handoverNote}</div>}
                        {fileUrl(r.handoverKey) && <a href={fileUrl(r.handoverKey)!} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Lihat foto serah terima</a>}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "PENDING" ? (
                      <div className="space-y-2">
                        <form action={approveRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <button className="btn btn-primary !px-3 !py-1.5">Setujui</button>
                        </form>
                        <details>
                          <summary className="cursor-pointer text-xs font-semibold text-red-700 hover:underline">Tolak</summary>
                          <form action={rejectRequest} className="mt-1 space-y-1">
                            <input type="hidden" name="id" value={r.id} />
                            <input name="reason" maxLength={300} placeholder="Alasan (opsional)" aria-label="Alasan penolakan" className="input !py-1.5" />
                            <button className="btn btn-outline !px-3 !py-1.5">Ya, tolak</button>
                          </form>
                        </details>
                      </div>
                    ) : (
                      <span className="text-xs text-muted">Tidak ada tindakan</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
