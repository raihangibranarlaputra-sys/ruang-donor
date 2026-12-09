import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { setRequestStatus } from "@/app/actions";
import { markRequestDonated } from "@/app/_actions/permintaan";
import { BloodBadge, Flash, StatusBadge } from "@/components/ui";
import { BLOOD_LABEL, STATUS_LABEL, URGENCY_LABEL } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { donorMessage, requesterMessage, waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Kelola Permintaan" };
export const dynamic = "force-dynamic";

export default async function AdminPermintaan({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin(); // halaman ini menampilkan nomor HP penawar
  const { ok, error } = await searchParams;
  const rows = await prisma.bloodRequest.findMany({
    orderBy: { createdAt: "desc" }, take: 100,
    include: {
      hospital: { select: { name: true } }, requester: { select: { name: true } },
      responses: {
        orderBy: { createdAt: "asc" },
        select: { id: true, status: true, donor: { select: { name: true, phone: true, donorProfile: { select: { bloodType: true } } } } },
      },
    },
  });

  const info = (r: (typeof rows)[number]) => ({ bloodType: r.bloodType, unitsNeeded: r.unitsNeeded, urgency: r.urgency, hospitalName: r.hospital.name });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Kelola Permintaan Darah</h1>
        <a href="/api/admin/permintaan-export" className="btn btn-outline">Ekspor CSV</a>
      </div>
      <Flash ok={ok} error={error} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Gol.</th><th className="px-4 py-3">Rumah sakit / Pasien</th><th className="px-4 py-3">Pemohon</th><th className="px-4 py-3">Kantong</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Ubah status</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Belum ada permintaan.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3"><BloodBadge type={r.bloodType} /></td>
                <td className="px-4 py-3">
                  <div className="font-bold">{r.hospital.name}</div>
                  <div className="text-xs text-muted">{r.patientName} • {URGENCY_LABEL[r.urgency]} • {fmtDate(r.createdAt)}</div>
                  {r.responses.length === 0 ? (
                    <div className="mt-1 text-xs text-muted">Belum ada penawaran</div>
                  ) : (
                    <details className="mt-1 text-xs">
                      <summary className="cursor-pointer font-semibold text-brand-700 hover:underline">{r.responses.length} penawaran bantuan</summary>
                      <ul className="mt-1 space-y-1">
                        {r.responses.map(({ id, status, donor }) => {
                          const wa = waLink(donor.phone, donorMessage(donor.name, info(r)));
                          return (
                            <li key={id}>
                              <span className="font-semibold">{donor.name}</span>
                              {donor.donorProfile && ` (${BLOOD_LABEL[donor.donorProfile.bloodType]})`} • {donor.phone ?? "nomor HP belum diisi"}
                              {wa && <> • <a href={wa} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">Hubungi via WhatsApp</a></>}
                              {status === "COMPLETED" ? (
                                <span className="ml-2 font-semibold text-emerald-700">✓ Sudah donor</span>
                              ) : r.status === "APPROVED" && r.unitsFilled < r.unitsNeeded && (
                                <details className="mt-1">
                                  <summary className="cursor-pointer font-semibold text-brand-700 hover:underline">Tandai sudah donor</summary>
                                  <form action={markRequestDonated} className="mt-1">
                                    <input type="hidden" name="responseId" value={id} />
                                    <button className="btn btn-outline !px-3 !py-1">Ya, {donor.name} sudah donor</button>
                                  </form>
                                </details>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div>{r.requester.name}</div>
                  <div className="text-xs text-muted">{r.contactPhone}</div>
                  {(() => {
                    const wa = waLink(r.contactPhone, requesterMessage(r.requester.name, info(r)));
                    return wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-emerald-700 hover:underline">Hubungi via WhatsApp</a> : null;
                  })()}
                </td>
                <td className="px-4 py-3">{r.unitsFilled}/{r.unitsNeeded}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3">
                  <form action={setRequestStatus} className="flex gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} aria-label="Status baru" className="input !w-auto !py-1.5">
                      {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                    <button className="btn btn-outline !px-3 !py-1.5">Simpan</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
