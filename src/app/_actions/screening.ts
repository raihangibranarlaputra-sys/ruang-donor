"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { encryptText } from "@/lib/crypto";
import { go, str } from "@/lib/form";
import { newTicketToken } from "@/lib/tickets";
import { parseScreeningForm } from "@/lib/screening";

/**
 * Pengguna mengisi screening untuk kegiatan yang ia ikuti.
 * - Jawaban langsung DIENKRIPSI sebelum masuk database; tidak ditulis ke log mana pun.
 * - Setelah tersimpan, sistem membuat tiket QR (token acak, tanpa data pribadi).
 * - Tidak ada audit log untuk isi/identitas screening.
 */
export async function submitScreening(fd: FormData) {
  const me = await requireUser();
  const regId = z.string().uuid().safeParse(str(fd, "registrationId"));
  if (!regId.success) go("/dashboard/tiket", "error", "Pendaftaran tidak ditemukan.");
  const back = `/dashboard/tiket/${regId.data}`;

  if (me.role !== "USER" && me.role !== "ADMIN") go("/dashboard/tiket", "error", "Akun petugas tidak mengisi screening.");

  const reg = await prisma.eventRegistration.findFirst({
    where: { id: regId.data, userId: me.id },
    include: { event: { select: { status: true, endsAt: true } }, ticket: { select: { id: true, checkedInAt: true } }, screening: { select: { id: true, status: true } } },
  });
  if (!reg || reg.status === "CANCELLED") go("/dashboard/tiket", "error", "Pendaftaran tidak ditemukan atau sudah dibatalkan.");
  if (reg!.event.status !== "PUBLISHED" || reg!.event.endsAt < new Date()) go(back, "error", "Kegiatan ini sudah tidak aktif.");
  if (reg!.ticket?.checkedInAt || reg!.screening?.status === "REVIEWED") go(back, "error", "Screening tidak bisa diubah lagi setelah check-in atau setelah ditinjau petugas medis.");

  const profile = await prisma.donorProfile.findUnique({ where: { userId: me.id }, select: { gender: true } });
  if (!profile) go("/dashboard/profil", "error", "Lengkapi profil pendonor dulu sebelum mengisi screening.");

  const parsed = parseScreeningForm(fd, profile!.gender);
  if (!parsed.ok) go(back, "error", parsed.error);
  const form = parsed as Extract<typeof parsed, { ok: true }>;

  const answersEnc = encryptText(JSON.stringify(form.data), regId.data!);
  const status = form.needsMedical ? "NEEDS_MEDICAL" : "SUBMITTED";

  await prisma.$transaction([
    prisma.screeningSubmission.upsert({
      where: { registrationId: regId.data! },
      create: { registrationId: regId.data!, userId: me.id, eventId: reg!.eventId, status, answersEnc },
      update: { status, answersEnc, submittedAt: new Date() },
    }),
    ...(reg!.ticket
      ? []
      : [prisma.ticket.create({ data: { registrationId: regId.data!, token: newTicketToken() } })]),
  ]);
  go(back, "ok", "Screening terkirim. Tiket QR kamu sudah siap — tunjukkan ke Staff di lokasi.");
}
