import { PrismaClient } from "@prisma/client";

// Satu instance PrismaClient saja (menghindari koneksi berlebih saat hot-reload dev).
// File ini hanya boleh di-import dari kode server (Route Handler, Server Component, Server Action).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; statsPrisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * Koneksi KHUSUS statistik Developer (least privilege).
 * Jika DEVELOPER_STATS_DATABASE_URL diisi (role DB yang hanya boleh SELECT view `screening_stats`,
 * lihat database/least_privilege.sql), statistik screening Developer dibaca lewat role itu —
 * sehingga bahkan bug di kode tidak bisa membaca tabel jawaban screening dari panel Developer.
 * Jika kosong, memakai koneksi biasa (query tetap hanya ke view agregat).
 */
const statsUrl = process.env.DEVELOPER_STATS_DATABASE_URL;
export const statsPrisma: PrismaClient = statsUrl
  ? (globalForPrisma.statsPrisma ??= new PrismaClient({ datasourceUrl: statsUrl, log: ["error"] }))
  : prisma;
