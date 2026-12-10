"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMedic, requireRole, requireStaff } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { UDD_NAME } from "@/lib/udd";
import { MAX_AHEAD_DAYS, MIN_INTERVAL_DAYS, addDays, checkinState, fmtDay, newMandiriToken, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";

const BACK = "/dashboard/mandiri";
const isUniqueViolation = (e: unknown) => typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";

function refresh() {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/staff", "layout");
  revalidatePath("/medis", "layout");
}

/** Pendonor membuat jadwal donor mandiri: pilih fasilitas dan tanggal. QR dibuat otomatis. */
export async function bookSelfDonation(fd: FormData) {
  const user = await requireRole("USER");
  const hospitalId = z.string().uuid().safeParse(str(fd, "hospitalId"));
  if (!hospitalId.success) go(BACK, "error", "Pilih lokasi donor dulu.");
  const day = parseDay(str(fd, "plannedFor"));
  if (!day) go(BACK, "error", "Tanggal tidak valid.");

  const today = parseDay(todayWib())!;
  if (day! < today) go(BACK, "error", "Tanggal tidak boleh sebelum hari ini.");
  if (day! > addDays(today, MAX_AHEAD_DAYS)) go(BACK, "error", `Jadwal maksimal ${MAX_AHEAD_DAYS} hari ke depan.`);

  const profile = await prisma.donorProfile.findUnique({ where: { userId: user.id }, select: { lastDonationDate: true } });
  if (!profile) go("/dashboard/profil", "error", "Lengkapi profil pendonor dulu sebelum membuat jadwal.");
  const next = nextEligibleDay(profile!.lastDonationDate);
  if (next && day! < next) go(BACK, "error", `Donor terakhirmu belum ${MIN_INTERVAL_DAYS} hari. Paling cepat boleh donor lagi ${fmtDay(next)}.`);

  const hospital = await prisma.hospital.findUnique({ where: { id: hospitalId.data! }, select: { id: true, name: true } });
  if (!hospital) go(BACK, "error", "Lokasi donor tidak ditemukan.");

  // satu jadwal aktif per orang (jadwal yang tanggalnya sudah lewat tidak dihitung).
  // Kunci per pengguna: dua klik "Buat Jadwal" bersamaan tidak bisa sama-sama lolos pengecekan ini.
  const created = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
    const active = await tx.selfDonation.count({ where: { userId: user.id, status: { in: ["SCHEDULED", "CHECKED_IN"] }, plannedFor: { gte: today } } });
    if (active > 0) return null;
    return tx.selfDonation.create({ data: { userId: user.id, hospitalId: hospital!.id, plannedFor: day!, qrToken: newMandiriToken() } });
  });
  if (!created) go(BACK, "error", "Kamu masih punya jadwal aktif. Batalkan dulu kalau mau mengganti.");
  await prisma.auditLog.create({ data: auditData(user.id, "SELF_DONATION_BOOKED", "self_donations", created!.id, { hospitalId: hospital!.id }) });
  refresh();
  go(BACK, "ok", `Jadwal dibuat: ${hospital!.name}, ${fmtDay(day!)}. Tunjukkan QR di bawah ke petugas saat datang.`);
}

/**
 * Pendonor menawarkan bantuan untuk permintaan darah yang sudah disetujui: pilih tanggal, lalu jadwal dibuat di
 * UDD PMI Provinsi Lampung (terhubung ke permintaan itu) dan QR terbit, sama seperti donor mandiri.
 */
