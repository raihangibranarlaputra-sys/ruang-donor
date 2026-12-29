import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { BloodBadge, Flash } from "@/components/ui";
import LetterUploader from "@/components/LetterUploader";
import { URGENCY_LABEL } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { handoverRequest } from "@/app/_actions/permintaan";

export const metadata: Metadata = { title: "Serah Terima Darah" };
export const dynamic = "force-dynamic";

export default async function StaffSerahTerima({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(); // semua Staff aktif boleh mencatat penyerahan
  const { ok, error } = await searchParams;
  const [ready, done] = await Promise.all([
    prisma.bloodRequest.findMany({
      where: { status: "READY" }, orderBy: { readyAt: "asc" }, take: 100,
      select: { id: true, bloodType: true, patientName: true, unitsNeeded: true, urgency: true, readyAt: true, requester: { select: { name: true } } },
    }),
    prisma.bloodRequest.findMany({
      where: { status: "COLLECTED" }, orderBy: { collectedAt: "desc" }, take: 10,
      select: { id: true, bloodType: true, patientName: true, unitsNeeded: true, collectedAt: true, collectorName: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section>
        <h1 className="mb-1 text-2xl font-extrabold">Serah Terima Darah</h1>
        <p className="mb-4 text-sm text-muted">
          Saat pemohon datang mengambil darah: cocokkan surat asli dan identitasnya, foto penyerahannya, lalu catat di sini.
          Foto hanya bisa dibuka Admin.
        </p>
        <Flash ok={ok} error={error} />
        <ul className="space-y-3">
          {ready.length === 0 && <li className="card p-8 text-center text-sm text-muted">Tidak ada darah yang menunggu diambil.</li>}
          {ready.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <BloodBadge type={r.bloodType} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{r.patientName}</div>
                  <div className="text-xs text-muted">
                    Pemohon: {r.requester.name} • {r.unitsNeeded} kantong • {URGENCY_LABEL[r.urgency]}{r.readyAt ? ` • siap sejak ${fmtDate(r.readyAt)}` : ""}
                  </div>
                </div>
              </div>
              <details className="mt-3">
                <summary className="inline-block cursor-pointer rounded-full border border-brand-200 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">Catat serah terima</summary>
                <form action={handoverRequest} className="mt-3 space-y-3">
                  <input type="hidden" name="id" value={r.id} />
                  <div>
                    <label className="label" htmlFor={`nama-${r.id}`}>Nama yang mengambil darah</label>
                    <input id={`nama-${r.id}`} name="collectorName" required minLength={2} maxLength={120} autoComplete="off" className="input" placeholder="Pemohon atau perwakilannya" />
                  </div>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" name="checkLetter" required className="mt-1" />
                    Surat asli dari rumah sakit sudah dicocokkan dengan data permintaan
                  </label>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" name="checkId" required className="mt-1" />
                    Identitas pengambil sudah diperiksa
                  </label>
                  <div>
                    <div className="label">Foto serah terima (wajib)</div>
                    <LetterUploader name="handoverKey" endpoint="/api/permintaan/serah-terima" noun="foto serah terima" camera />
                  </div>
                  <div>
                    <label className="label" htmlFor={`cat-${r.id}`}>Catatan (opsional)</label>
                    <input id={`cat-${r.id}`} name="note" maxLength={300} className="input" />
                  </div>
                  <button type="submit" className="btn btn-primary">Simpan serah terima</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">Baru diserahkan</h2>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-brand-50 text-xs uppercase text-muted">
              <tr><th className="px-4 py-3">Gol.</th><th className="px-4 py-3">Pasien</th><th className="px-4 py-3">Diambil oleh</th><th className="px-4 py-3">Tanggal</th></tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {done.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">Belum ada penyerahan yang dicatat.</td></tr>}
              {done.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3"><BloodBadge type={r.bloodType} /></td>
                  <td className="px-4 py-3">{r.patientName}</td>
                  <td className="px-4 py-3">{r.collectorName ?? "—"}</td>
                  <td className="px-4 py-3">{r.collectedAt ? fmtDate(r.collectedAt) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
