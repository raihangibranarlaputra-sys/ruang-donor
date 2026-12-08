import "server-only";
import os from "os";
import { prisma, statsPrisma } from "./prisma";

/**
 * Statistik untuk Developer Control Panel. SEMUA berupa angka (agregat).
 * Tidak ada fungsi di sini yang mengambil nama, nomor HP, ID pengguna, atau jawaban screening.
 */
export async function screeningAggregate() {
  // Hanya membaca VIEW agregat `screening_stats` (status, total, users) — bukan tabel screening_submissions.
  const rows = await statsPrisma.$queryRaw<{ status: string; total: number; users: number }[]>`
    SELECT "status", "total", "users" FROM "screening_stats"`;
  const get = (s: string) => rows.find((r) => r.status === s)?.total ?? 0;
  const all = rows.find((r) => r.status === "ALL");
  return {
    total: all?.total ?? 0,
    usersFilled: all?.users ?? 0,
    waiting: get("SUBMITTED"),
    needsMedical: get("NEEDS_MEDICAL"),
    reviewed: get("REVIEWED"),
  };
}

export async function systemCounts() {
  const [byRole, requests, events, tickets, checkedIn, resetPending, resetTotal] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.bloodRequest.count(),
    prisma.donationEvent.count(),
    prisma.ticket.count(),
    prisma.ticket.count({ where: { checkedInAt: { not: null } } }),
    prisma.passwordResetRequest.count({ where: { status: "PENDING" } }),
    prisma.passwordResetRequest.count(),
  ]);
  const n = (r: string) => byRole.find((x) => x.role === r)?._count._all ?? 0;
  return {
    users: n("USER"), admins: n("ADMIN"), staff: n("STAFF"), medics: n("MEDIC"), developers: n("DEVELOPER"),
    requests, events, tickets, checkedIn, resetPending, resetTotal,
  };
}

export async function serverStatus() {
  const t0 = Date.now();
  let dbOk = false;
  let dbMs = 0;
  let dbVersion = "";
  try {
    const r = await prisma.$queryRaw<{ v: string }[]>`SELECT split_part(version(), ' ', 2) AS v`;
    dbOk = true;
    dbMs = Date.now() - t0;
    dbVersion = r[0]?.v ?? "";
  } catch {
    dbOk = false;
  }
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .filter((i): i is NonNullable<typeof i> => !!i && i.family === "IPv4" && !i.internal)
    .map((i) => i.address);
  return {
    dbOk, dbMs, dbVersion,
    uptimeMin: Math.floor(process.uptime() / 60),
    node: process.version,
    env: process.env.NODE_ENV ?? "development",
    host: process.env.APP_HOST ?? "0.0.0.0",
    port: process.env.APP_PORT ?? "3000",
    publicUrl: process.env.APP_PUBLIC_URL || null,
    lan,
    restrictedStatsRole: !!process.env.DEVELOPER_STATS_DATABASE_URL,
  };
}