export async function offerForRequest(fd: FormData) {
  const user = await requireRole("USER");
  const back = "/permintaan-darah";
  const requestId = z.string().uuid().safeParse(str(fd, "requestId"));
  if (!requestId.success) go(back, "error", "Permintaan darah tidak ditemukan.");
  const day = parseDay(str(fd, "plannedFor"));
  if (!day) go(back, "error", "Tanggal tidak valid.");

  const found = await prisma.bloodRequest.findUnique({
    where: { id: requestId.data! },
    select: { id: true, requesterId: true, bloodType: true, status: true, neededBy: true },
  });
  if (!found || found.status !== "APPROVED") go(back, "error", "Permintaan darah ini sudah tidak membutuhkan bantuan.");
  const req = found!;
  if (req.requesterId === user.id) go(back, "error", "Kamu tidak bisa menawarkan bantuan untuk permintaanmu sendiri.");
  if (req.neededBy && req.neededBy < new Date()) go(back, "error", "Batas waktu permintaan ini sudah lewat.");

  const profile = await prisma.donorProfile.findUnique({ where: { userId: user.id }, select: { bloodType: true, lastDonationDate: true } });
  if (!profile) go("/dashboard/profil", "error", "Lengkapi profil pendonor dulu untuk menawarkan bantuan.");
  if (profile!.bloodType !== req.bloodType) go(back, "error", "Golongan darahmu tidak sama dengan yang dibutuhkan.");

  const today = parseDay(todayWib())!;
  if (day! < today) go(back, "error", "Tanggal tidak boleh sebelum hari ini.");
  // batas atas: batas waktu permintaan (kalau lebih dekat) atau jadwal maksimal ke depan
  const maxAhead = addDays(today, MAX_AHEAD_DAYS);
  const deadline = req.neededBy ? parseDay(todayWib(req.neededBy)) : null;
  const useDeadline = !!deadline && deadline < maxAhead;
  const latest = useDeadline ? deadline! : maxAhead;
  if (day! > latest) go(back, "error", useDeadline ? `Tanggal harus sebelum batas permintaan (${fmtDay(deadline!)}).` : `Jadwal maksimal ${MAX_AHEAD_DAYS} hari ke depan.`);
  const next = nextEligibleDay(profile!.lastDonationDate);
  if (next && day! < next) go(back, "error", `Donor terakhirmu belum ${MIN_INTERVAL_DAYS} hari. Paling cepat boleh donor lagi ${fmtDay(next)}.`);

  const udd = await prisma.hospital.findFirst({ where: { name: UDD_NAME }, select: { id: true } });
  if (!udd) go(back, "error", "Lokasi UDD belum tersedia. Hubungi admin.");

  // aturan satu jadwal aktif per orang sama seperti donor mandiri biasa
  const created = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
    const active = await tx.selfDonation.count({ where: { userId: user.id, status: { in: ["SCHEDULED", "CHECKED_IN"] }, plannedFor: { gte: today } } });
    if (active > 0) return null;
    return tx.selfDonation.create({ data: { userId: user.id, hospitalId: udd!.id, plannedFor: day!, qrToken: newMandiriToken(), requestId: req.id } });
  });
  if (!created) go(back, "error", "Kamu masih punya jadwal aktif. Batalkan dulu di halaman Donor Mandiri kalau mau mengganti.");
  await prisma.auditLog.create({ data: auditData(user.id, "SELF_DONATION_BOOKED", "self_donations", created!.id, { hospitalId: udd!.id, requestId: req.id }) });
  refresh();
  revalidatePath("/permintaan-darah");
  go(BACK, "ok", `Terima kasih! Jadwal dibuat di ${UDD_NAME}, ${fmtDay(day!)}. Tunjukkan QR di bawah ke petugas saat datang.`);
}

/** Pendonor membatalkan jadwalnya sendiri (hanya yang belum didaftarkan Staff). */
export async function cancelSelfDonation(fd: FormData) {
  const user = await requireRole("USER");
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(BACK, "error", "Jadwal tidak ditemukan.");
  const res = await prisma.selfDonation.updateMany({
    where: { id: id.data!, userId: user.id, status: "SCHEDULED" },
    data: { status: "CANCELLED" },
  });
  if (res.count === 0) go(BACK, "error", "Jadwal tidak ditemukan atau sudah tidak bisa dibatalkan.");
  await prisma.auditLog.create({ data: auditData(user.id, "SELF_DONATION_CANCELLED", "self_donations", id.data!) });
  refresh();
  go(BACK, "ok", "Jadwal dibatalkan.");
}

