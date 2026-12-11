import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Avatar, Icon, Stat } from "@/components/ui";
import { fileUrl } from "@/lib/files";
import { BADGES, badgeProgress } from "@/lib/badges";
import { nf } from "@/lib/format";

export const metadata: Metadata = { title: "Pencapaian" };
export const dynamic = "force-dynamic";

export default async function PencapaianPage() {
  const me = await requireUser();
  const mine = await prisma.donorProfile.findUnique({ where: { userId: me.id }, select: { id: true } });

  // Hanya donor yang SELESAI dan diverifikasi petugas medis (status COMPLETED) yang dihitung.
  const grouped = await prisma.donation.groupBy({
    by: ["donorId"], where: { status: "COMPLETED" }, _count: { _all: true },
    orderBy: { _count: { donorId: "desc" } }, take: 500,
  });
  const myCount = grouped.find((g) => g.donorId === mine?.id)?._count._all ?? 0;
  const myRank = mine && myCount > 0 ? grouped.filter((g) => g._count._all > myCount).length + 1 : null;

  const top = grouped.slice(0, 10);
  const profiles = await prisma.donorProfile.findMany({
    where: { id: { in: top.map((t) => t.donorId) } },
    select: { id: true, district: true, user: { select: { name: true, avatarUrl: true } } },
  });
  const { earned, next, toNext } = badgeProgress(myCount);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold">Pencapaian</h1>
        <p className="text-sm text-muted">Dihitung dari donor yang sudah selesai dan diverifikasi petugas medis. Check-in saja belum dihitung.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat icon={<Icon name="drop" />} value={nf(myCount)} label="Donor Selesai" />
        <Stat icon={<Icon name="award" />} value={nf(earned.length)} label="Badge Diraih" />
        <Stat icon={<Icon name="chart" />} value={myRank ? `#${myRank}` : "—"} label="Peringkat" />
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-extrabold">Badge</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((b) => {
            const got = myCount >= b.min;
            return (
              <li key={b.name} className={`rounded-xl border p-4 ${got ? "border-brand-200 bg-brand-50" : "border-zinc-200 bg-zinc-50 opacity-70"}`}>
                <div className="flex items-center gap-2 font-bold"><Icon name="award" className={`h-5 w-5 ${got ? "text-brand-600" : "text-zinc-400"}`} /> {b.name}</div>
                <p className="mt-1 text-xs text-muted">{b.desc}</p>
                <p className="mt-1 text-xs font-semibold">{got ? "Diraih ✓" : `Butuh ${b.min} donor`}</p>
              </li>
            );
          })}
        </ul>
        {next && <p className="mt-3 text-sm text-muted">Tinggal {toNext} donor lagi untuk badge <span className="font-semibold text-ink">{next.name}</span>.</p>}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-extrabold">Leaderboard Pendonor</h2>
        {top.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Belum ada donor yang selesai.</p>
        ) : (
          <ol className="divide-y divide-brand-100">
            {top.map((t, i) => {
              const p = profiles.find((x) => x.id === t.donorId);
              const isMe = t.donorId === mine?.id;
              return (
                <li key={t.donorId} className={`flex items-center gap-3 py-2.5 text-sm ${isMe ? "font-bold text-brand-700" : ""}`}>
                  <span className="w-7 text-center font-extrabold">{i + 1}</span>
                  <Avatar name={p?.user.name ?? "Pendonor"} url={fileUrl(p?.user.avatarUrl)} size={28} />
                  <span className="flex-1 truncate">{p?.user.name ?? "Pendonor"}{isMe && " (kamu)"} <span className="text-xs font-normal text-muted">{p?.district ?? ""}</span></span>
                  <span>{t._count._all} donor</span>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
