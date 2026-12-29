"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireMedic, requireStaff } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { BLOOD_LABEL } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { isHandoverKeyOf } from "@/lib/files";
import { readImage } from "@/lib/storage";
import { MIN_INTERVAL_DAYS, addDays, parseDay, todayWib } from "@/lib/self-donation";
import { UDD_NAME } from "@/lib/udd";

const BACK = "/admin/permintaan";

/** Dipakai untuk membatalkan transaksi dengan pesan yang aman ditampilkan ke Admin. */
class Stop extends Error {}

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

/**
 * Staff UDD mencatat darah sudah diserahkan ke pemohon: hanya setelah Medis menyatakan "Darah siap diambil".
 * Wajib: nama yang mengambil, dua pemeriksaan (surat asli cocok, identitas diperiksa), dan foto serah terima.
 * Fotonya privat: hanya Admin yang bisa membukanya.
 */
export async function handoverRequest(fd: FormData) {
  const staff = await requireStaff();
  const back = "/staff/serah-terima";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(back, "error", "Permintaan tidak ditemukan.");

  const name = str(fd, "collectorName");
  if (!/^\p{L}[\p{L}\s.'-]{1,119}$/u.test(name)) go(back, "error", "Isi nama yang mengambil darah (huruf saja, 2 sampai 120 karakter).");
  if (fd.get("checkLetter") !== "on" || fd.get("checkId") !== "on") go(back, "error", "Centang dulu: surat asli sudah dicocokkan dan identitas pengambil sudah diperiksa.");
  const note = str(fd, "note");
  if (note.length > 300) go(back, "error", "Catatan paling banyak 300 karakter.");

  const key = str(fd, "handoverKey");
  if (!key) go(back, "error", "Foto serah terima wajib diunggah. Tunggu sampai muncul tulisan berhasil diunggah.");
  if (!isHandoverKeyOf(staff.id, key) || !(await readImage(key))) go(back, "error", "Foto serah terima tidak valid. Unggah ulang fotonya.");

  const req = await prisma.bloodRequest.findUnique({ where: { id: id.data! }, select: { id: true, requesterId: true } });
  if (!req) go(back, "error", "Permintaan tidak ditemukan.");
  const r = req!;

  try {
    await prisma.$transaction(async (tx) => {
      // status diperiksa di query yang sama: dua petugas bersamaan tidak bisa sama-sama mencatat penyerahan
      const claim = await tx.bloodRequest.updateMany({
        where: { id: r.id, status: "READY" },
        data: { status: "COLLECTED", collectedAt: new Date(), collectedById: staff.id, collectorName: name, handoverKey: key, handoverNote: note || null },
      });
      if (claim.count === 0) throw new Stop("Permintaan ini belum berstatus Darah siap diambil, atau penyerahannya sudah dicatat.");
      await tx.notification.create({
        data: {
          userId: r.requesterId, type: "BLOOD_REQUEST", title: "Darah sudah diambil",
          body: `Penyerahan darah untuk permintaanmu di ${UDD_NAME} sudah dicatat. Semoga pasien lekas pulih.`,
          link: "/dashboard/permintaan",
        },
      });
      await tx.auditLog.create({ data: auditData(staff.id, "REQUEST_COLLECTED", "blood_requests", r.id, { from: "READY", to: "COLLECTED" }) });
    });
  } catch (e) {
    if (e instanceof Stop) go(back, "error", e.message);
    throw e;
  }

  revalidatePath("/staff", "layout");
  revalidatePath("/medis", "layout");
  revalidatePath("/admin", "layout");
  go(back, "ok", "Penyerahan darah dicatat dan pemohon diberi tahu.");
}