/**
 * Staff mendaftarkan pendonor yang QR-nya sudah dipindai: konfirmasi pertanyaan awal, lalu nomor antrian dibuat
 * (urut per lokasi per hari). Jawaban pertanyaan TIDAK disimpan; yang tersimpan hanya siapa yang mendaftarkan dan kapan.
 */
export async function registerSelfDonation(fd: FormData) {
  const staff = await requireStaff();
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go("/staff/mandiri", "error", "Jadwal tidak ditemukan.");
  const back = `/staff/mandiri/daftar/${id.data}`;

  const confirmed = ["ate", "slept", "healthy", "identity"].every((k) => fd.get(k) === "on");
  if (!confirmed) go(back, "error", "Semua pertanyaan harus dijawab \"ya\". Kalau ada yang tidak, sarankan pendonor menunda donor.");

  const sd = await prisma.selfDonation.findUnique({
    where: { id: id.data! },
    select: { id: true, userId: true, hospitalId: true, status: true, plannedFor: true, queueNumber: true, hospital: { select: { name: true } }, user: { select: { donorProfile: { select: { lastDonationDate: true } } } } },
  });
  if (!sd) go("/staff/mandiri", "error", "Jadwal tidak ditemukan.");
  const { state, reason } = checkinState(sd!, sd!.user.donorProfile?.lastDonationDate ?? null);
  if (state === "CHECKED_IN") go(`/staff/mandiri/struk/${sd!.id}`, "ok", reason);
  if (state !== "REGISTERED") go("/staff/mandiri", "error", reason);

  const now = new Date();
  const queueDay = parseDay(todayWib(now))!;
  let queueNumber = 0;
  for (let attempt = 0; attempt < 4 && queueNumber === 0; attempt++) {
    try {
      queueNumber = await prisma.$transaction(async (tx) => {
        // klaim jadwal lebih dulu: dua Staff mendaftarkan bersamaan, hanya satu yang berhasil
        const claim = await tx.selfDonation.updateMany({
          where: { id: sd!.id, status: "SCHEDULED" },
          data: { status: "CHECKED_IN", checkedInAt: now, checkedInById: staff.id },
        });
        if (claim.count === 0) return -1;
        const last = await tx.selfDonation.aggregate({ where: { hospitalId: sd!.hospitalId, queueDate: queueDay }, _max: { queueNumber: true } });
        const n = (last._max.queueNumber ?? 0) + 1;
        await tx.selfDonation.update({ where: { id: sd!.id }, data: { queueDate: queueDay, queueNumber: n } });
        await tx.notification.create({
          data: { userId: sd!.userId, type: "DONATION", title: "Pendaftaran donor selesai", body: `Nomor antrianmu ${n} di ${sd!.hospital.name}. Bawa struk ke ruang pemeriksaan dan tunggu nomormu dipanggil.`, link: "/dashboard/mandiri" },
        });
        await tx.auditLog.create({ data: auditData(staff.id, "SELF_DONATION_CHECKIN", "self_donations", sd!.id, { queueNumber: n }) });
        return n;
      });
    } catch (e) {
      // dua pendaftaran di lokasi yang sama mendapat nomor sama: ulangi, nomor dihitung lagi
      if (isUniqueViolation(e)) continue;
      throw e;
    }
  }
  if (queueNumber === -1) go(`/staff/mandiri/struk/${sd!.id}`, "ok", "Pendonor ini baru saja didaftarkan oleh petugas lain.");
  if (queueNumber === 0) go(back, "error", "Gagal membuat nomor antrian. Coba lagi.");
  refresh();
  go(`/staff/mandiri/struk/${sd!.id}`, "ok", `Pendaftaran berhasil. Nomor antrian ${queueNumber}.`);
}

