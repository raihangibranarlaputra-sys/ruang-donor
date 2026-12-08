import { randomBytes } from "crypto";

/** Token acak 192-bit. Tidak memuat data pribadi apa pun. */
export const newTicketToken = () => randomBytes(24).toString("base64url");

const PREFIX = "BC1:";
export const qrPayload = (token: string) => PREFIX + token;

/** Menerima isi QR (dengan/tanpa prefix) atau token ketikan manual. Mengembalikan null bila bentuknya salah. */
export function parseTicketToken(raw: string): string | null {
  const t = raw.trim().replace(/^BC1:/i, "");
  return /^[A-Za-z0-9_-]{20,64}$/.test(t) ? t : null;
}

export type TicketState = "REGISTERED" | "CHECKED_IN" | "EXPIRED" | "INVALID";

export const TICKET_LABEL: Record<TicketState, string> = {
  REGISTERED: "Terdaftar",
  CHECKED_IN: "Sudah check-in",
  EXPIRED: "Kedaluwarsa",
  INVALID: "Tidak valid",
};

const wibDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d); // YYYY-MM-DD

/**
 * Status tiket. Tiket hanya berlaku untuk kegiatan-nya sendiri, pada tanggal kegiatan (WIB), sampai kegiatan selesai.
 * - INVALID   : pendaftaran dibatalkan, kegiatan dibatalkan, atau belum hari-H
 * - CHECKED_IN: sudah dipakai (tidak boleh dipindai lagi)
 * - EXPIRED   : kegiatan sudah berakhir
 */
export function ticketState(
  ticket: { checkedInAt: Date | null },
  registration: { status: string },
  event: { status: string; startsAt: Date; endsAt: Date },
  now = new Date(),
): { state: TicketState; reason: string } {
  if (registration.status === "CANCELLED") return { state: "INVALID", reason: "Pendaftaran sudah dibatalkan." };
  if (event.status === "CANCELLED") return { state: "INVALID", reason: "Kegiatan dibatalkan." };
  if (ticket.checkedInAt) return { state: "CHECKED_IN", reason: "Tiket ini sudah dipakai check-in." };
  if (event.endsAt < now) return { state: "EXPIRED", reason: "Kegiatan sudah berakhir." };
  if (wibDay(now) < wibDay(event.startsAt)) return { state: "INVALID", reason: "Belum hari pelaksanaan kegiatan." };
  return { state: "REGISTERED", reason: "Tiket valid." };
}
