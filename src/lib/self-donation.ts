// Aturan dan pembantu untuk donor mandiri (datang sendiri ke UDD / rumah sakit).
import { newTicketToken, type TicketState } from "@/lib/tickets";
import { DONOR_INTERVAL_DAYS } from "@/lib/blood";

/** Jarak minimal antar donor darah lengkap. Satu angka untuk seluruh web (dashboard, screening, FAQ, donor mandiri). */
export const MIN_INTERVAL_DAYS = DONOR_INTERVAL_DAYS;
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

/** Tanggal (kolom DATE) untuk tampilan, mis. "8 Desember 2026". */
export const fmtDay = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);

/** Tanggal paling awal boleh donor lagi, atau null kalau belum pernah donor. */
export const nextEligibleDay = (last: Date | null): Date | null => (last ? addDays(last, MIN_INTERVAL_DAYS) : null);

// ── QR donor mandiri ──
// Awalan "BM1:" membedakannya dari QR tiket kegiatan ("BC1:"), supaya salah pindai langsung ketahuan.
/** Token acak 192-bit, tanpa data pribadi. */
export const newMandiriToken = newTicketToken;
const PREFIX = "BM1:";
export const mandiriQrPayload = (token: string) => PREFIX + token;

/** Menerima isi QR (dengan/tanpa awalan) atau kode ketikan manual. Null bila bentuknya salah. */
export function parseMandiriToken(raw: string): string | null {
  const t = raw.trim().replace(/^BM1:/i, "");
  return /^[A-Za-z0-9_-]{20,64}$/.test(t) ? t : null;
}

/**
 * Apakah jadwal ini boleh didaftarkan Staff SEKARANG? Dipakai pemindai (lookup) dan aksi pendaftaran,
 * jadi aturannya selalu sama. Jadwal hanya berlaku pada tanggalnya (WIB).
 */
export function checkinState(
  sd: { status: string; plannedFor: Date; queueNumber: number | null },
  lastDonation: Date | null,
  now = new Date(),
): { state: TicketState; reason: string } {
  const today = parseDay(todayWib(now))!;
  if (sd.status === "CANCELLED") return { state: "INVALID", reason: "Jadwal ini sudah dibatalkan pendonor." };
  if (sd.status === "COMPLETED") return { state: "INVALID", reason: "Donor untuk jadwal ini sudah selesai." };
  if (sd.status === "DEFERRED") return { state: "INVALID", reason: "Donor untuk jadwal ini ditunda oleh petugas medis." };
  if (sd.status === "CHECKED_IN") return { state: "CHECKED_IN", reason: `Sudah didaftarkan${sd.queueNumber ? `, nomor antrian ${sd.queueNumber}` : ""}.` };
  if (sd.plannedFor > today) return { state: "INVALID", reason: `Belum hari H. Jadwalnya ${fmtDay(sd.plannedFor)}.` };
  if (sd.plannedFor < today) return { state: "EXPIRED", reason: "Tanggal jadwal sudah lewat. Pendonor perlu membuat jadwal baru." };
  const next = nextEligibleDay(lastDonation);
  if (next && today < next) return { state: "INVALID", reason: `Donor terakhir belum ${MIN_INTERVAL_DAYS} hari (paling cepat ${fmtDay(next)}).` };
  return { state: "REGISTERED", reason: "Jadwal valid. Lanjutkan pendaftaran." };
}
