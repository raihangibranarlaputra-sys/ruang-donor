import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { cancelRegistration, registerForEvent } from "@/app/actions";
import { EventImage, Icon } from "@/components/ui";
import { fmtDate, fmtTimeRange } from "@/lib/format";

export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9][a-z0-9-]{0,120}$/;
const find = (slug: string) =>
  SLUG.test(slug)
    ? prisma.donationEvent.findUnique({
        where: { slug },
        include: { _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } } },
      })
    : null;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const ev = await find((await params).slug);
  return { title: ev && ev.status !== "DRAFT" ? ev.title : "Kegiatan Donor Darah" };
}

export default async function KegiatanDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [ev, user] = await Promise.all([find(slug), getCurrentUser()]);
  if (!ev || ev.status === "DRAFT") notFound();

  const reg = user
    ? await prisma.eventRegistration.findFirst({ where: { eventId: ev.id, userId: user.id, status: { not: "CANCELLED" } }, select: { id: true, status: true, ticket: { select: { checkedInAt: true } } } })
    : null;
  // setelah check-in / donor selesai, pendaftaran tidak bisa dibatalkan lagi
  const canCancel = !!reg && reg.status === "REGISTERED" && !reg.ticket?.checkedInAt;
  const open = ev.status === "PUBLISHED" && ev.endsAt >= new Date();
  const full = !!ev.quota && ev._count.registrations >= ev.quota;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/kegiatan" className="text-sm font-semibold text-brand-600 hover:underline">← Kembali ke daftar kegiatan</Link>
      <article className="card mt-4 overflow-hidden">
        <EventImage src={ev.imageUrl} alt={`Gambar kegiatan ${ev.title}`} className="h-56 w-full sm:h-72" dropClass="h-32" />
        <div className="space-y-4 p-6">
          <div>
            <h1 className="text-2xl font-extrabold leading-snug">{ev.title}</h1>
            {ev.organizer && <p className="text-sm text-muted">Penyelenggara: {ev.organizer}</p>}
          </div>
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-center gap-2"><Icon name="calendar" className="h-4 w-4 text-brand-600" /> {fmtDate(ev.startsAt)}</li>
            <li className="flex items-center gap-2"><Icon name="clock" className="h-4 w-4 text-brand-600" /> {fmtTimeRange(ev.startsAt, ev.endsAt)}</li>
            <li className="flex items-start gap-2"><Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> <span>{ev.locationName}{ev.address ? ` — ${ev.address}` : ""}</span></li>
            {ev.quota && <li className="flex items-center gap-2"><Icon name="users" className="h-4 w-4 text-brand-600" /> {ev._count.registrations} / {ev.quota} peserta</li>}
          </ul>
          {ev.description && <p className="whitespace-pre-line text-sm leading-relaxed">{ev.description}</p>}

          <div className="border-t border-brand-100 pt-4">
            {!open ? (
              <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-muted">
                {ev.status === "CANCELLED" ? "Kegiatan ini dibatalkan." : "Kegiatan ini sudah selesai."}
              </p>
            ) : !user ? (
              <Link href={`/masuk?next=/kegiatan/${ev.slug}`} className="btn btn-outline w-full sm:w-auto">Masuk untuk mendaftar</Link>
            ) : user.role !== "USER" ? (
              <p className="text-sm text-muted">Pendaftaran hanya untuk akun pendonor.</p>
            ) : reg ? (
              <div className="space-y-2">
                <form action={cancelRegistration} className="flex items-center gap-3">
                  <input type="hidden" name="eventId" value={ev.id} />
                  <span className="text-sm font-semibold text-emerald-700">✓ Kamu terdaftar</span>
                  {canCancel && <button className="text-xs font-semibold text-muted underline hover:text-brand-700">Batalkan</button>}
                </form>
                <Link href={`/dashboard/tiket/${reg.id}`} className="btn btn-outline">Screening & Tiket</Link>
              </div>
            ) : (
              <form action={registerForEvent}>
                <input type="hidden" name="eventId" value={ev.id} />
                <button disabled={full} className="btn btn-primary w-full sm:w-auto">{full ? "Kuota penuh" : "Daftar Sekarang"}</button>
              </form>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
