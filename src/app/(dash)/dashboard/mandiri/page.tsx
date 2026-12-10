import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { BLOOD_LABEL } from "@/lib/blood";
import { bookSelfDonation, cancelSelfDonation } from "@/app/_actions/mandiri";
import { MAX_AHEAD_DAYS, MIN_INTERVAL_DAYS, addDays, dayString, mandiriQrPayload, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Donor Mandiri" };
export const dynamic = "force-dynamic";

const LABEL = { SCHEDULED: "Terjadwal", CHECKED_IN: "Sudah didaftarkan", COMPLETED: "Selesai", DEFERRED: "Ditunda", CANCELLED: "Dibatalkan" } as const;

export default async function MandiriPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole("USER");
  const { ok, error } = await searchParams;
  const [profile, hospitals, mine] = await Promise.all([
    prisma.donorProfile.findUnique({ where: { userId: user.id }, select: { lastDonationDate: true } }),
    prisma.hospital.findMany({ orderBy: [{ city: "asc" }, { name: "asc" }], select: { id: true, name: true, city: true } }),
    prisma.selfDonation.findMany({
      where: { userId: user.id }, orderBy: { plannedFor: "desc" }, take: 20,
      select: { id: true, plannedFor: true, status: true, qrToken: true, queueNumber: true, hospital: { select: { name: true } }, request: { select: { bloodType: true } } },
    }),
  ]);

  const today = parseDay(todayWib())!;
  const next = nextEligibleDay(profile?.lastDonationDate ?? null);
  const earliest = next && next > today ? next : today;
  const latest = addDays(today, MAX_AHEAD_DAYS);

  // jadwal aktif: belum selesai dan tanggalnya belum lewat
  const active = mine.find((r) => (r.status === "SCHEDULED" || r.status === "CHECKED_IN") && r.plannedFor >= today);
  const qr = active ? await QRCode.toString(mandiriQrPayload(active.qrToken), { type: "svg", margin: 1, width: 240, errorCorrectionLevel: "M" }) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-extrabold">Donor Mandiri</h1>
      <p className="mb-4 text-sm text-muted">
        Mau donor tanpa menunggu ada kegiatan atau permintaan darah? Pilih lokasi dan tanggal, lalu datang dan tunjukkan QR ke petugas.
        Kamu baru tercatat donor setelah petugas medis menyatakan selesai.
      </p>
      <Flash ok={ok} error={error} />

      {active && qr && (
        <section className="card mb-6 space-y-3 p-6">
          <h2 className="text-lg font-extrabold">Jadwal aktifmu</h2>
          <p className="text-sm">{active.hospital.name} • {fmtDate(active.plannedFor)}</p>
          {active.request && <p className="text-sm font-semibold text-brand-700">Donor ini untuk permintaan darah {BLOOD_LABEL[active.request.bloodType]}.</p>}
          {active.status === "SCHEDULED" ? (
            <p className="text-sm text-muted">Tunjukkan QR ini ke petugas di lokasi pada tanggal jadwalmu. QR hanya berlaku pada tanggal itu.</p>
          ) : (
            <p className="rounded-xl bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900">
              Kamu sudah didaftarkan. Nomor antrianmu: {active.queueNumber}. Bawa struk ke ruang pemeriksaan dan tunggu nomormu dipanggil.
            </p>
          )}
          <div className="inline-block rounded-xl bg-white p-2 ring-1 ring-brand-100" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="Kode QR donor mandiri" />
        </section>
      )}

      {!active && !profile && (
        <div className="card p-6 text-sm">
          Lengkapi profil pendonor dulu (golongan darah dan kota) sebelum membuat jadwal.{" "}
          <Link href="/dashboard/profil" className="font-semibold text-brand-600 hover:underline">Buka Profil</Link>
        </div>
      )}

      {!active && profile && (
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

      <h2 className="mb-3 text-lg font-extrabold">Riwayat jadwalku</h2>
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
                <td className="px-4 py-3">
                  {r.hospital.name}
                  {r.request && <span className="block text-xs text-muted">Untuk permintaan darah {BLOOD_LABEL[r.request.bloodType]}</span>}
                </td>
                <td className="px-4 py-3">
                  {(r.status === "SCHEDULED" || r.status === "CHECKED_IN") && r.plannedFor < today ? "Terlewat" : LABEL[r.status]}
                  {r.status === "CHECKED_IN" && r.queueNumber ? ` (antrian ${r.queueNumber})` : ""}
                </td>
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
