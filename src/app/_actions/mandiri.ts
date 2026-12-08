"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMedic, requireRole } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { MAX_AHEAD_DAYS, MIN_INTERVAL_DAYS, addDays, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";

const BACK = "/dashboard/mandiri";
const fmt = (d: Date) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);

/** Pendonor membuat jadwal donor mandiri: pilih fasilitas dan tanggal. */
export async function bookSelfDonation(fd: FormData) {
  const user = await requireRole("USER", "ADMIN");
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
  if (next && day! < next) go(BACK, "error", `Donor terakhirmu belum ${MIN_INTERVAL_DAYS} hari. Paling cepat boleh donor lagi ${fmt(next)}.`);

  const hospital = await prisma.hospital.findUnique({ where: { id: hospitalId.data! }, select: { id: true, name: true } });
  if (!hospital) go(BACK, "error", "Lokasi donor tidak ditemukan.");

  // satu jadwal aktif per orang (jadwal yang tanggalnya sudah lewat tidak dihitung)
  const active = await prisma.selfDonation.count({ where: { userId: user.id, status: "SCHEDULED", plannedFor: { gte: today } } });
  if (active > 0) go(BACK, "error", "Kamu masih punya jadwal aktif. Batalkan dulu kalau mau mengganti.");

  const created = await prisma.selfDonation.create({ data: { userId: user.id, hospitalId: hospital!.id, plannedFor: day! } });
  await prisma.auditLog.create({ data: auditData(user.id, "SELF_DONATION_BOOKED", "self_donations", created.id, { hospitalId: hospital!.id }) });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/medis", "layout");
  go(BACK, "ok", `Jadwal dibuat: ${hospital!.name}, ${fmt(day!)}. Datang dan temui petugas medis di sana.`);
}

/** Pendonor membatalkan jadwalnya sendiri (hanya yang masih terjadwal). */
export async function cancelSelfDonation(fd: FormData) {
  const user = await requireRole("USER", "ADMIN");
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(BACK, "error", "Jadwal tidak ditemukan.");
  const res = await prisma.selfDonation.updateMany({
    where: { id: id.data!, userId: user.id, status: "SCHEDULED" },
    data: { status: "CANCELLED" },
  });
  if (res.count === 0) go(BACK, "error", "Jadwal tidak ditemukan atau sudah tidak bisa dibatalkan.");
  await prisma.auditLog.create({ data: auditData(user.id, "SELF_DONATION_CANCELLED", "self_donations", id.data!) });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/medis", "layout");
  go(BACK, "ok", "Jadwal dibatalkan.");
}

/**
 * Donor mandiri SELESAI: hanya petugas medis. Membuat baris donasi (riwayat, leaderboard, badge ikut terbarui),
 * sama seperti completeDonation untuk kegiatan, tetapi tanpa kegiatan/pendaftaran/tiket.
 */
export async function completeSelfDonation(fd: FormData) {
  const medic = await requireMedic();
  const MEDIS = "/medis/mandiri";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(MEDIS, "error", "Jadwal tidak ditemukan.");

  const sd = await prisma.selfDonation.findUnique({
    where: { id: id.data! },
    select: { id: true, userId: true, hospitalId: true, status: true, hospital: { select: { name: true } }, user: { select: { donorProfile: { select: { id: true, lastDonationDate: true } } } } },
  });
  if (!sd) go(MEDIS, "error", "Jadwal tidak ditemukan.");
  if (sd!.status !== "SCHEDULED") go(MEDIS, "error", "Jadwal ini sudah selesai atau dibatalkan.");
  const profile = sd!.user.donorProfile;
  if (!profile) go(MEDIS, "error", "Profil pendonor tidak ditemukan.");

  const now = new Date();
  const next = nextEligibleDay(profile!.lastDonationDate);
  if (next && parseDay(todayWib(now))! < next) go(MEDIS, "error", `Donor terakhir pendonor belum ${MIN_INTERVAL_DAYS} hari (paling cepat ${fmt(next)}).`);

  const done = await prisma.$transaction(async (tx) => {
    // klaim jadwal lebih dulu: dua petugas menekan tombol bersamaan, hanya satu yang berhasil
    const claim = await tx.selfDonation.updateMany({ where: { id: sd!.id, status: "SCHEDULED" }, data: { status: "COMPLETED" } });
    if (claim.count === 0) return false;
    const donation = await tx.donation.create({
      data: { donorId: profile!.id, hospitalId: sd!.hospitalId, verifiedById: medic.id, donatedAt: now, units: 1, status: "COMPLETED" },
    });
    await tx.selfDonation.update({ where: { id: sd!.id }, data: { donationId: donation.id } });
    await tx.donorProfile.update({ where: { id: profile!.id }, data: { lastDonationDate: now } });
    await tx.notification.create({
      data: { userId: sd!.userId, type: "DONATION", title: "Donor darahmu selesai", body: `Terima kasih sudah donor di ${sd!.hospital.name}. Riwayat dan badge sudah diperbarui.`, link: "/dashboard/pencapaian" },
    });
    await tx.auditLog.create({ data: auditData(medic.id, "SELF_DONATION_COMPLETED", "donations", donation.id, { selfDonationId: sd!.id }) });
    return true;
  });
  if (!done) go(MEDIS, "error", "Jadwal ini sudah selesai atau dibatalkan.");
  revalidatePath("/medis", "layout");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/", "layout");
  go(MEDIS, "ok", "Donor dinyatakan selesai. Riwayat, leaderboard, dan badge pendonor sudah diperbarui.");
}
