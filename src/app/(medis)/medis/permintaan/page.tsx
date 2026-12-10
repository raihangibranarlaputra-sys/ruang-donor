import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { BloodBadge, Flash, StatusBadge } from "@/components/ui";
import { URGENCY_LABEL } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { markBloodReady } from "@/app/_actions/permintaan";

export const metadata: Metadata = { title: "Permintaan Darah" };
export const dynamic = "force-dynamic";

export default async function MedisPermintaan({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireMedic(); // semua petugas medis aktif boleh menangani permintaan
  const { ok, error } = await searchParams;
  const rows = await prisma.bloodRequest.findMany({
    where: { status: { in: ["APPROVED", "FULFILLED"] } },
    orderBy: { createdAt: "asc" }, take: 100,
    select: { id: true, bloodType: true, patientName: true, unitsNeeded: true, unitsFilled: true, urgency: true, neededBy: true, status: true, sampleReceivedAt: true },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-2xl font-extrabold">Permintaan Darah</h1>
      <p className="mb-4 text-sm text-muted">
        Tekan &quot;Darah siap diambil&quot; setelah sampel pasien diterima, semua kantong terpenuhi, dan hasil uji kecocokan darah di UDD aman.
      </p>
      <Flash ok={ok} error={error} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Gol.</th><th className="px-4 py-3">Pasien</th><th className="px-4 py-3">Kantong</th><th className="px-4 py-3">Sampel</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Belum ada permintaan yang sedang diproses.</td></tr>}
            {rows.map((r) => {
              const ready = r.status === "FULFILLED" && r.sampleReceivedAt !== null;
              return (
                <tr key={r.id}>
                  <td className="px-4 py-3"><BloodBadge type={r.bloodType} /></td>
                  <td className="px-4 py-3">
                    <div className="font-bold">{r.patientName}</div>
                    <div className="text-xs text-muted">{URGENCY_LABEL[r.urgency]}{r.neededBy ? ` • butuh sebelum ${fmtDate(r.neededBy)}` : ""}</div>
                  </td>
                  <td className="px-4 py-3">{r.unitsFilled}/{r.unitsNeeded}</td>
                  <td className="px-4 py-3">{r.sampleReceivedAt ? `Diterima ${fmtDate(r.sampleReceivedAt)}` : "Belum diterima"}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {ready ? (
                      <form action={markBloodReady}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="btn btn-primary !px-3 !py-1 text-xs">Darah siap diambil</button>
                      </form>
                    ) : (
                      <span className="text-xs text-muted">{r.status === "APPROVED" ? "Menunggu donor" : "Menunggu sampel"}</span>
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
