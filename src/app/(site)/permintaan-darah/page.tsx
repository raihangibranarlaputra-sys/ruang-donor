import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { offerForRequest } from "@/app/_actions/mandiri";
import { BloodBadge, BloodDrop, Flash, Icon, SectionHead, StatusBadge } from "@/components/ui";
import { fmtDate, timeAgo } from "@/lib/format";
import { MAX_AHEAD_DAYS, addDays, dayString, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";
import { BLOOD_LABEL, BLOOD_ORDER, URGENCY_LABEL, isBloodType } from "@/lib/blood";
import StockBoard from "@/components/StockBoard";

export const metadata: Metadata = { title: "Permintaan Darah" };
export const dynamic = "force-dynamic";

export default async function PermintaanDarahPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; gol?: string }> }) {
  const { ok, error, gol } = await searchParams;
  const bloodType = gol && isBloodType(gol) ? gol : undefined; // nilai lain di URL diabaikan
  const user = await getCurrentUser();
  // hanya permintaan yang sudah diverifikasi Admin yang diumumkan
  const requests = await prisma.bloodRequest.findMany({
    where: { status: { in: ["APPROVED", "FULFILLED"] }, bloodType },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { hospital: { select: { name: true } } },
  });
  const now = Date.now();
  // ringkasan semua permintaan aktif (bukan hanya 10 yang tampil di daftar)
  const aktif = await prisma.bloodRequest.aggregate({ where: { status: "APPROVED", bloodType }, _count: { _all: true }, _sum: { unitsNeeded: true, unitsFilled: true } });
  const sisaKantong = Math.max(0, (aktif._sum.unitsNeeded ?? 0) - (aktif._sum.unitsFilled ?? 0));

  // data pendonor yang sedang masuk: untuk menentukan tombol "Saya bisa bantu" dan rentang tanggalnya
  const isDonor = user?.role === "USER";
  const profile = isDonor ? await prisma.donorProfile.findUnique({ where: { userId: user.id }, select: { bloodType: true, lastDonationDate: true } }) : null;
  const today = parseDay(todayWib())!;
  const myBookings = isDonor
    ? await prisma.selfDonation.findMany({ where: { userId: user.id, requestId: { in: requests.map((r) => r.id) }, status: { in: ["SCHEDULED", "CHECKED_IN"] }, plannedFor: { gte: today } }, select: { requestId: true } })
    : [];
  const booked = new Set(myBookings.map((b) => b.requestId));
  const next = nextEligibleDay(profile?.lastDonationDate ?? null);
  const earliest = next && next > today ? next : today;
  const maxAhead = addDays(today, MAX_AHEAD_DAYS);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Flash ok={ok} error={error} />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-100 to-brand-50 p-8">
          <BloodDrop className="absolute -right-4 -top-4 h-40 opacity-20" />
          <div className="relative flex items-start gap-3">
            <BloodDrop className="h-12 w-10 shrink-0" />
            <div>
              <h1 className="text-2xl font-extrabold text-brand-800">Buat Permintaan Darah</h1>
              <p className="mt-2 max-w-sm text-sm text-muted">
                Laporkan kebutuhan darah dengan mudah untuk rumah sakit atau pasien.
              </p>
              <Link href={user ? "/permintaan-darah/baru" : "/masuk?next=/permintaan-darah/baru"} className="btn btn-primary mt-5">
                Buat Permintaan <Icon name="arrow" className="h-4 w-4" />
              </Link>
              {!user && <p className="mt-2 text-xs text-muted">Kamu perlu masuk terlebih dahulu.</p>}
            </div>
          </div>
        </section>

        <section className="card p-5">
          <SectionHead title="Permintaan Terbaru" />
          <p className="mb-3 text-xs text-muted">
            {aktif._count._all > 0
              ? <><strong className="text-ink">{aktif._count._all}</strong> permintaan aktif{bloodType ? ` golongan ${BLOOD_LABEL[bloodType]}` : ""}, masih butuh <strong className="text-ink">{sisaKantong}</strong> kantong darah.</>
              : "Belum ada permintaan yang masih aktif."}
          </p>
          {isDonor && <p className="mb-3 text-xs text-muted">Tekan &quot;Saya bisa bantu&quot;, pilih tanggal, lalu tunjukkan QR-mu ke petugas UDD PMI Provinsi Lampung. Nomor HP-mu tidak dibagikan ke pemohon.</p>}
          <nav aria-label="Filter golongan darah" className="mb-3 flex flex-wrap gap-2">
            {[undefined, ...BLOOD_ORDER].map((t) => (
              <Link
                key={t ?? "semua"}
                href={t ? { pathname: "/permintaan-darah", query: { gol: t } } : "/permintaan-darah"}
                scroll={false}
                aria-current={t === bloodType ? "page" : undefined}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${t === bloodType ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`}
              >
                {t ? BLOOD_LABEL[t] : "Semua"}
              </Link>
            ))}
          </nav>
          {requests.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{bloodType ? `Belum ada permintaan golongan darah ${BLOOD_LABEL[bloodType]}.` : "Belum ada permintaan darah."}</p>
          ) : (
            <ul className="divide-y divide-brand-100">
              {requests.map((r) => {
                const deadline = r.neededBy ? parseDay(todayWib(r.neededBy)) : null;
                const latest = deadline && deadline < maxAhead ? deadline : maxAhead;
                let control: ReactNode = null;
                if (isDonor && user && r.status === "APPROVED" && r.requesterId !== user.id) {
                  if (!profile) control = <Link href="/dashboard/profil" className="text-xs font-semibold text-brand-700 hover:underline">Lengkapi profil untuk membantu</Link>;
                  else if (profile.bloodType !== r.bloodType) control = null;
                  else if (booked.has(r.id)) control = <Link href="/dashboard/mandiri" className="text-xs font-semibold text-emerald-700 hover:underline">Kamu sudah punya jadwal, lihat QR</Link>;
                  else if (r.neededBy && r.neededBy.getTime() < now) control = <span className="text-xs text-muted">Batas waktu terlewat</span>;
                  else if (earliest > latest) control = <span className="text-xs text-muted">Kamu baru boleh donor lagi {fmtDate(earliest)}, setelah batas permintaan</span>;
                  else control = (
                    <details className="w-full">
                      <summary className="inline-block cursor-pointer rounded-full border border-brand-200 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">Saya bisa bantu</summary>
                      <form action={offerForRequest} className="mt-2 flex flex-wrap items-end gap-2">
                        <input type="hidden" name="requestId" value={r.id} />
                        <div>
                          <label className="label" htmlFor={`tgl-${r.id}`}>Tanggal datang ke UDD</label>
                          <input id={`tgl-${r.id}`} name="plannedFor" type="date" required className="input" defaultValue={dayString(earliest)} min={dayString(earliest)} max={dayString(latest)} />
                        </div>
                        <button className="btn btn-primary text-sm">Buat jadwal dan dapat QR</button>
                      </form>
                    </details>
                  );
                }
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                    <BloodBadge type={r.bloodType} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold">{r.hospital.name}</span>
                        {r.urgency !== "NORMAL" && (
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${r.urgency === "CRITICAL" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-900"}`}>{URGENCY_LABEL[r.urgency]}</span>
                        )}
                      </div>
                      <div className="text-xs text-muted">
                        {r.unitsNeeded} kantong • {timeAgo(r.createdAt, now)}
                        {r.neededBy ? ` • butuh sebelum ${fmtDate(r.neededBy)}` : ""}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuemin={0} aria-valuemax={r.unitsNeeded} aria-valuenow={Math.min(r.unitsFilled, r.unitsNeeded)} aria-label="Kantong terpenuhi">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, Math.round((r.unitsFilled / Math.max(1, r.unitsNeeded)) * 100))}%` }} />
                        </div>
                        <span className="text-[11px] text-muted">{Math.min(r.unitsFilled, r.unitsNeeded)}/{r.unitsNeeded} kantong terpenuhi</span>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                    {control}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <div className="mt-5">
        <StockBoard />
      </div>
    </div>
  );
}
