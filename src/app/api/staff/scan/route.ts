import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { hit } from "@/lib/ratelimit";
import { parseTicketToken, TICKET_LABEL, ticketState, type TicketState } from "@/lib/tickets";

const schema = z.object({
  eventId: z.string().uuid(),
  token: z.string().min(1).max(200),
  action: z.enum(["lookup", "checkin"]),
});

const reply = (state: TicketState, reason: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ state, label: TICKET_LABEL[state], reason, ...extra });

/**
 * Pemindaian tiket oleh Staff. Dicek di BACKEND:
 *  - peran harus STAFF (Admin/Developer/Petugas Medis/Pengguna ditolak),
 *  - Staff harus ditugaskan ke kegiatan tersebut,
 *  - tiket harus milik kegiatan itu, berlaku pada tanggalnya, dan belum dipakai.
 * Yang dikembalikan hanya informasi minimum: status, nama peserta, nama kegiatan. Tidak ada data screening/kesehatan.
 */
export async function POST(req: Request) {
  const auth = await authorizeApi("STAFF");
  if ("error" in auth) return auth.error;
  const staff = auth.user;

  if (!hit(`scan:${staff.id}`, 300, 10 * 60 * 1000).ok) return NextResponse.json({ error: "Terlalu banyak pemindaian. Tunggu sebentar." }, { status: 429 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  const { eventId, action } = parsed.data;

  const assigned = await prisma.eventAssignment.findUnique({ where: { eventId_userId: { eventId, userId: staff.id } }, select: { id: true } });
  if (!assigned) return NextResponse.json({ error: "Kamu tidak ditugaskan di kegiatan ini." }, { status: 403 });

  const token = parseTicketToken(parsed.data.token);
  if (!token) return reply("INVALID", "Yang dipindai bukan QR tiket BloodConnect. Pindai QR di halaman tiket peserta.");

  const ticket = await prisma.ticket.findUnique({
    where: { token },
    select: {
      id: true, checkedInAt: true,
      registration: { select: { status: true, eventId: true, user: { select: { name: true } }, event: { select: { title: true, status: true, startsAt: true, endsAt: true } } } },
    },
  });
  // Nama peserta TIDAK pernah dibocorkan pada tiket yang bukan milik kegiatan ini.
  if (!ticket) return reply("INVALID", "Kode tiket tidak ditemukan di sistem. Mungkin tiket lama, atau berasal dari data yang sudah dihapus.");
  if (ticket.registration.eventId !== eventId) {
    // Tiket asli tetapi milik kegiatan lain. Judul kegiatan (informasi publik) hanya ditunjukkan bila Staff ini juga ditugaskan di sana,
    // supaya ia bisa langsung pindah ke pemindai yang benar.
    const other = await prisma.eventAssignment.findUnique({
      where: { eventId_userId: { eventId: ticket.registration.eventId, userId: staff.id } },
      select: { event: { select: { title: true } } },
    });
    if (other) return reply("INVALID", `Tiket ini asli, tetapi untuk kegiatan "${other.event.title}", bukan kegiatan ini.`, { otherEventId: ticket.registration.eventId });
    return reply("INVALID", "Tiket ini asli, tetapi untuk kegiatan lain yang belum ditugaskan ke akunmu. Minta Admin menugaskanmu di kegiatan itu (menu Kelola Petugas), lalu pindai lagi.");
  }

  const { state, reason } = ticketState(ticket, ticket.registration, ticket.registration.event);
  const info = { participant: ticket.registration.user.name, event: ticket.registration.event.title, checkedInAt: ticket.checkedInAt };

  if (action === "lookup" || state !== "REGISTERED") return reply(state, reason, info);

  // check-in atomik: hanya satu pemindaian yang berhasil bila ada dua perangkat memindai bersamaan
  const now = new Date();
  const done = await prisma.ticket.updateMany({ where: { id: ticket.id, checkedInAt: null }, data: { checkedInAt: now, checkedInById: staff.id } });
  if (done.count !== 1) return reply("CHECKED_IN", "Tiket ini sudah dipakai check-in.", { ...info, checkedInAt: now });

  await prisma.auditLog.create({ data: auditData(staff.id, "TICKET_CHECKIN", "tickets", ticket.id, { eventId }) });
  // Check-in BUKAN donor selesai: tidak ada penambahan donasi di sini.
  return reply("CHECKED_IN", "Check-in berhasil. Arahkan peserta ke petugas medis.", { ...info, checkedInAt: now, justCheckedIn: true });
}
