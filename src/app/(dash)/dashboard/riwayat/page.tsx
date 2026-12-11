import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Riwayat Donor" };
export const dynamic = "force-dynamic";

const LABEL = { COMPLETED: "Berhasil", SCHEDULED: "Terjadwal", CANCELLED: "Dibatalkan" } as const;

export default async function RiwayatPage() {
  const user = await requireUser();
  const profile = await prisma.donorProfile.findUnique({ where: { userId: user.id } });
  const rows = profile
    ? await prisma.donation.findMany({
        where: { donorId: profile.id }, orderBy: { donatedAt: "desc" },
        include: { hospital: { select: { name: true } }, event: { select: { title: true } } },
      })
    : [];

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-4 text-2xl font-extrabold">Riwayat Donor</h1>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Lokasi</th><th className="px-4 py-3">Kantong</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"><span className="sr-only">Sertifikat</span></th></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Belum ada riwayat donor.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{fmtDate(r.donatedAt)}</td>
                <td className="px-4 py-3">{r.hospital?.name ?? r.event?.title ?? "—"}</td>
                <td className="px-4 py-3">{r.units}</td>
                <td className="px-4 py-3">{LABEL[r.status]}</td>
                <td className="px-4 py-3 text-right">
                  {r.status === "COMPLETED" && (
                    <a href={`/api/me/sertifikat/${r.id}`} download className="whitespace-nowrap text-xs font-semibold text-brand-700 underline hover:text-brand-800">Unduh Sertifikat</a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
