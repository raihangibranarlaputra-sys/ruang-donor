// Aturan dan pembantu tanggal untuk donor mandiri (datang sendiri ke UDD / rumah sakit).

/** Jarak minimal antar donor darah lengkap (aturan PMI): 60 hari. */
export const MIN_INTERVAL_DAYS = 60;
/** Jadwal hanya boleh dibuat sampai sekian hari ke depan. */
export const MAX_AHEAD_DAYS = 30;

const DAY_MS = 86_400_000;

/** Tanggal hari ini menurut WIB, bentuk "YYYY-MM-DD". */
export const todayWib = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);

/** "YYYY-MM-DD" yang benar-benar ada di kalender → Date (tengah malam UTC). Selain itu null. */
export function parseDay(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return null;
  return d;
}

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);
export const dayString = (d: Date) => d.toISOString().slice(0, 10);

/** Tanggal paling awal boleh donor lagi, atau null kalau belum pernah donor. */
export const nextEligibleDay = (last: Date | null): Date | null => (last ? addDays(last, MIN_INTERVAL_DAYS) : null);
