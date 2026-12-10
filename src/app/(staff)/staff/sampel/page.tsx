import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { BloodBadge, Flash } from "@/components/ui";
import { URGENCY_LABEL } from "@/lib/blood";
import { fileUrl } from "@/lib/files";
import { fmtDate } from "@/lib/format";
import { receiveSample } from "@/app/_actions/permintaan";

export const metadata: Metadata = { title: "Sampel Pemohon" };
export const dynamic = "force-dynamic";

const SELECT = {
  id: true, bloodType: true, patientName: true, unitsNeeded: true, unitsFilled: true, urgency: true,
  neededBy: true, letterKey: true, sampleReceivedAt: true, requester: { select: { name: true } },
} as const;

export default async function StaffSampel({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(); // semua Staff aktif boleh mencatat sampel
  const { ok, error } = await searchParams;
  const [waiting, received] = await Promise.all([
    prisma.bloodRequest.findMany({ where: { status: { in: ["APPROVED", "FULFILLED"] }, sampleReceivedAt: null }, orderBy: { createdAt: "asc" }, take: 100, select: SELECT }),
    prisma.bloodRequest.findMany({ where: { sampleReceivedAt: { not: null } }, orderBy: { sampleReceivedAt: "desc" }, take: 10, select: SELECT }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section>
        <h1 className="mb-1 text-2xl font-extrabold">Sampel Pemohon</h1>
        <p className="mb-4 text-sm text-muted">
          Pemohon membawa sampel darah pasien dan surat asli. Cocokkan nama pasien dan isi surat, lalu tekan &quot;Sampel diterima&quot;.
        </p>
        <Flash ok={ok} error={error} />
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-brand-50 text-xs uppercase text-muted">
              <tr><th className="px-4 py-3">Gol.</th><th className="px-4 py-3">Pasien</th><th className="px-4 py-3">Pemohon</th><th className="px-4 py-3">Kantong</th><th className="px-4 py-3">Surat</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {waiting.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Tidak ada permintaan yang menunggu sampel.</td></tr>}
              {waiting.map((r) => {
                const letter = fileUrl(r.letterKey);
                return (
                  <tr key={r.id}>
                    <td className="px-4 py-3"><BloodBadge type={r.bloodType} /></td>
                    <td className="px-4 py-3">
                      <div className="font-bold">{r.patientName}</div>
                      <div className="text-xs text-muted">{URGENCY_LABEL[r.urgency]}{r.neededBy ? ` • butuh sebelum ${fmtDate(r.neededBy)}` : ""}</div>
                    </td>
                    <td className="px-4 py-3">{r.requester.name}</td>
                    <td className="px-4 py-3">{r.unitsFilled}/{r.unitsNeeded}</td>
                    <td className="px-4 py-3">
                      {letter ? <a href={letter} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-700 hover:underline">Lihat surat</a> : <span className="text-xs text-muted">Tidak ada</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={receiveSample}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="btn btn-primary !px-3 !py-1 text-xs">Sampel diterima</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">Sampel yang baru diterima</h2>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-brand-50 text-xs uppercase text-muted">
              <tr><th className="px-4 py-3">Gol.</th><th className="px-4 py-3">Pasien</th><th className="px-4 py-3">Pemohon</th><th className="px-4 py-3">Diterima</th></tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {received.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">Belum ada sampel yang dicatat.</td></tr>}
              {received.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3"><BloodBadge type={r.bloodType} /></td>
                  <td className="px-4 py-3">{r.patientName}</td>
                  <td className="px-4 py-3">{r.requester.name}</td>
                  <td className="px-4 py-3">{r.sampleReceivedAt ? fmtDate(r.sampleReceivedAt) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
