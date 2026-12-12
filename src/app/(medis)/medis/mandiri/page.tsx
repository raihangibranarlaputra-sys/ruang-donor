import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { BLOOD_LABEL } from "@/lib/blood";
import { completeSelfDonation, deferSelfDonation } from "@/app/_actions/mandiri";
import { parseDay, todayWib } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Donor Mandiri" };
export const dynamic = "force-dynamic";

export default async function MedisMandiri({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireMedic(); // semua petugas medis aktif boleh menangani donor mandiri
  const { ok, error } = await searchParams;
  const today = parseDay(todayWib())!;
  // antrian: semua pendonor yang sudah didaftarkan Staff dan belum diperiksa. Antrian hari sebelumnya
  // tetap tampil (paling atas) supaya bisa diselesaikan atau ditunda, bukan hilang dari layar.
  const rows = await prisma.selfDonation.findMany({
    where: { status: "CHECKED_IN" },
    orderBy: [{ queueDate: "asc" }, { hospital: { name: "asc" } }, { queueNumber: "asc" }], take: 100,
    select: {
      id: true, queueNumber: true, queueDate: true,
      hospital: { select: { name: true } },
      request: { select: { bloodType: true } },
      user: { select: { name: true, donorProfile: { select: { bloodType: true, lastDonationDate: true } } } },
    },
  });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-extrabold">Antrian Donor Mandiri</h1>
      <p className="mb-4 text-sm text-muted">
        Pendonor yang sudah didaftarkan Staff, urut menurut nomor antrian di tiap lokasi. Setelah pemeriksaan: tekan &quot;Donor selesai&quot; hanya bila darahnya benar-benar diambil; tekan &quot;Tunda&quot; bila pendonor belum layak.
      </p>
      <Flash ok={ok} error={error} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Antrian</th><th className="px-4 py-3">Pendonor</th><th className="px-4 py-3">Gol. darah</th><th className="px-4 py-3">Lokasi</th><th className="px-4 py-3">Donor terakhir</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Belum ada pendonor dalam antrian.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <div className="text-lg font-extrabold">{r.queueNumber}</div>
                  {r.queueDate && r.queueDate < today && <div className="text-xs font-semibold text-rose-700">{fmtDate(r.queueDate)} (belum diperiksa)</div>}
                </td>
                <td className="px-4 py-3">
                  {r.user.name}
                  {r.request && <span className="block text-xs font-semibold text-brand-700">Untuk permintaan darah {BLOOD_LABEL[r.request.bloodType]}</span>}
                </td>
                <td className="px-4 py-3">{r.user.donorProfile ? BLOOD_LABEL[r.user.donorProfile.bloodType] : "—"}</td>
                <td className="px-4 py-3">{r.hospital.name}</td>
                <td className="px-4 py-3">{r.user.donorProfile?.lastDonationDate ? fmtDate(r.user.donorProfile.lastDonationDate) : "Belum pernah"}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <form action={deferSelfDonation}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="btn btn-outline !px-3 !py-1 text-xs">Tunda</button>
                    </form>
                    <form action={completeSelfDonation}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="btn btn-primary !px-3 !py-1 text-xs">Donor selesai</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
