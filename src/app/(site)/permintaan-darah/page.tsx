import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { offerHelp } from "@/app/actions";
import { BloodBadge, BloodDrop, Flash, Icon, SectionHead, StatusBadge } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import { BLOOD_LABEL, BLOOD_ORDER, URGENCY_LABEL, isBloodType } from "@/lib/blood";

export const metadata: Metadata = { title: "Permintaan Darah" };
export const dynamic = "force-dynamic";

export default async function PermintaanDarahPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; gol?: string }> }) {
  const { ok, error, gol } = await searchParams;
  const bloodType = gol && isBloodType(gol) ? gol : undefined; // nilai lain di URL diabaikan
  const user = await getCurrentUser();
  const requests = await prisma.bloodRequest.findMany({
    where: { status: { in: ["PENDING", "APPROVED", "FULFILLED"] }, bloodType },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { hospital: { select: { name: true } }, responses: user ? { where: { donorId: user.id }, select: { id: true } } : false },
  });
  const now = Date.now();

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
          {user?.role === "USER" && <p className="mb-3 text-xs text-muted">Dengan menekan &quot;Saya bisa bantu&quot;, nama, golongan darah, dan nomor HP-mu dapat dilihat Admin untuk menghubungkanmu dengan pemohon.</p>}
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
                const alreadyOffered = Array.isArray(r.responses) && r.responses.length > 0;
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                    <BloodBadge type={r.bloodType} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{r.hospital.name}</div>
                      <div className="text-xs text-muted">
                        {r.unitsNeeded} kantong • {URGENCY_LABEL[r.urgency]} • {timeAgo(r.createdAt, now)}
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                    {user && user.role === "USER" && r.status !== "FULFILLED" && r.requesterId !== user.id && (
                      alreadyOffered ? (
                        <span className="text-xs font-semibold text-emerald-700">Kamu sudah menawarkan</span>
                      ) : (
                        <form action={offerHelp}>
                          <input type="hidden" name="requestId" value={r.id} />
                          <button className="rounded-full border border-brand-200 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">Saya bisa bantu</button>
                        </form>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
