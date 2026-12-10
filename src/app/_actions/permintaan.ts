"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireMedic, requireStaff } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { BLOOD_LABEL } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { MIN_INTERVAL_DAYS, addDays, fmtDay, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";
import { UDD_NAME } from "@/lib/udd";

const BACK = "/admin/permintaan";

/** Dipakai untuk membatalkan transaksi dengan pesan yang aman ditampilkan ke Admin. */
class Stop extends Error {}

/**
 * Admin menandai satu penawar sudah benar-benar donor untuk sebuah permintaan darah.
 * Efeknya: baris donasi dibuat (riwayat, leaderboard, badge ikut terbarui), donor terakhir pendonor diperbarui,
 * kantong terpenuhi bertambah satu, dan bila kantong sudah penuh status permintaan otomatis jadi Terpenuhi.
 */
export async function markRequestDonated(fd: FormData) {
  const admin = await requireAdmin();
  const responseId = z.string().uuid().safeParse(str(fd, "responseId"));
  if (!responseId.success) go(BACK, "error", "Penawaran tidak ditemukan.");

  const resp = await prisma.bloodRequestResponse.findUnique({
    where: { id: responseId.data! },
    select: {
      id: true, status: true, donorId: true,
      donor: { select: { donorProfile: { select: { id: true, lastDonationDate: true } } } },
      request: { select: { id: true, requesterId: true, status: true, unitsNeeded: true, hospitalId: true, hospital: { select: { name: true } } } },
    },
  });
  if (!resp) go(BACK, "error", "Penawaran tidak ditemukan.");
  const r = resp!;
  if (r.status === "COMPLETED") go(BACK, "error", "Penawar ini sudah ditandai donor.");
  if (r.request.status !== "APPROVED") go(BACK, "error", "Permintaan harus berstatus Disetujui dulu sebelum donor dicatat.");
  const profile = r.donor.donorProfile;
  if (!profile) go(BACK, "error", "Penawar belum melengkapi profil pendonor.");

  const now = new Date();
  const next = nextEligibleDay(profile!.lastDonationDate);
  if (next && parseDay(todayWib(now))! < next) go(BACK, "error", `Donor terakhir penawar belum ${MIN_INTERVAL_DAYS} hari (paling cepat ${fmtDay(next)}).`);

  let fulfilled = false;
  try {
    fulfilled = await prisma.$transaction(async (tx) => {
      // ambil satu "kursi" kantong lebih dulu: dua Admin menekan bersamaan tidak bisa melebihi jumlah yang diminta
      const slot = await tx.bloodRequest.updateMany({
        where: { id: r.request.id, status: "APPROVED", unitsFilled: { lt: r.request.unitsNeeded } },
        data: { unitsFilled: { increment: 1 } },
      });
      if (slot.count === 0) throw new Stop("Kantong untuk permintaan ini sudah terpenuhi atau statusnya berubah.");
      const claim = await tx.bloodRequestResponse.updateMany({
        where: { id: r.id, status: { in: ["OFFERED", "ACCEPTED"] } },
        data: { status: "COMPLETED" },
      });
      if (claim.count === 0) throw new Stop("Penawar ini sudah ditandai donor.");

      const donation = await tx.donation.create({
        data: { donorId: profile!.id, hospitalId: r.request.hospitalId, requestId: r.request.id, verifiedById: admin.id, donatedAt: now, units: 1, status: "COMPLETED" },
      });
      await tx.donorProfile.update({ where: { id: profile!.id }, data: { lastDonationDate: now } });
      await tx.notification.create({
        data: { userId: r.donorId, type: "DONATION", title: "Terima kasih sudah donor", body: `Donormu untuk permintaan di ${r.request.hospital.name} sudah dicatat. Riwayat dan badge sudah diperbarui.`, link: "/dashboard/pencapaian" },
      });
      await tx.auditLog.create({ data: auditData(admin.id, "REQUEST_DONATION", "donations", donation.id, { requestId: r.request.id, responseId: r.id }) });

      // kantong penuh: status permintaan otomatis Terpenuhi dan pemohon diberi tahu
      const cur = await tx.bloodRequest.findUniqueOrThrow({ where: { id: r.request.id }, select: { unitsFilled: true, unitsNeeded: true } });
      if (cur.unitsFilled >= cur.unitsNeeded) {
        const done = await tx.bloodRequest.updateMany({ where: { id: r.request.id, status: "APPROVED" }, data: { status: "FULFILLED" } });
        if (done.count > 0) {
          await tx.notification.create({
            data: { userId: r.request.requesterId, type: "BLOOD_REQUEST", title: "Permintaan darah terpenuhi", body: `Semua ${cur.unitsNeeded} kantong untuk permintaanmu di ${r.request.hospital.name} sudah terpenuhi.`, link: "/dashboard/permintaan" },
          });
          await tx.auditLog.create({ data: auditData(admin.id, "REQUEST_STATUS", "blood_requests", r.request.id, { from: "APPROVED", to: "FULFILLED" }) });
          return true;
        }
      }
      return false;
    });
  } catch (e) {
    if (e instanceof Stop) go(BACK, "error", e.message);
    throw e;
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/permintaan-darah");
  revalidatePath("/", "layout");
  go(BACK, "ok", fulfilled ? "Donor dicatat. Semua kantong terpenuhi, status permintaan jadi Terpenuhi." : "Donor dicatat. Kantong terpenuhi bertambah satu.");
}

/**
 * Admin menyetujui permintaan yang suratnya sudah diperiksa.
 * Efeknya: status jadi Disetujui, pemohon mendapat langkah berikutnya (ambil sampel pasien, bawa ke UDD),
 * dan pendonor yang cocok diberi notifikasi: golongan darah sama, siap dihubungi, dan sudah lewat 60 hari sejak donor terakhir.
 */
export async function approveRequest(fd: FormData) {
  const admin = await requireAdmin();
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(BACK, "error", "Permintaan tidak ditemukan.");

  const req = await prisma.bloodRequest.findUnique({
    where: { id: id.data! },
    select: { id: true, requesterId: true, bloodType: true, unitsNeeded: true, neededBy: true, status: true },
  });
  if (!req) go(BACK, "error", "Permintaan tidak ditemukan.");
  const r = req!;
  if (r.status !== "PENDING") go(BACK, "error", "Permintaan ini sudah diproses.");

  const cutoff = addDays(parseDay(todayWib())!, -MIN_INTERVAL_DAYS);
  const donors = await prisma.donorProfile.findMany({
    where: {
      bloodType: r.bloodType,
      isAvailable: true,
      userId: { not: r.requesterId },
      user: { status: "ACTIVE", role: "USER" },
      OR: [{ lastDonationDate: null }, { lastDonationDate: { lte: cutoff } }],
    },
    select: { userId: true },
  });

  const blood = BLOOD_LABEL[r.bloodType];
  const deadline = r.neededBy ? ` Dibutuhkan sebelum ${fmtDate(r.neededBy)}.` : "";
  try {
    await prisma.$transaction(async (tx) => {
      // status diperiksa di query yang sama, jadi dua Admin menekan bersamaan tidak mengirim notifikasi ganda
      const claimed = await tx.bloodRequest.updateMany({ where: { id: r.id, status: "PENDING" }, data: { status: "APPROVED" } });
      if (claimed.count === 0) throw new Stop("Permintaan ini sudah diproses.");

      await tx.notification.create({
        data: {
          userId: r.requesterId, type: "BLOOD_REQUEST", title: "Permintaan darah disetujui",
          body: `Berkas permintaan darahmu sudah diverifikasi dan disetujui. Langkah berikutnya: minta perawat atau lab rumah sakit mengambil sampel darah pasien, lalu bawa sampel itu bersama surat permintaan asli ke ${UDD_NAME}. Petugas UDD akan mencatat penerimaan sampelmu.`,
          link: "/dashboard/permintaan",
        },
      });
      if (donors.length > 0) {
        await tx.notification.createMany({
          data: donors.map((d) => ({
            userId: d.userId, type: "BLOOD_REQUEST" as const, title: `Ada yang membutuhkan darah ${blood}`,
            body: `${r.unitsNeeded} kantong darah ${blood} dibutuhkan di ${UDD_NAME}.${deadline} Kalau kamu bisa membantu, pilih tanggal donormu di halaman Permintaan Darah.`,
            link: "/permintaan-darah",
          })),
        });
      }
      await tx.auditLog.create({ data: auditData(admin.id, "REQUEST_APPROVE", "blood_requests", r.id, { notified: donors.length }) });
    });
  } catch (e) {
    if (e instanceof Stop) go(BACK, "error", e.message);
    throw e;
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/permintaan-darah");
  revalidatePath("/", "layout");
  go(BACK, "ok", `Permintaan disetujui dan diumumkan. ${donors.length} pendonor yang cocok diberi tahu.`);
}

/** Admin menolak permintaan yang masih Pending (surat tidak jelas atau tidak sah). Alasan opsional dikirim ke pemohon. */
export async function rejectRequest(fd: FormData) {
  const admin = await requireAdmin();
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(BACK, "error", "Permintaan tidak ditemukan.");
  const reason = z.string().max(300, "Alasan maksimal 300 karakter.").safeParse(str(fd, "reason"));
  if (!reason.success) go(BACK, "error", reason.error.issues[0]!.message);
  const why = reason.data ?? "";

  const req = await prisma.bloodRequest.findUnique({ where: { id: id.data! }, select: { id: true, requesterId: true } });
  if (!req) go(BACK, "error", "Permintaan tidak ditemukan.");
  const r = req!;

  try {
    await prisma.$transaction(async (tx) => {
      const claimed = await tx.bloodRequest.updateMany({ where: { id: r.id, status: "PENDING" }, data: { status: "REJECTED" } });
      if (claimed.count === 0) throw new Stop("Permintaan ini sudah diproses.");
      await tx.notification.create({
        data: {
          userId: r.requesterId, type: "BLOOD_REQUEST", title: "Permintaan darah ditolak",
          body: `Berkas permintaan darahmu belum bisa disetujui.${why ? ` Alasan: ${why}` : ""} Kamu bisa membuat permintaan baru dengan surat yang jelas.`,
          link: "/dashboard/permintaan",
        },
      });
      await tx.auditLog.create({ data: auditData(admin.id, "REQUEST_REJECT", "blood_requests", r.id, { hasReason: why.length > 0 }) });
    });
  } catch (e) {
    if (e instanceof Stop) go(BACK, "error", e.message);
    throw e;
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/permintaan-darah");
  go(BACK, "ok", "Permintaan ditolak dan pemohon diberi tahu.");
}

/** Staff UDD mencatat sampel darah pasien yang dibawa pemohon. Pemohon diberi tahu. */
export async function receiveSample(fd: FormData) {
  const staff = await requireStaff();
  const back = "/staff/sampel";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(back, "error", "Permintaan tidak ditemukan.");
  const req = await prisma.bloodRequest.findUnique({ where: { id: id.data! }, select: { id: true, requesterId: true } });
  if (!req) go(back, "error", "Permintaan tidak ditemukan.");
  const r = req!;

  try {
    await prisma.$transaction(async (tx) => {
      // hanya permintaan yang sudah disetujui dan sampelnya belum tercatat; dua petugas bersamaan tidak bisa sama-sama lolos
      const claim = await tx.bloodRequest.updateMany({
        where: { id: r.id, status: { in: ["APPROVED", "FULFILLED"] }, sampleReceivedAt: null },
        data: { sampleReceivedAt: new Date(), sampleReceivedById: staff.id },
      });
      if (claim.count === 0) throw new Stop("Sampel untuk permintaan ini sudah dicatat, atau permintaannya belum disetujui.");
      await tx.notification.create({
        data: {
          userId: r.requesterId, type: "BLOOD_REQUEST", title: "Sampel darah diterima",
          body: `Petugas ${UDD_NAME} sudah menerima sampel darah pasien. Kami akan mengabarimu saat darah siap diambil.`,
          link: "/dashboard/permintaan",
        },
      });
      await tx.auditLog.create({ data: auditData(staff.id, "REQUEST_SAMPLE_RECEIVED", "blood_requests", r.id) });
    });
  } catch (e) {
    if (e instanceof Stop) go(back, "error", e.message);
    throw e;
  }

  revalidatePath("/staff", "layout");
  revalidatePath("/medis", "layout");
  revalidatePath("/admin", "layout");
  go(back, "ok", "Sampel dicatat dan pemohon diberi tahu.");
}

/** Medis UDD menyatakan darah siap diambil: hanya setelah sampel diterima DAN kantong terpenuhi. */
export async function markBloodReady(fd: FormData) {
  const medic = await requireMedic();
  const back = "/medis/permintaan";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(back, "error", "Permintaan tidak ditemukan.");
  const req = await prisma.bloodRequest.findUnique({ where: { id: id.data! }, select: { id: true, requesterId: true } });
  if (!req) go(back, "error", "Permintaan tidak ditemukan.");
  const r = req!;

  try {
    await prisma.$transaction(async (tx) => {
      const claim = await tx.bloodRequest.updateMany({
        where: { id: r.id, status: "FULFILLED", sampleReceivedAt: { not: null } },
        data: { status: "READY", readyAt: new Date(), readyById: medic.id },
      });
      if (claim.count === 0) throw new Stop("Darah baru bisa dinyatakan siap setelah sampel diterima dan semua kantong terpenuhi.");
      await tx.notification.create({
        data: {
          userId: r.requesterId, type: "BLOOD_REQUEST", title: "Darah siap diambil",
          body: `Darah untuk permintaanmu sudah siap diambil di ${UDD_NAME}. Bawa surat permintaan dari rumah sakit.`,
          link: "/dashboard/permintaan",
        },
      });
      await tx.auditLog.create({ data: auditData(medic.id, "REQUEST_STATUS", "blood_requests", r.id, { from: "FULFILLED", to: "READY" }) });
    });
  } catch (e) {
    if (e instanceof Stop) go(back, "error", e.message);
    throw e;
  }

  revalidatePath("/medis", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/permintaan-darah");
  go(back, "ok", "Darah dinyatakan siap diambil dan pemohon diberi tahu.");
}
