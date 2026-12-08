import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tentang Kami" };

const FAQ = [
  ["Siapa yang boleh mendonor?", "Umumnya usia 17–65 tahun, berat badan minimal 45 kg, dan dalam kondisi sehat. Pemeriksaan akhir dilakukan oleh petugas medis di lokasi donor."],
  ["Berapa sering boleh donor?", "Jarak antar donor darah lengkap minimal sekitar 3 bulan (90 hari)."],
  ["Apakah BloodConnect menggantikan PMI?", "Tidak. BloodConnect membantu mempertemukan pendonor dan pemohon; proses donor tetap dilakukan melalui PMI atau rumah sakit."],
];

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10">
      <section>
        <h1 className="text-3xl font-extrabold">Tentang BloodConnect</h1>
        <p className="mt-3 text-muted">
          BloodConnect adalah platform yang mempertemukan orang yang membutuhkan darah dengan pendonor di sekitarnya, serta menginformasikan kegiatan donor darah di Bandar Lampung.
        </p>
      </section>
      <section id="faq">
        <h2 className="text-xl font-extrabold">FAQ</h2>
        <dl className="mt-3 space-y-4">
          {FAQ.map(([q, a]) => (
            <div key={q} className="card p-4"><dt className="font-bold">{q}</dt><dd className="mt-1 text-sm text-muted">{a}</dd></div>
          ))}
        </dl>
      </section>
      <section id="kontak">
        <h2 className="text-xl font-extrabold">Kontak</h2>
        <p className="mt-2 text-sm text-muted">Isi dengan email/nomor resmi tim BloodConnect sebelum peluncuran.</p>
      </section>
      <section id="privasi">
        <h2 className="text-xl font-extrabold">Kebijakan Privasi</h2>
        <p className="mt-2 text-sm text-muted">
          Kami hanya menampilkan nama, golongan darah, dan kecamatan pendonor secara publik. Nomor kontak hanya terlihat oleh pengguna yang sudah masuk dan hanya jika pendonor menyatakan siap dihubungi. Lokasi pendonor disimpan sebagai titik perkiraan kecamatan, bukan alamat rumah. Teks ini adalah draf — sesuaikan dengan ketentuan hukum yang berlaku (UU PDP) sebelum peluncuran.
        </p>
      </section>
    </div>
  );
}
