import type { Metadata } from "next";
import Link from "next/link";
import { DONOR_INTERVAL_DAYS } from "@/lib/blood";

export const metadata: Metadata = {
  title: "FAQ Donor Darah",
  description: "Syarat donor darah, persiapan, dan mitos vs fakta seputar donor darah.",
};

type QA = { q: string; a: string };

const SYARAT: QA[] = [
  { q: "Siapa yang boleh mendonorkan darah?", a: "Umumnya orang sehat berusia 17–65 tahun dengan berat badan minimal 45 kg. Pemeriksaan akhir tetap dilakukan petugas medis di lokasi donor, jadi keputusan boleh atau tidaknya ada di mereka." },
  { q: "Pemeriksaan apa saja sebelum donor?", a: "Petugas menanyakan riwayat kesehatan (screening), lalu memeriksa tekanan darah, denyut nadi, suhu tubuh, dan kadar hemoglobin. Di Ruang Donor, screening bisa kamu isi lebih dulu saat mendaftar kegiatan." },
  { q: `Berapa sering boleh donor?`, a: `Jarak minimal antar donor darah lengkap adalah ${DONOR_INTERVAL_DAYS} hari (sekitar 3 bulan). Dashboard-mu menampilkan hitung mundur menuju tanggal boleh donor lagi.` },
  { q: "Kapan saya sebaiknya menunda donor?", a: "Tunda dulu bila sedang demam, flu, atau batuk pilek, kurang tidur, baru minum antibiotik, baru dicabut gigi, atau baru bertato/tindik. Lama tunda berbeda-beda, jadi tanyakan ke petugas medis." },
  { q: "Apakah pengidap penyakit tertentu tidak boleh donor?", a: "Kondisi seperti anemia, tekanan darah yang tidak terkendali, penyakit jantung, dan infeksi tertentu bisa membuat seseorang tidak dapat donor. Bila ragu, jujurlah saat screening dan konsultasikan ke petugas medis atau dokter." },
];

const PERSIAPAN: QA[] = [
  { q: "Apa yang perlu disiapkan sebelum donor?", a: "Tidur cukup malam sebelumnya, makan makanan bergizi (terutama yang kaya zat besi) beberapa jam sebelum donor, dan perbanyak minum air putih. Bawa kartu identitas dan tiket atau QR dari Ruang Donor." },
  { q: "Apa yang perlu dihindari sebelum donor?", a: "Hindari begadang, rokok, dan makanan sangat berlemak sesaat sebelum donor. Jangan datang dalam keadaan perut kosong." },
  { q: "Apa yang perlu diperhatikan setelah donor?", a: "Istirahat sekitar 10–15 menit, perbanyak minum, jangan lewatkan makan, dan hindari angkat beban atau aktivitas berat selama 24 jam. Bila pusing atau lemas, segera duduk atau berbaring dan beri tahu petugas." },
  { q: "Berapa lama proses donor?", a: "Pengambilan darah sendiri sekitar 10–15 menit. Dengan pendaftaran dan pemeriksaan, total waktunya biasanya sekitar 30–60 menit." },
];

