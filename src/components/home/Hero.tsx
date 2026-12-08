import Link from "next/link";
import { Icon } from "@/components/ui";
import { HeroArt } from "@/components/illustrations";

const POINTS = ["Pencarian gratis dan terbuka", "Kontak pendonor hanya untuk pengguna terdaftar", "Lokasi hanya perkiraan kecamatan"];

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-brand-50/70 to-brand-50">
      <div className="pointer-events-none absolute inset-0 opacity-[0.55] [background-image:radial-gradient(rgba(143,15,37,0.13)_1px,transparent_1.2px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)]" aria-hidden />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-200/50 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-brand-100 blur-3xl" aria-hidden />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-white" aria-hidden />
      <div className="container-page relative grid items-center gap-10 pb-28 pt-10 sm:pb-32 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:pb-36 lg:pt-16">
        <div className="anim-rise text-center lg:text-left">
          <span className="eyebrow"><Icon name="heart" className="h-3.5 w-3.5" /> Setetes Darah, Sejuta Harapan</span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
            Satu Langkah Kecil,
            <span className="mt-1 block text-brand-600">Bisa Menyelamatkan Nyawa</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg lg:mx-0">
            BloodConnect mempertemukan pendonor darah dengan orang yang sedang membutuhkan. Temukan pendonor di sekitarmu atau daftarkan dirimu untuk membantu sesama.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link href="/cari-donor" className="btn btn-primary btn-lg">
              <Icon name="search" className="h-5 w-5" /> Cari Pendonor
            </Link>
            <Link href="/jadi-pendonor" className="btn btn-outline btn-lg">
              <Icon name="drop" className="h-5 w-5" /> Jadi Pendonor
            </Link>
          </div>
          <ul className="mt-8 flex flex-col items-center gap-2.5 text-sm font-medium text-ink/80 lg:items-start">
            {POINTS.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-600"><Icon name="check" className="h-3 w-3" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="anim-rise [animation-delay:150ms]">
          <HeroArt />
        </div>
      </div>
    </section>
  );
}
