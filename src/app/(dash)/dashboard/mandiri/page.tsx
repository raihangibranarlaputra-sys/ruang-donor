import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { bookSelfDonation, cancelSelfDonation } from "@/app/_actions/mandiri";
import { MAX_AHEAD_DAYS, MIN_INTERVAL_DAYS, addDays, dayString, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Donor Mandiri" };
export const dynamic = "force-dynamic";

const LABEL = { SCHEDULED: "Terjadwal", COMPLETED: "Selesai", CANCELLED: "Dibatalkan" } as const;

export default async function MandiriPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole("USER", "ADMIN");
  const { ok, error } = await searchParams;
  const [profile, hospitals, mine] = await Promise.all([
    prisma.donorProfile.findUnique({ where: { userId: user.id }, select: { lastDonationDate: true } }),
    prisma.hospital.findMany({ orderBy: [{ city: "asc" }, { name: "asc" }], select: { id: true, name: true, city: true } }),
    prisma.selfDonation.findMany({
      where: { userId: user.id }, orderBy: { plannedFor: "desc" }, take: 20,
      select: { id: true, plannedFor: true, status: true, hospital: { select: { name: true } } },
    }),
  ]);

  const today = parseDay(todayWib())!;
  const next = nextEligibleDay(profile?.lastDonationDate ?? null);
  const earliest = next && next > today ? next : today;
  const latest = addDays(today, MAX_AHEAD_DAYS);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-extrabold">Donor Mandiri</h1>
      <p className="mb-4 text-sm text-muted">
        Mau donor tanpa menunggu ada kegiatan atau permintaan darah? Pilih lokasi dan tanggal, lalu datang ke sana dan temui petugas medis.
        Petugas akan memeriksa kesehatanmu dulu; kamu baru tercatat donor setelah petugas menyatakan selesai.
      </p>
      <Flash ok={ok} error={error} />

      {!profile ? (
        <div className="card p-6 text-sm">
          Lengkapi profil pendonor dulu (golongan darah dan kota) sebelum membuat jadwal.{" "}
          <Link href="/dashboard/profil" className="font-semibold text-brand-600 hover:underline">Buka Profil</Link>
        </div>
      ) : (
        <form action={bookSelfDonation} className="card mb-6 space-y-4 p-6">
          <div>
            <label className="label" htmlFor="hospitalId">Lokasi donor</label>
            <select id="hospitalId" name="hospitalId" required className="input" defaultValue="">
              <option value="" disabled>Pilih UDD PMI atau rumah sakit</option>
              {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name} — {h.city}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="plannedFor">Tanggal datang</label>
            <input id="plannedFor" name="plannedFor" type="date" required className="input" defaultValue={dayString(earliest)} min={dayString(earliest)} max={dayString(latest)} />
            <p className="mt-1 text-xs text-muted">
              Jarak antar donor minimal {MIN_INTERVAL_DAYS} hari.
              {next && next > today ? ` Donor terakhirmu belum ${MIN_INTERVAL_DAYS} hari, jadi paling cepat ${fmtDate(next)}.` : ""}
            </p>
          </div>
          <button type="submit" className="btn btn-primary">Buat Jadwal</button>
        </form>
      )}

      <h2 className="mb-3 text-lg font-extrabold">Jadwalku</h2>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Lokasi</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {mine.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">Belum ada jadwal donor mandiri.</td></tr>}
            {mine.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{fmtDate(r.plannedFor)}</td>
                <td className="px-4 py-3">{r.hospital.name}</td>
                <td className="px-4 py-3">{r.status === "SCHEDULED" && r.plannedFor < today ? "Terlewat" : LABEL[r.status]}</td>
                <td className="px-4 py-3 text-right">
                  {r.status === "SCHEDULED" && (
                    <form action={cancelSelfDonation}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="btn btn-outline !px-3 !py-1 text-xs">Batalkan</button>
                    </form>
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