const MITOS: { mitos: string; fakta: string }[] = [
  { mitos: "Donor darah bikin tubuh lemas dan sakit.", fakta: "Orang sehat yang memenuhi syarat umumnya tidak terganggu aktivitasnya. Tubuh mengganti cairan dalam hitungan jam dan sel darah dalam beberapa minggu. Rasa pusing ringan kadang muncul, biasanya karena kurang makan atau minum." },
  { mitos: "Donor darah itu menyakitkan.", fakta: "Yang terasa hanya sedikit sakit saat jarum masuk, seperti cubitan. Selama pengambilan darah, hampir tidak ada rasa sakit." },
  { mitos: "Donor darah bisa menularkan penyakit ke pendonor.", fakta: "Jarum dan kantong darah steril dan sekali pakai, jadi pendonor tidak berisiko tertular lewat proses donor." },
  { mitos: "Orang bertubuh kurus tidak boleh donor.", fakta: "Yang menentukan adalah berat badan (minimal 45 kg), kadar hemoglobin, dan kesehatan, bukan kurus atau gemuknya penampilan." },
  { mitos: "Donor darah bikin gemuk atau malah kurus.", fakta: "Donor darah tidak mengubah berat badan secara berarti. Jangan jadikan donor sebagai cara menurunkan atau menaikkan berat badan." },
  { mitos: "Vegetarian tidak boleh donor.", fakta: "Vegetarian boleh donor selama sehat dan hemoglobinnya cukup. Pastikan asupan zat besi tercukupi dari kacang-kacangan, sayuran hijau, dan sumber lainnya." },
  { mitos: "Darah yang didonorkan hilang selamanya dan sulit tergantikan.", fakta: "Tubuh membentuk darah baru terus-menerus. Cairan plasma pulih dalam waktu singkat dan sel darah merah dalam beberapa minggu. Karena itu ada jeda minimal antar donor." },
  { mitos: "Perempuan tidak boleh donor.", fakta: "Perempuan boleh donor selama memenuhi syarat, termasuk hemoglobin yang cukup. Petugas akan memeriksa kondisinya, misalnya saat sedang haid, hamil, atau menyusui." },
  { mitos: "Donor darah rutin membuat ketergantungan atau melemahkan tubuh.", fakta: "Donor sesuai jarak yang dianjurkan aman. Banyak pendonor rutin yang sehat dan aktif bertahun-tahun." },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10">
      <header>
        <h1 className="text-3xl font-extrabold">FAQ Donor Darah</h1>
        <p className="mt-3 text-muted">Syarat, persiapan, dan mitos vs fakta seputar donor darah. Informasi ini bersifat umum dan tidak menggantikan pemeriksaan petugas medis.</p>
        <nav aria-label="Lompat ke bagian" className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
          <a href="#syarat" className="rounded-full border border-brand-200 px-3 py-1 text-brand-700 hover:bg-brand-50">Syarat</a>
          <a href="#persiapan" className="rounded-full border border-brand-200 px-3 py-1 text-brand-700 hover:bg-brand-50">Persiapan &amp; Setelah Donor</a>
          <a href="#mitos" className="rounded-full border border-brand-200 px-3 py-1 text-brand-700 hover:bg-brand-50">Mitos vs Fakta</a>
        </nav>
      </header>

      <Section id="syarat" title="Syarat Donor Darah" items={SYARAT} />
      <Section id="persiapan" title="Persiapan dan Setelah Donor" items={PERSIAPAN} />

      <section id="mitos" className="scroll-mt-24">
        <h2 className="text-xl font-extrabold">Mitos vs Fakta</h2>
        <ul className="mt-3 space-y-3">
          {MITOS.map((m) => (
            <li key={m.mitos} className="card p-4">
              <p className="text-sm"><span className="mr-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">MITOS</span><span className="font-semibold">{m.mitos}</span></p>
              <p className="mt-2 text-sm text-muted"><span className="mr-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">FAKTA</span>{m.fakta}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl bg-gradient-to-r from-brand-100 to-brand-50 p-5">
        <h2 className="font-extrabold">Sudah siap donor?</h2>
        <p className="mt-1 text-sm text-muted">Lihat kegiatan donor terdekat atau daftar sebagai pendonor.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/kegiatan" className="btn btn-primary">Lihat Kegiatan</Link>
          <Link href="/jadi-pendonor" className="btn btn-outline">Jadi Pendonor</Link>
        </div>
      </section>
    </div>
  );
}

function Section({ id, title, items }: { id: string; title: string; items: QA[] }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-extrabold">{title}</h2>
      <div className="mt-3 space-y-2">
        {items.map((it) => (
          <details key={it.q} className="card group p-4 open:border-brand-200">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold marker:content-none [&::-webkit-details-marker]:hidden">
              {it.q}
              <span aria-hidden className="shrink-0 text-brand-600 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-muted">{it.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
