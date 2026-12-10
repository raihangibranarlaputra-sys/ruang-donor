import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/auth";
import { hit } from "@/lib/ratelimit";
import { BLOOD_LABEL } from "@/lib/blood";
import { TICKET_LABEL, type TicketState } from "@/lib/tickets";
import { checkinState, parseMandiriToken } from "@/lib/self-donation";

const schema = z.object({ token: z.string().min(1).max(200) });

const reply = (state: TicketState, reason: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ state, label: TICKET_LABEL[state], reason, ...extra });

/**
 * Pemindaian QR donor mandiri oleh Staff (hanya MELIHAT; pendaftaran lewat halaman daftar).
 * Dicek di BACKEND: peran harus STAFF. Yang dikembalikan hanya informasi minimum:
 * status, nama, lokasi, dan golongan darah. Tidak ada data kesehatan lain.
 */
export async function POST(req: Request) {
  const auth = await authorizeApi("STAFF");
  if ("error" in auth) return auth.error;
  const staff = auth.user;

  if (!hit(`mscan:${staff.id}`, 300, 10 * 60 * 1000).ok) return NextResponse.json({ error: "Terlalu banyak pemindaian. Tunggu sebentar." }, { status: 429 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });

  const token = parseMandiriToken(parsed.data.token);
  if (!token) return reply("INVALID", "Yang dipindai bukan QR donor mandiri. Pindai QR di halaman Donor Mandiri milik pendonor.");

  const sd = await prisma.selfDonation.findUnique({
    where: { qrToken: token },
    select: {
      id: true, status: true, plannedFor: true, queueNumber: true,
      hospital: { select: { name: true } },
      request: { select: { bloodType: true } },
      user: { select: { name: true, donorProfile: { select: { bloodType: true, lastDonationDate: true } } } },
    },
  });
  if (!sd) return reply("INVALID", "Kode tidak ditemukan di sistem. Mungkin QR lama, atau jadwalnya sudah dihapus.");

  const { state, reason } = checkinState(sd, sd.user.donorProfile?.lastDonationDate ?? null);
  const bt = sd.user.donorProfile?.bloodType;
  const extra: Record<string, unknown> = {
    participant: sd.user.name,
    detail: `${sd.hospital.name}${bt ? ` • Gol. darah ${BLOOD_LABEL[bt]}` : ""}${sd.request ? ` • Untuk permintaan darah ${BLOOD_LABEL[sd.request.bloodType]}` : ""}`,
  };
  if (state === "REGISTERED") { extra.nextHref = `/staff/mandiri/daftar/${sd.id}`; extra.nextLabel = "Lanjut ke pendaftaran"; }
  if (state === "CHECKED_IN") { extra.nextHref = `/staff/mandiri/struk/${sd.id}`; extra.nextLabel = "Lihat / cetak struk"; }
  return reply(state, reason, extra);
}
