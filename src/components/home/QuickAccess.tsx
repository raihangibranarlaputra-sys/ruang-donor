import Link from "next/link";
import { Icon } from "@/components/ui";

const ITEMS = [
  { href: "/jadi-pendonor", icon: "drop", title: "Donor Darah", text: "Daftarkan dirimu sebagai pendonor dan siap membantu kapan saja." },
  { href: "/kegiatan", icon: "calendar", title: "Kegiatan Donor", text: "Ikuti kegiatan donor darah yang diadakan di sekitarmu." },
  { href: "/dashboard/mandiri", icon: "qr", title: "Donor Mandiri", text: "Pilih lokasi dan tanggal sendiri, lalu datang tanpa menunggu ada kegiatan." },
  { href: "/tentang#faq", icon: "info", title: "Informasi Seputar Donor", text: "Pelajari syarat, manfaat, dan jawaban dari pertanyaan umum." },
];

export default function QuickAccess() {
  return (
    <section aria-label="Akses cepat" className="container-page relative z-10 -mt-20 sm:-mt-24 lg:-mt-28">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ITEMS.map((i) => (
          <li key={i.href} className="flex">
            <Link href={i.href} className="card card-hover group flex w-full flex-col p-6">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 transition duration-300 group-hover:scale-105 group-hover:bg-brand-600 group-hover:text-white">
                <Icon name={i.icon} className="h-7 w-7" />
              </span>
              <h3 className="mt-5 text-lg font-extrabold leading-snug text-ink">{i.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{i.text}</p>
              <span className="mt-5 flex items-center justify-between text-sm font-bold text-brand-600">
                Selengkapnya
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 transition duration-300 group-hover:translate-x-1 group-hover:bg-brand-600 group-hover:text-white">
                  <Icon name="arrow" className="h-4 w-4" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
