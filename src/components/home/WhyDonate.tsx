import { Icon } from "@/components/ui";
import { MiniDrop, PlusMark } from "@/components/illustrations";

const BENEFITS = [
  { icon: "heart", title: "Menyelamatkan Nyawa", text: "Darah dibutuhkan pasien kecelakaan, operasi, persalinan, dan penyakit kronis. Satu donor bisa menjadi penentu." },
  { icon: "shield", title: "Menjaga Kesehatan", text: "Sebelum donor ada pemeriksaan sederhana seperti tekanan darah dan hemoglobin, sehingga kondisimu ikut terpantau." },
  { icon: "users", title: "Membantu Sesama", text: "Darah tidak bisa dibuat di pabrik. Kebutuhan pasien hanya bisa dipenuhi oleh kesediaan orang lain untuk berdonor." },
  { icon: "network", title: "Membangun Kepedulian Sosial", text: "Donor rutin menumbuhkan budaya saling peduli dan mengajak keluarga serta teman ikut berbagi." },
];

export default function WhyDonate() {
  return (
    <section aria-labelledby="mengapa" className="container-page mt-20">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow"><Icon name="info" className="h-3.5 w-3.5" /> Edukasi</span>
        <h2 id="mengapa" className="section-title mt-4">Mengapa Donor Darah Itu Penting?</h2>
        <p className="mt-3 text-muted">Empat alasan sederhana untuk mulai berdonor, dan mengapa kontribusimu sangat berarti.</p>
      </div>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFITS.map((b) => (
          <li key={b.title} className="flex">
            <article className="card card-hover group flex w-full flex-col overflow-hidden">
              <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-brand-50 via-brand-100/70 to-brand-50">
                <MiniDrop tone="pink" className="absolute left-5 top-4 h-9 w-7 opacity-80" />
                <PlusMark className="absolute bottom-4 right-6 h-5 w-5 text-brand-300" />
                <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/60" aria-hidden />
                <span className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full bg-white text-brand-600 shadow-[0_10px_24px_-10px_rgba(143,15,37,0.45)] ring-8 ring-white/50 transition duration-300 group-hover:scale-110 group-hover:bg-brand-600 group-hover:text-white">
                  <Icon name={b.icon} className="h-8 w-8" />
                </span>
              </div>
              <div className="flex-1 p-6">
                <h3 className="text-lg font-extrabold leading-snug text-ink">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.text}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
