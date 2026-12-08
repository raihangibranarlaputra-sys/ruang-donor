"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { encryptText } from "@/lib/crypto";
import { go, str } from "@/lib/form";

/** Muat screening yang BOLEH disentuh petugas medis ini: kegiatan yang ditugaskan + peserta sudah check-in. */
async function loadAllowed(submissionId: string, medicId: string) {
  const sub = await prisma.screeningSubmission.findUnique({
    where: { id: submissionId },
    select: {
      id: true, registrationId: true, eventId: true, userId: true, status: true, outcome: true,
      registration: { select: { ticket: { select: { checkedInAt: true } }, donation: { select: { id: true } } } },
    },
  });
  if (!sub) return null;
  const assigned = await prisma.eventAssignment.findUnique({ where: { eventId_userId: { eventId: sub.eventId, userId: medicId } }, select: { id: true } });
  if (!assigned || !sub.registration.ticket?.checkedInAt) return null;
  return sub;
}

export async function reviewScreening(fd: FormData) {
  const medic = await requireMedic();
  const id = z.string().uuid().safeParse(str(fd, "id"));
  const outcome = z.enum(["ELIGIBLE", "DEFERRED"]).safeParse(str(fd, "outcome"));
  if (!id.success) go("/medis", "error", "Data tidak ditemukan.");
  const back = `/medis/screening/${id.data}`;
  if (!outcome.success) go(back, "error", "Pilih hasil tinjauan: layak donor atau ditunda.");
  const sub = await loadAllowed(id.data!, medic.id);
  if (!sub) go("/medis", "error", "Tidak punya izin untuk data ini.");
  if (sub!.registration.donation) go(back, "error", "Donor sudah dinyatakan selesai; hasil tinjauan tidak bisa diubah.");

  const note = str(fd, "note").slice(0, 300);
  await prisma.screeningSubmission.update({
    where: { id: sub!.id },
    data: {
      status: "REVIEWED", outcome: outcome.data!, reviewedById: medic.id, reviewedAt: new Date(),
      reviewNoteEnc: note ? encryptText(note, sub!.registrationId) : null,
    },
  });
  // audit: hanya hasil, TANPA catatan/jawaban
  await prisma.auditLog.create({ data: auditData(medic.id, "SCREENING_REVIEWED", "screening_submissions", sub!.id, { outcome: outcome.data }) });
  revalidatePath("/medis", "layout");
  go(back, "ok", "Hasil tinjauan disimpan.");
}

/**
 * Donor SELESAI — hanya petugas medis, setelah check-in dan tinjauan "layak".
 * Inilah satu-satunya jalur yang menambah riwayat donor, jumlah donasi, leaderboard, dan badge.
 * (Scan QR / check-in oleh Staff TIDAK menambah donasi.)
 */
export async function completeDonation(fd: FormData) {
  const medic = await requireMedic();
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go("/medis", "error", "Data tidak ditemukan.");
  const back = `/medis/screening/${id.data}`;
  const sub = await loadAllowed(id.data!, medic.id);
  if (!sub) go("/medis", "error", "Tidak punya izin untuk data ini.");
  if (sub!.status !== "REVIEWED" || sub!.outcome !== "ELIGIBLE") go(back, "error", "Donor hanya bisa diselesaikan setelah ditinjau dan dinyatakan layak.");
  if (sub!.registration.donation) go(back, "error", "Donor ini sudah tercatat selesai.");

  const [profile, event] = await Promise.all([
    prisma.donorProfile.findUnique({ where: { userId: sub!.userId }, select: { id: true } }),
    prisma.donationEvent.findUnique({ where: { id: sub!.eventId }, select: { title: true, status: true } }),
  ]);
  if (!profile) go(back, "error", "Profil pendonor tidak ditemukan.");
  if (!event || event!.status === "CANCELLED") go(back, "error", "Kegiatan dibatalkan.");

  try {
    await prisma.$transaction([
      prisma.donation.create({
        data: {
          donorId: profile!.id, eventId: sub!.eventId, registrationId: sub!.registrationId, verifiedById: medic.id,
          donatedAt: new Date(), units: 1, status: "COMPLETED",
        },
      }),
      prisma.donorProfile.update({ where: { id: profile!.id }, data: { lastDonationDate: new Date() } }),
      prisma.eventRegistration.update({ where: { id: sub!.registrationId }, data: { status: "ATTENDED" } }),
      prisma.notification.create({
        data: { userId: sub!.userId, type: "DONATION", title: "Donor darahmu selesai", body: `Terima kasih sudah donor di ${event!.title}. Riwayat dan badge sudah diperbarui.`, link: "/dashboard/pencapaian" },
      }),
      prisma.auditLog.create({ data: auditData(medic.id, "DONATION_COMPLETED", "donations", null, { eventId: sub!.eventId }) }),
    ]);
  } catch (e) {
    // registration_id unik: penekanan ganda tombol tidak menambah donasi dua kali
    if (typeof e === "object" && e && "code" in e && (e as { code: string }).code === "P2002") go(back, "error", "Donor ini sudah tercatat selesai.");
    throw e;
  }
  revalidatePath("/medis", "layout");
  revalidatePath("/", "layout");
  go(back, "ok", "Donor dinyatakan selesai. Riwayat, leaderboard, dan badge pendonor sudah diperbarui.");
}
