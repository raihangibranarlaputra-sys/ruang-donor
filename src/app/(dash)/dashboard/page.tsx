import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { markNotificationsRead } from "@/app/actions";
import { Avatar, BloodBadge, Icon, SectionHead, Stat } from "@/components/ui";
import { fileUrl } from "@/lib/files";
import { BarChart } from "@/components/charts";
import { DONOR_INTERVAL_DAYS, STATUS_LABEL } from "@/lib/blood";
import { badgeProgress } from "@/lib/badges";
import { countdownDonor, ensureDonorReminder } from "@/lib/pengingat";
import { fmtDay, todayWib } from "@/lib/self-donation";
import { fmtDate, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  // awal tahun menurut WIB, bukan zona waktu server
  const yearStart = new Date(`${todayWib().slice(0, 4)}-01-01T00:00:00+07:00`);

  const profile = await prisma.donorProfile.findUnique({ where: { userId: user.id } });
  // donor terakhir: dari profil, atau dari donor selesai terbaru bila profil belum terisi
  const lastDone = profile
    ? profile.lastDonationDate ?? (await prisma.donation.findFirst({ where: { donorId: profile.id, status: "COMPLETED" }, orderBy: { donatedAt: "desc" }, select: { donatedAt: true } }))?.donatedAt ?? null
    : null;
  const countdown = countdownDonor(lastDone);
  await ensureDonorReminder(user.id, countdown); // sebelum notifikasi dibaca, supaya langsung tampil
  const [notifications, tips] = await Promise.all([
    prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.healthTip.findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const [total, thisYear, recent] = profile
    ? await Promise.all([
        prisma.donation.count({ where: { donorId: profile.id, status: "COMPLETED" } }),
        prisma.donation.count({ where: { donorId: profile.id, status: "COMPLETED", donatedAt: { gte: yearStart } } }),
        prisma.donation.findMany({ where: { donorId: profile.id }, orderBy: { donatedAt: "desc" }, take: 3, include: { hospital: { select: { name: true } }, event: { select: { title: true } } } }),
      ])
    : [0, 0, []];

  // donor selesai tahun ini per bulan (bulan menurut WIB)
  const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const yearDonations = profile
    ? await prisma.donation.findMany({ where: { donorId: profile.id, status: "COMPLETED", donatedAt: { gte: yearStart } }, select: { donatedAt: true } })
    : [];
  const perBulan = BULAN.map((label) => ({ label, value: 0 }));
  for (const d of yearDonations) {
    const m = Number(todayWib(d.donatedAt).slice(5, 7)) - 1;
    if (perBulan[m]) perBulan[m].value += 1;
  }
  const { earned, next, toNext } = badgeProgress(total);
  // ringkasan permintaan darah yang kamu ajukan
  const myRequests = await prisma.bloodRequest.groupBy({ by: ["status"], where: { requesterId: user.id }, _count: { _all: true } });
  const requestTotal = myRequests.reduce((n, r) => n + r._count._all, 0);
  const wait = countdown?.daysLeft ?? 0;
  const statusText = !profile ? "Belum terdaftar" : !profile.isAvailable ? "Nonaktif" : wait > 0 ? `${wait} hari lagi` : "Siap donor";
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex items-center gap-4">
        <Avatar name={user.name} url={fileUrl(user.avatarUrl)} size={56} />
        <div>
          <h1 className="text-2xl font-extrabold">Halo, {user.name}!</h1>
          <p className="text-sm text-muted">Terima kasih sudah menjadi bagian dari Ruang Donor.</p>
        </div>
      </header>

      {!profile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-brand-100 to-brand-50 p-5">
          <div>
            <h2 className="font-extrabold">Jadi pendonor</h2>
            <p className="text-sm text-muted">Lengkapi profil pendonor agar bisa ikut membantu saat ada permintaan darah.</p>
          </div>
          <Link href="/dashboard/profil" className="btn btn-primary">Lengkapi Profil</Link>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Ringkasan">
        <Stat icon={<Icon name="drop" />} value={total} label="Total Donor" />
        <Stat icon={<Icon name="calendar" />} value={thisYear} label="Donor Tahun Ini" />
        <Stat icon={<Icon name="heart" />} value={statusText} label="Status Donor" />
      </section>

      {profile && (
        <section className="card p-5" aria-labelledby="donor-berikutnya">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="donor-berikutnya" className="font-extrabold">Donor Berikutnya</h2>
              {!countdown ? (
                <p className="text-sm text-muted">Kamu belum pernah donor. Kamu bisa donor kapan saja, asalkan sehat dan memenuhi syarat.</p>
              ) : countdown.daysLeft > 0 ? (
                <p className="text-sm text-muted">Kamu bisa donor lagi pada <strong className="text-ink">{fmtDay(countdown.next)}</strong> (jarak minimal {DONOR_INTERVAL_DAYS} hari dari donor terakhir).</p>
              ) : (
                <p className="text-sm text-muted">Masa tunggu {DONOR_INTERVAL_DAYS} hari sudah selesai. Kamu sudah boleh donor lagi!</p>
              )}
            </div>
            {countdown && (
              <div className="text-right">
                <div className="text-3xl font-extrabold leading-none text-brand-600">{countdown.daysLeft > 0 ? countdown.daysLeft : "Siap"}</div>
                <div className="text-xs text-muted">{countdown.daysLeft > 0 ? "hari lagi" : "donor"}</div>
              </div>
            )}
          </div>
          {countdown && (
            <div className="mt-4">
              <div className="h-2.5 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={countdown.percent} aria-label="Kemajuan masa tunggu donor">
                <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${countdown.percent}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-muted"><span>Donor terakhir: {fmtDay(countdown.last)}</span><span>{countdown.percent}%</span></div>
            </div>
          )}
          {(!countdown || countdown.daysLeft === 0) && profile.isAvailable && (
            <Link href="/dashboard/mandiri" className="btn btn-primary mt-4">Jadwalkan Donor</Link>
          )}
        </section>
      )}

      {profile && (
        <section className="card p-5" aria-labelledby="badge-berikutnya">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-600"><Icon name="award" /></span>
              <div>
                <h2 id="badge-berikutnya" className="font-extrabold">{next ? `Badge berikutnya: ${next.name}` : "Semua badge sudah diraih"}</h2>
                <p className="text-sm text-muted">
                  {next ? `${next.desc}. Tinggal ${toNext} donor lagi.` : "Terima kasih sudah jadi Legenda Donor!"}
                </p>
              </div>
            </div>
            <Link href="/dashboard/pencapaian" className="text-sm font-semibold text-brand-700 hover:underline">{earned.length} badge diraih</Link>
          </div>
          {next && (
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuemin={0} aria-valuemax={next.min} aria-valuenow={total} aria-label={`Progres menuju badge ${next.name}`}>
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, Math.round((total / next.min) * 100))}%` }} />
            </div>
          )}
        </section>
      )}

      {profile && total > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 font-extrabold">Donor Saya per Bulan <span className="text-xs font-medium text-muted">({todayWib().slice(0, 4)})</span></h2>
          <BarChart data={perBulan} unit="donor" label={`Donor saya per bulan tahun ${todayWib().slice(0, 4)}`} />
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <SectionHead title="Riwayat Donor Terakhir" href="/dashboard/riwayat" />
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Belum ada riwayat donor.</p>
          ) : (
            <ul className="divide-y divide-brand-100">
              {recent.map((d) => (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-600"><Icon name="drop" /></span>
                  <div className="flex-1">
                    <div className="text-sm font-bold">{fmtDate(d.donatedAt)}</div>
                    <div className="text-xs text-muted">Donor Darah di {d.hospital?.name ?? d.event?.title ?? "—"}</div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : d.status === "SCHEDULED" ? "bg-sky-100 text-sky-800" : "bg-zinc-100 text-zinc-600"}`}>
                    {d.status === "COMPLETED" ? "Berhasil" : d.status === "SCHEDULED" ? "Terjadwal" : "Batal"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {profile && (
            <p className="mt-3 flex items-center gap-2 text-xs text-muted">
              Golongan darahmu: <BloodBadge type={profile.bloodType} />
            </p>
          )}
        </section>

        <div className="space-y-5">
          {tips.length > 0 && (
            <section className="rounded-2xl bg-gradient-to-br from-brand-100 to-brand-200 p-5">
              <h2 className="font-extrabold">Tips Kesehatan</h2>
              <ul className="mt-3 space-y-2">
                {tips.map((t, i) => (
                  <li key={t.id}>
                    <details open={i === 0} className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold marker:content-none [&::-webkit-details-marker]:hidden">
                        {t.title}
                        <span aria-hidden className="shrink-0 text-brand-700 transition group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-1 text-sm text-ink/80">{t.body}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {requestTotal > 0 && (
            <section className="card p-5" aria-labelledby="ringkas-permintaan">
              <SectionHead title="Permintaan Darah Saya" href="/dashboard/permintaan" />
              <ul id="ringkas-permintaan" className="space-y-1.5 text-sm">
                {myRequests.map((r) => (
                  <li key={r.status} className="flex items-center justify-between">
                    <span className="text-muted">{STATUS_LABEL[r.status]}</span>
                    <span className="font-bold">{r._count._all}</span>
                  </li>
                ))}
                <li className="flex items-center justify-between border-t border-brand-100 pt-1.5 font-semibold"><span>Total</span><span>{requestTotal}</span></li>
              </ul>
            </section>
          )}
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-extrabold">Notifikasi {unread > 0 && <span className="ml-1 rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">{unread}</span>}</h2>
              {unread > 0 && (
                <form action={markNotificationsRead}><button className="text-xs font-semibold text-brand-600 hover:underline">Tandai dibaca</button></form>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-muted">Tidak ada notifikasi.</p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((n) => (
                  <li key={n.id} className="text-sm">
                    <div className={n.isRead ? "font-medium" : "font-bold"}>{n.title}</div>
                    {n.body && <div className="text-xs text-muted">{n.body}</div>}
                    <div className="text-[11px] text-muted">{timeAgo(n.createdAt)}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