/**
 * Donor mandiri SELESAI: hanya petugas medis, setelah pendonor didaftarkan Staff dan diperiksa.
 * Membuat baris donasi (riwayat, leaderboard, badge ikut terbarui), tanpa kegiatan/pendaftaran/tiket.
 */
export async function completeSelfDonation(fd: FormData) {
  const medic = await requireMedic();
  const MEDIS = "/medis/mandiri";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(MEDIS, "error", "Jadwal tidak ditemukan.");

  const sd = await prisma.selfDonation.findUnique({
    where: { id: id.data! },
    select: {
      id: true, userId: true, hospitalId: true, status: true, requestId: true,
      request: { select: { requesterId: true, unitsNeeded: true } },
      hospital: { select: { name: true } },
      user: { select: { donorProfile: { select: { id: true, lastDonationDate: true } } } },
    },
  });
  if (!sd) go(MEDIS, "error", "Jadwal tidak ditemukan.");
  if (sd!.status === "SCHEDULED") go(MEDIS, "error", "Pendonor ini belum didaftarkan Staff (belum punya nomor antrian).");
  if (sd!.status !== "CHECKED_IN") go(MEDIS, "error", "Jadwal ini sudah selesai, ditunda, atau dibatalkan.");
  const profile = sd!.user.donorProfile;
  if (!profile) go(MEDIS, "error", "Profil pendonor tidak ditemukan.");

  const now = new Date();
  const next = nextEligibleDay(profile!.lastDonationDate);
  if (next && parseDay(todayWib(now))! < next) go(MEDIS, "error", `Donor terakhir pendonor belum ${MIN_INTERVAL_DAYS} hari (paling cepat ${fmtDay(next)}).`);

  const done = await prisma.$transaction(async (tx) => {
    // klaim jadwal lebih dulu: dua petugas menekan tombol bersamaan, hanya satu yang berhasil
    const claim = await tx.selfDonation.updateMany({
      where: { id: sd!.id, status: "CHECKED_IN" },
      data: { status: "COMPLETED", examinedAt: now, examinedById: medic.id },
    });
    if (claim.count === 0) return null;

    // Jadwal untuk permintaan darah: ambil satu "kursi" kantong secara atomik. Kalau permintaan sudah penuh atau
    // tidak lagi Disetujui, donornya tetap sah dan dicatat sebagai donor mandiri biasa.
    let linkedRequestId: string | null = null;
    if (sd!.requestId && sd!.request) {
      const slot = await tx.bloodRequest.updateMany({
        where: { id: sd!.requestId, status: "APPROVED", unitsFilled: { lt: sd!.request.unitsNeeded } },
        data: { unitsFilled: { increment: 1 } },
      });
      if (slot.count > 0) linkedRequestId = sd!.requestId;
    }

    const donation = await tx.donation.create({
      data: { donorId: profile!.id, hospitalId: sd!.hospitalId, verifiedById: medic.id, donatedAt: now, units: 1, status: "COMPLETED", ...(linkedRequestId ? { requestId: linkedRequestId } : {}) },
    });
    await tx.selfDonation.update({ where: { id: sd!.id }, data: { donationId: donation.id } });
    await tx.donorProfile.update({ where: { id: profile!.id }, data: { lastDonationDate: now } });
    await tx.notification.create({
      data: {
        userId: sd!.userId, type: "DONATION", title: "Donor darahmu selesai",
        body: linkedRequestId
          ? `Terima kasih sudah donor di ${sd!.hospital.name} untuk permintaan darah. Riwayat dan badge sudah diperbarui.`
          : `Terima kasih sudah donor di ${sd!.hospital.name}. Riwayat dan badge sudah diperbarui.`,
        link: "/dashboard/pencapaian",
      },
    });
    await tx.auditLog.create({ data: auditData(medic.id, "SELF_DONATION_COMPLETED", "donations", donation.id, { selfDonationId: sd!.id, requestId: linkedRequestId }) });

    // kantong penuh: status permintaan otomatis "Kantong terpenuhi" dan pemohon diberi tahu
    let fulfilled = false;
    if (linkedRequestId) {
      const cur = await tx.bloodRequest.findUniqueOrThrow({ where: { id: linkedRequestId }, select: { requesterId: true, unitsFilled: true, unitsNeeded: true, sampleReceivedAt: true } });
      if (cur.unitsFilled >= cur.unitsNeeded) {
        const upd = await tx.bloodRequest.updateMany({ where: { id: linkedRequestId, status: "APPROVED" }, data: { status: "FULFILLED" } });
        if (upd.count > 0) {
          fulfilled = true;
          await tx.notification.create({
            data: {
              userId: cur.requesterId, type: "BLOOD_REQUEST", title: "Kantong darah terpenuhi",
              body: cur.sampleReceivedAt
                ? `Donor untuk permintaanmu sudah mencukupi. UDD akan menguji kecocokan darahnya, lalu mengabarimu saat darah siap diambil.`
                : `Donor untuk permintaanmu sudah mencukupi. Segera bawa sampel darah pasien dan surat asli ke ${UDD_NAME} supaya darahnya bisa diuji.`,
              link: "/dashboard/permintaan",
            },
          });
          await tx.auditLog.create({ data: auditData(medic.id, "REQUEST_STATUS", "blood_requests", linkedRequestId, { from: "APPROVED", to: "FULFILLED" }) });
        }
      }
    }
    return { linked: linkedRequestId !== null, fulfilled };
  });
  if (!done) go(MEDIS, "error", "Jadwal ini sudah selesai, ditunda, atau dibatalkan.");
  refresh();
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/permintaan-darah");
  const d = done!;
  go(MEDIS, "ok", d.fulfilled
    ? "Donor dicatat untuk permintaan darah. Semua kantong terpenuhi, pemohon diberi tahu."
    : d.linked
      ? "Donor dicatat untuk permintaan darah. Kantong terisi bertambah satu."
      : "Donor dinyatakan selesai. Riwayat, leaderboard, dan badge pendonor sudah diperbarui.");
}

