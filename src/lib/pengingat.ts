import { prisma } from "@/lib/prisma";
import { DONOR_INTERVAL_DAYS } from "@/lib/blood";
import { addDays, parseDay, todayWib } from "@/lib/self-donation";

const DAY_MS = 86_400_000;
export const REMINDER_TITLE = "Kamu sudah boleh donor lagi";

export type Countdown = {
  /** tanggal donor terakhir (tengah malam UTC dari tanggal WIB) */
  last: Date;
  /** tanggal paling awal boleh donor lagi */
  next: Date;
  /** sisa hari (0 = sudah boleh) */
  daysLeft: number;
  /** 0..100: seberapa jauh masa tunggu sudah terlewati */
  percent: number;
};

/** Hitung mundur ke donor berikutnya. Tanggal dihitung menurut WIB. Null bila belum pernah donor. */
export function countdownDonor(lastDonation: Date | null, now = new Date()): Countdown | null {
  if (!lastDonation) return null;
  const last = parseDay(todayWib(lastDonation)) ?? lastDonation;
  const next = addDays(last, DONOR_INTERVAL_DAYS);
  const today = parseDay(todayWib(now))!;
  const daysLeft = Math.max(0, Math.round((next.getTime() - today.getTime()) / DAY_MS));
  const percent = Math.min(100, Math.max(0, Math.round(((DONOR_INTERVAL_DAYS - daysLeft) / DONOR_INTERVAL_DAYS) * 100)));
  return { last, next, daysLeft, percent };
}

/**
 * Saat masa tunggu selesai, kirim satu notifikasi dalam web ("sudah boleh donor lagi").
 * Hanya sekali per donor: bila sudah ada notifikasi serupa setelah donor terakhir, tidak dibuat lagi.
 */
export async function ensureDonorReminder(userId: string, c: Countdown | null) {
  if (!c || c.daysLeft > 0) return;
  const exists = await prisma.notification.findFirst({
    where: { userId, title: REMINDER_TITLE, createdAt: { gte: c.last } },
    select: { id: true },
  });
  if (exists) return;
  await prisma.notification.create({
    data: {
      userId, type: "DONATION", title: REMINDER_TITLE,
      body: "Masa tunggu 90 hari sudah selesai. Yuk jadwalkan donor berikutnya.", link: "/dashboard/mandiri",
    },
  });
}
