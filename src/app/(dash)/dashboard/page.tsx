import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { markNotificationsRead } from "@/app/actions";
import { BloodBadge, Icon, SectionHead, Stat } from "@/components/ui";
import { DONOR_INTERVAL_DAYS } from "@/lib/blood";
import { todayWib } from "@/lib/self-donation";
import { fmtDate, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  // awal tahun menurut WIB, bukan zona waktu server
  const yearStart = new Date(`${todayWib().slice(0, 4)}-01-01T00:00:00+07:00`);

  const [profile, notifications, tips] = await Promise.all([
    prisma.donorProfile.findUnique({ where: { userId: user.id } }),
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

  const lastDate = profile?.lastDonationDate ?? recent[0]?.donatedAt ?? null;
  const days = lastDate ? Math.floor((Date.now() - new Date(lastDate).getTime()) / 86400000) : null;
  const wait = days === null ? 0 : Math.max(0, DONOR_INTERVAL_DAYS - days);
  const statusText = !profile ? "Belum terdaftar" : !profile.isAvailable ? "Nonaktif" : wait > 0 ? `${wait} hari lagi` : "Siap donor";
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold">Halo, {user.name}!</h1>
        <p className="text-sm text-muted">Terima kasih sudah menjadi bagian dari Ruang Donor.</p>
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
              <ul className="mt-3 space-y-3">
                {tips.map((t) => (
                  <li key={t.id}>
                    <h3 className="text-sm font-bold">{t.title}</h3>
                    <p className="mt-0.5 text-sm text-ink/80">{t.body}</p>
                  </li>
                ))}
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
