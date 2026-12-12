// Fungsi hitung murni untuk statistik pertumbuhan pendonor (tanpa database, mudah dites).

export const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Satu baris hasil query: jumlah (n) pada bulan (m) tahun (y). */
export type Row = { y: number; m: number; n: number };

/** Tahun dan bulan sekarang menurut WIB, bukan zona waktu server. */
export function sekarangWib(d = new Date()): [number, number] {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "numeric", timeZone: "Asia/Jakarta" }).format(d).split("-").map(Number) as [number, number];
  return [y, m];
}

/** Jumlah per bulan untuk satu tahun. `upTo` membatasi bulan yang ditampilkan (bulan yang belum terjadi disembunyikan). */
export const perBulan = (rows: Row[], year: number, upTo = 12) =>
  BULAN.slice(0, upTo).map((label, i) => ({ label, value: rows.find((r) => r.y === year && r.m === i + 1)?.n ?? 0 }));

/** Jumlah seluruh bulan pada satu tahun. */
export const perTahun = (rows: Row[], year: number) => rows.filter((r) => r.y === year).reduce((s, r) => s + r.n, 0);

/** Daftar tahun dari tahun sekarang mundur sampai tahun paling awal yang punya data (terbaru dulu). */
export function daftarTahun(now: number, ...tahunData: number[]): number[] {
  const first = Math.min(now, ...tahunData);
  return Array.from({ length: now - first + 1 }, (_, i) => now - i);
}

/** Selisih persen terhadap tahun lalu. Kosong jika tahun lalu 0 (tidak ada pembanding). */
export const persen = (a: number, b: number) => (b === 0 ? "" : `${a >= b ? "+" : "−"}${Math.round((Math.abs(a - b) / b) * 100)}%`);

/** Sel CSV. Awalan = + - @ diberi tanda ' agar tidak dibaca Excel sebagai rumus. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
