import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { cancelRegistration, registerForEvent } from "@/app/actions";
import { BloodDrop, EventImage, Flash, Icon } from "@/components/ui";
import { dayOf, fmtTimeRange, monthShort } from "@/lib/format";

export const metadata: Metadata = { title: "Kegiatan Donor Darah" };
export const dynamic = "force-dynamic";

export default async function KegiatanPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; q?: string | string[]; tab?: string | string[] }> }) {
  const { ok, error, q: qParam, tab: tabParam } = await searchParams;
  // tab "selesai" = riwayat kegiatan (sudah berakhir atau ditutup Admin); selain itu = kegiatan mendatang
  const riwayat = (Array.isArray(tabParam) ? tabParam[0] : tabParam) === "selesai";
  // kata kunci pencarian: dirapikan dan dibatasi 80 karakter
  const q = (Array.isArray(qParam) ? qParam[0] : qParam)?.trim().replace(/\s+/g, " ").slice(0, 80) ?? "";
  // Tiap kata harus cocok (urutan bebas) di salah satu kolom. % _ \ diperlakukan sebagai huruf biasa, bukan karakter pengganti LIKE.
  const words = q ? q.split(" ").slice(0, 5).map((w) => w.replace(/[\\%_]/g, "\\$&")) : [];
  const FIELDS = ["title", "organizer", "locationName", "address", "city", "description"] as const;
  const user = await getCurrentUser();
  const events = await prisma.donationEvent.findMany({
    where: {
      ...(riwayat
        ? { OR: [{ status: "FINISHED" as const }, { status: "PUBLISHED" as const, endsAt: { lt: new Date() } }] }
        : { status: "PUBLISHED" as const, endsAt: { gte: new Date() } }),
      ...(words.length ? { AND: words.map((w) => ({ OR: FIELDS.map((f) => ({ [f]: { contains: w, mode: "insensitive" as const } })) })) } : {}),
    },
    orderBy: { startsAt: riwayat ? "desc" : "asc" },
    take: 21, // 1 lebih banyak untuk tahu apakah masih ada hasil lain
    include: {
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
      registrations: user ? { where: { userId: user.id, status: { not: "CANCELLED" } }, select: { id: true, status: true, ticket: { select: { checkedInAt: true } } } } : false,
    },
  });

  const more = events.length > 20;
  if (more) events.pop();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-100 to-brand-50 p-8">
        <BloodDrop className="absolute -right-6 top-1/2 h-56 -translate-y-1/2 opacity-30" />
        <div className="relative max-w-md">
          <h1 className="text-3xl font-extrabold text-brand-800">Kegiatan Donor Darah</h1>
          <p className="mt-2 text-sm text-muted">Berpartisipasi dalam kegiatan donor darah di berbagai lokasi di Bandar Lampung.</p>
        </div>
      </section>

      <nav aria-label="Jenis kegiatan" className="mt-6 flex gap-2">
        {[{ label: "Mendatang", href: "/kegiatan", on: !riwayat }, { label: "Sudah Selesai", href: "/kegiatan?tab=selesai", on: riwayat }].map((t) => (
          <Link key={t.label} href={t.href} aria-current={t.on ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${t.on ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`}>{t.label}</Link>
        ))}
      </nav>

      <form action="/kegiatan" method="get" role="search" className="mt-4 flex flex-col gap-2 sm:flex-row">
        {riwayat && <input type="hidden" name="tab" value="selesai" />}
        <label htmlFor="q" className="sr-only">Cari kegiatan donor darah</label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={80}
          placeholder="Cari nama kegiatan, penyelenggara, lokasi, atau kota..."
          className="input flex-1"
        />
        <button className="btn btn-primary"><Icon name="search" className="h-4 w-4" /> Cari</button>
        {q && <Link href={riwayat ? "/kegiatan?tab=selesai" : "/kegiatan"} className="btn btn-outline">Reset</Link>}
      </form>

      <h2 className="mb-4 mt-8 text-lg font-extrabold">
        {q ? `Hasil pencarian “${q}” (${more ? "20+" : events.length})` : riwayat ? "Kegiatan yang Sudah Selesai" : "Kegiatan Mendatang"}
      </h2>
      <Flash ok={ok} error={error} />

      {events.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">
          {q ? (
            <>
              Tidak ada kegiatan yang cocok dengan “{q}”.{" "}
              <Link href={riwayat ? "/kegiatan?tab=selesai" : "/kegiatan"} className="font-semibold text-brand-600 hover:underline">Lihat semua kegiatan</Link>
            </>
          ) : (
            riwayat ? "Belum ada kegiatan yang selesai." : "Belum ada kegiatan mendatang."
          )}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => {
            const myReg = (Array.isArray(e.registrations) ? e.registrations[0] : undefined) as
              | { id: string; status: string; ticket: { checkedInAt: Date | null } | null }
              | undefined;
            const registered = !!myReg;
            // setelah check-in / donor selesai, pendaftaran tidak bisa dibatalkan lagi
            const canCancel = !!myReg && myReg.status === "REGISTERED" && !myReg.ticket?.checkedInAt;
            const full = !!e.quota && e._count.registrations >= e.quota;
            return (
              <li key={e.id} className="card flex flex-col overflow-hidden">
                <Link href={`/kegiatan/${e.slug}`} aria-label={`Lihat detail ${e.title}`} className="block">
                  <EventImage src={e.imageUrl} alt={`Gambar kegiatan ${e.title}`} className="h-40 w-full" />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start gap-4">
                  <div className="shrink-0 rounded-xl bg-brand-600 px-3 py-2 text-center text-white">
                    <div className="text-2xl font-extrabold leading-none">{dayOf(e.startsAt)}</div>
                    <div className="text-xs font-semibold uppercase">{monthShort(e.startsAt)}</div>
                  </div>
                  <div>
                    <h3 className="font-extrabold leading-snug"><Link href={`/kegiatan/${e.slug}`} className="hover:text-brand-700 hover:underline">{e.title}</Link></h3>
                    {e.organizer && <p className="text-xs text-muted">{e.organizer}</p>}
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-sm text-muted"><Icon name="pin" className="h-4 w-4" /> {e.locationName}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Icon name="clock" className="h-4 w-4" /> {fmtTimeRange(e.startsAt, e.endsAt)}</p>
                {e.quota && <p className="mt-1 text-xs text-muted">{e._count.registrations} / {e.quota} peserta</p>}
                <div className="mt-auto pt-4">
                  {riwayat ? (
                    <Link href={`/kegiatan/${e.slug}`} className="btn btn-outline w-full">Selesai · Lihat detail</Link>
                  ) : !user ? (
                    <Link href="/masuk?next=/kegiatan" className="btn btn-outline w-full">Masuk untuk mendaftar</Link>
                  ) : user.role !== "USER" ? (
                    <p className="text-xs text-muted">Pendaftaran hanya untuk akun pendonor.</p>
                  ) : registered ? (
                    <>
                    <form action={cancelRegistration} className="flex items-center gap-2">
                      <input type="hidden" name="eventId" value={e.id} />
                      <span className="flex-1 text-sm font-semibold text-emerald-700">✓ Kamu terdaftar</span>
                      {canCancel && <button className="text-xs font-semibold text-muted underline hover:text-brand-700">Batalkan</button>}
                    </form>
                    <Link href={`/dashboard/tiket/${myReg!.id}`} className="btn btn-outline mt-2 w-full">Screening & Tiket</Link>
                    </>
                  ) : (
                    <form action={registerForEvent}>
                      <input type="hidden" name="eventId" value={e.id} />
                      <button disabled={full} className="btn btn-primary w-full">{full ? "Kuota penuh" : "Daftar Sekarang"}</button>
                    </form>
                  )}
                </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {more && <p className="mt-4 text-center text-xs text-muted">Menampilkan 20 kegiatan pertama. Tambahkan kata kunci agar hasilnya lebih spesifik.</p>}
    </div>
  );
}