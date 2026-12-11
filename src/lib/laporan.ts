import { prisma } from "@/lib/prisma";
import { BLOOD_LABEL, BLOOD_ORDER } from "@/lib/blood";
import type { BloodType } from "@prisma/client";

export const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export type Laporan = {
  year: number;
  /** matriks[bulan 0..11][golongan] = jumlah donor selesai */
  matriks: Record<BloodType, number>[];
  perBulan: number[];
  perGolongan: Record<BloodType, number>;
  total: number;
  kantong: number;
};

const kosong = () => Object.fromEntries(BLOOD_ORDER.map((b) => [b, 0])) as Record<BloodType, number>;

export const tahunSekarang = () =>
  Number(new Intl.DateTimeFormat("en-CA", { year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()));

/** Tahun yang tersedia (terbaru dulu), dihitung menurut WIB. */
export async function tahunTersedia(): Promise<number[]> {
  const rows = await prisma.$queryRaw<{ y: number }[]>`
    SELECT MIN(EXTRACT(YEAR FROM donated_at AT TIME ZONE 'Asia/Jakarta')::int) AS y FROM donations WHERE status = 'COMPLETED'`;
  const now = tahunSekarang();
  const first = Math.min(now, rows[0]?.y ?? now);
  return Array.from({ length: now - first + 1 }, (_, i) => now - i);
}

/** Donor selesai per bulan x golongan darah pada satu tahun (WIB). */
export async function ambilLaporan(year: number): Promise<Laporan> {
  const rows = await prisma.$queryRaw<{ m: number; bt: BloodType; n: number; u: number }[]>`
    SELECT EXTRACT(MONTH FROM d.donated_at AT TIME ZONE 'Asia/Jakarta')::int AS m,
           p.blood_type::text AS bt, COUNT(*)::int AS n, COALESCE(SUM(d.units), 0)::int AS u
    FROM donations d JOIN donor_profiles p ON p.id = d.donor_id
    WHERE d.status = 'COMPLETED'
      AND EXTRACT(YEAR FROM d.donated_at AT TIME ZONE 'Asia/Jakarta')::int = ${year}
    GROUP BY 1, 2`;
  const matriks = Array.from({ length: 12 }, kosong);
  const perGolongan = kosong();
  let kantong = 0;
  for (const r of rows) {
    if (!matriks[r.m - 1] || !(r.bt in perGolongan)) continue;
    matriks[r.m - 1]![r.bt] += r.n;
    perGolongan[r.bt] += r.n;
    kantong += r.u;
  }
  const perBulan = matriks.map((m) => BLOOD_ORDER.reduce((s, b) => s + m[b], 0));
  return { year, matriks, perBulan, perGolongan, total: perBulan.reduce((s, n) => s + n, 0), kantong };
}

export const labelGolongan = (b: BloodType) => BLOOD_LABEL[b];
