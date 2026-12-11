import Link from "next/link";
import { EventImage, Icon } from "@/components/ui";
import { dayOf, fmtTimeRange, monthShort } from "@/lib/format";

export type NextEventData = {
  slug: string; title: string; imageUrl: string | null; startsAt: Date; endsAt: Date;
  locationName: string; description: string | null; organizer: string | null;
} | null;

export default function NextEvent({ event }: { event: NextEventData }) {
  return (
    <section aria-labelledby="kegiatan-terdekat" className="container-page mt-4">
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <span className="eyebrow"><Icon name="calendar" className="h-3.5 w-3.5" /> Kegiatan</span>
          <h2 id="kegiatan-terdekat" className="section-title mt-3">Kegiatan Donor Terdekat</h2>
        </div>
        <Link href="/kegiatan" className="shrink-0 text-sm font-bold text-brand-600 hover:underline">Lihat Semua →</Link>
      </div>

      {event ? (
        <article className="card card-hover grid overflow-hidden md:grid-cols-[1.05fr_1fr]">
          <Link href={`/kegiatan/${event.slug}`} aria-label={`Lihat detail ${event.title}`} className="block">
            <EventImage src={event.imageUrl} alt={`Gambar kegiatan ${event.title}`} className="h-56 w-full md:h-full md:min-h-[280px]" dropClass="h-32">
              <div className="absolute left-4 top-4 rounded-xl bg-surface px-3.5 py-2 text-center shadow-lg">
                <div className="text-2xl font-extrabold leading-none text-brand-600">{dayOf(event.startsAt)}</div>
                <div className="mt-0.5 text-xs font-bold uppercase text-muted">{monthShort(event.startsAt)}</div>
              </div>
            </EventImage>
          </Link>
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Segera hadir</span>
            <h3 className="mt-2 text-xl font-extrabold leading-snug text-ink sm:text-2xl">
              <Link href={`/kegiatan/${event.slug}`} className="hover:text-brand-600">{event.title}</Link>
            </h3>
            {event.organizer && <p className="mt-1 text-sm text-muted">{event.organizer}</p>}
            <ul className="mt-4 space-y-2 text-sm text-ink/80">
              <li className="flex items-start gap-2"><Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {event.locationName}</li>
              <li className="flex items-center gap-2"><Icon name="clock" className="h-4 w-4 shrink-0 text-brand-600" /> {fmtTimeRange(event.startsAt, event.endsAt)}</li>
            </ul>
            {event.description && <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted">{event.description}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/kegiatan/${event.slug}`} className="btn btn-primary">Lihat Detail &amp; Daftar <Icon name="arrow" className="h-4 w-4" /></Link>
              <Link href="/kegiatan" className="btn btn-outline">Semua Kegiatan</Link>
            </div>
          </div>
        </article>
      ) : (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon name="calendar" className="h-7 w-7" /></span>
          <p className="font-bold text-ink">Belum ada kegiatan donor yang dijadwalkan.</p>
          <p className="text-sm text-muted">Kegiatan baru akan muncul di sini begitu dipublikasikan.</p>
        </div>
      )}
    </section>
  );
}
