import { prisma } from "@/lib/prisma";
import { daftarTahun, sekarangWib, type Row } from "@/lib/statistik-hitung";

/** Bulan dan tahun dihitung menurut WIB, bukan zona waktu server. */
const donasiPerBulan = () => prisma.$queryRaw<Row[]>`
  SELECT EXTRACT(YEAR FROM donated_at AT TIME ZONE 'Asia/Jakarta')::int AS y,
         EXTRACT(MONTH FROM donated_at AT TIME ZONE 'Asia/Jakarta')::int AS m, COUNT(*)::int AS n
  FROM donations WHERE status = 'COMPLETED' GROUP BY 1, 2`;
const pendonorBaruPerBulan = () => prisma.$queryRaw<Row[]>`
  SELECT EXTRACT(YEAR FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS y,
         EXTRACT(MONTH FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS m, COUNT(*)::int AS n
  FROM donor_profiles GROUP BY 1, 2`;

/** Data statistik pertumbuhan pendonor, dipakai halaman Admin dan ekspor. `tahun` di luar daftar dianggap tahun sekarang. */
export async function ambilStatistik(tahun?: string | null) {
  const [donasi, baru, totalDonor] = await Promise.all([donasiPerBulan(), pendonorBaruPerBulan(), prisma.donorProfile.count()]);
  const [now, nowMonth] = sekarangWib();
  const years = daftarTahun(now, ...donasi.map((r) => r.y), ...baru.map((r) => r.y)); // terbaru dulu
  const picked = Number(tahun);
  const year = years.includes(picked) ? picked : now;
  const upTo = year === now ? nowMonth : 12;
  return { donasi, baru, totalDonor, now, years, year, upTo };
}
