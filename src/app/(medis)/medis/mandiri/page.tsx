import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { BLOOD_LABEL } from "@/lib/blood";
import { completeSelfDonation } from "@/app/_actions/mandiri";
import { addDays, parseDay, todayWib } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Donor Mandiri" };
export const dynamic = "force-dynamic";

export default async function MedisMandiri({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireMedic(); // semua petugas medis aktif boleh menangani donor mandiri
  const { ok, error } = await searchParams;
  const today = parseDay(todayWib())!;
  const rows = await prisma.selfDonation.findMany({
    where: { status: "SCHEDULED", plannedFor: { gte: addDays(today, -14) } },
    orderBy: [{ plannedFor: "asc" }, { createdAt: "asc" }], take: 100,
    select: {
      id: true, plannedFor: true,
      hospital: { select: { name: true } },
      user: { select: { name: true, donorProfile: { select: { bloodType: true, lastDonationDate: true } } } },
    },
  });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-extrabold">Donor Mandiri</h1>
      <p className="mb-4 text-sm text-muted">
        Pendonor yang datang sendiri tanpa kegiatan. Periksa kesehatannya sesuai prosedur; tekan "Donor selesai" hanya setelah darahnya benar-benar diambil.
      </p>
      <Flash ok={ok} error={error} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Pendonor</th><th className="px-4 py-3">Gol. darah</th><th className="px-4 py-3">Lokasi</th><th className="px-4 py-3">Donor terakhir</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Belum ada jadwal donor mandiri.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{fmtDate(r.plannedFor)}</td>
                <td className="px-4 py-3">{r.user.name}</td>
                <td className="px-4 py-3">{r.user.donorProfile ? BLOOD_LABEL[r.user.donorProfile.bloodType] : "—"}</td>
                <td className="px-4 py-3">{r.hospital.name}</td>
                <td className="px-4 py-3">{r.user.donorProfile?.lastDonationDate ? fmtDate(r.user.donorProfile.lastDonationDate) : "Belum pernah"}</td>
                <td className="px-4 py-3 text-right">
                  <form action={completeSelfDonation}>
                    <input type="hidden" name="id" value={r.id} />
                    <button type="submit" className="btn btn-primary !px-3 !py-1 text-xs">Donor selesai</button>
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
