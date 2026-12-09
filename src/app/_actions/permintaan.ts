"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { MIN_INTERVAL_DAYS, fmtDay, nextEligibleDay, parseDay, todayWib } from "@/lib/self-donation";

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
