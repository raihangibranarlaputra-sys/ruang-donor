import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Tentang Kami" };

const FAQ = [
  ["Siapa yang boleh mendonor?", "Umumnya usia 17–65 tahun, berat badan minimal 45 kg, dan dalam kondisi sehat. Pemeriksaan akhir dilakukan oleh petugas medis di lokasi donor."],
  ["Berapa sering boleh donor?", "Jarak antar donor darah lengkap minimal sekitar 3 bulan (90 hari)."],
  ["Apakah Ruang Donor menggantikan PMI?", "Tidak. Ruang Donor membantu mempertemukan pendonor dan pemohon; proses donor tetap dilakukan melalui PMI atau rumah sakit."],
  ["Apa yang perlu disiapkan sebelum donor?", "Tidur cukup pada malam sebelumnya, makan makanan bergizi terutama yang kaya zat besi, dan perbanyak minum air putih."],
  ["Apa yang perlu diperhatikan setelah donor?", "Istirahat sekitar 10–15 menit, perbanyak minum, jangan melewatkan makan, dan hindari angkat beban atau aktivitas berat selama 24 jam. Jika pusing atau lemas, segera beri tahu petugas."],
];

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10">
      <section>
        <h1 className="text-3xl font-extrabold">Tentang Ruang Donor</h1>
        <p className="mt-3 text-muted">
          Ruang Donor adalah platform yang mempertemukan orang yang membutuhkan darah dengan pendonor di sekitarnya, serta menginformasikan kegiatan donor darah di Bandar Lampung.
        </p>
      </section>
      <section id="faq">
        <h2 className="text-xl font-extrabold">FAQ</h2>
        <p className="mt-1 text-sm text-muted">Daftar lengkap syarat dan mitos vs fakta ada di <Link href="/faq" className="font-semibold text-brand-700 underline">halaman FAQ Donor Darah</Link>.</p>
        <dl className="mt-3 space-y-4">
          {FAQ.map(([q, a]) => (
            <div key={q} className="card p-4"><dt className="font-bold">{q}</dt><dd className="mt-1 text-sm text-muted">{a}</dd></div>
          ))}
        </dl>
      </section>
      <section id="kontak">
        <h2 className="text-xl font-extrabold">Kontak</h2>
        <p className="mt-2 text-sm text-muted">Punya pertanyaan, saran, atau ingin bekerja sama? Hubungi tim Ruang Donor lewat email:</p>
        <a href="mailto:RuangDonor@ac.id" className="mt-3 inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-100">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden><path d="M3 6h18v12H3zM3 7l9 6 9-6" /></svg>
          RuangDonor@ac.id
        </a>
      </section>
      <section id="privasi">
        <h2 className="text-xl font-extrabold">Kebijakan Privasi</h2>
        <p className="mt-2 text-sm text-muted">
            Data pendonor tidak ditampilkan kepada pengunjung umum. Pengguna yang sudah masuk hanya dapat melihat nama dan kecamatan pendonor di leaderboard. Data akun, termasuk nomor HP, dikelola oleh Admin, dan Developer melihatnya saat memproses reset password. Jika kamu menawarkan bantuan pada permintaan darah, nomor HP-mu tidak dibagikan ke pemohon; petugas UDD hanya melihat nama dan golongan darahmu saat kamu datang. Surat permintaan darah yang diunggah pemohon berisi data pasien dan hanya dapat dibuka oleh pemohon, Admin, serta petugas UDD. Jawaban screening disimpan terenkripsi dan hanya dapat dibuka oleh Petugas Medis yang ditugaskan. Lokasi pendonor disimpan sebagai titik perkiraan kecamatan, bukan alamat rumah. Teks ini adalah draf — sesuaikan dengan ketentuan hukum yang berlaku (UU PDP) sebelum peluncuran.
        </p>
      </section>
    </div>
  );
}
