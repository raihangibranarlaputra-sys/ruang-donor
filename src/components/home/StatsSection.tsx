import { Icon } from "@/components/ui";
import { nf } from "@/lib/format";

export type HomeStats = { donors: number; donations: number; events: number; recipients: number };

export default function StatsSection({ stats }: { stats: HomeStats }) {
  const items = [
    { icon: "users", value: stats.donors, label: "Pendonor Terdaftar", note: "profil pendonor di BloodConnect" },
    { icon: "drop", value: stats.donations, label: "Donasi Terkumpul", note: "donor yang telah selesai dan tercatat" },
    { icon: "calendar", value: stats.events, label: "Kegiatan Donor", note: "kegiatan terjadwal, berlangsung, dan selesai" },
    { icon: "heart", value: stats.recipients, label: "Penerima Bantuan", note: "permintaan darah yang sudah terpenuhi" },
  ];
  return (
    <section aria-labelledby="statistik" className="mt-20 bg-gradient-to-b from-brand-50 to-white py-16">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Dampak Bersama</span>
          <h2 id="statistik" className="section-title mt-4">BloodConnect dalam Angka</h2>
          <p className="mt-3 text-muted">Angka berikut dibaca langsung dari data BloodConnect dan selalu diperbarui.</p>
        </div>
        <dl className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((s) => (
            <div key={s.label} className="card card-hover relative overflow-hidden p-6">
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-600/30">
                <Icon name={s.icon} className="h-6 w-6" />
              </span>
              <dd className="mt-5 text-4xl font-extrabold tracking-tight text-ink tabular-nums">{nf(s.value)}</dd>
              <dt className="mt-1 font-bold text-ink">{s.label}</dt>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.note}</p>
              <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand-50" aria-hidden />
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