/** Petugas medis menunda donor: pemeriksaan menyatakan pendonor belum layak hari ini. Tidak menambah donasi. */
export async function deferSelfDonation(fd: FormData) {
  const medic = await requireMedic();
  const MEDIS = "/medis/mandiri";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(MEDIS, "error", "Jadwal tidak ditemukan.");

  const sd = await prisma.selfDonation.findUnique({ where: { id: id.data! }, select: { id: true, userId: true, hospital: { select: { name: true } } } });
  if (!sd) go(MEDIS, "error", "Jadwal tidak ditemukan.");
  const claim = await prisma.selfDonation.updateMany({
    where: { id: sd!.id, status: "CHECKED_IN" },
    data: { status: "DEFERRED", examinedAt: new Date(), examinedById: medic.id },
  });
  if (claim.count === 0) go(MEDIS, "error", "Jadwal ini sudah selesai, ditunda, atau dibatalkan.");
  await prisma.notification.create({
    data: { userId: sd!.userId, type: "DONATION", title: "Donor ditunda", body: `Hari ini kamu belum bisa donor di ${sd!.hospital.name}. Tanyakan alasannya ke petugas, lalu buat jadwal lagi saat sudah siap.`, link: "/dashboard/mandiri" },
  });
  await prisma.auditLog.create({ data: auditData(medic.id, "SELF_DONATION_DEFERRED", "self_donations", sd!.id) });
  refresh();
  go(MEDIS, "ok", "Donor ditunda. Pendonor diberi tahu lewat notifikasi.");
}
