import "server-only";
import { Prisma, type BloodType } from "@prisma/client";
import { prisma } from "./prisma";
import { CITY_CENTERS, isCity } from "./blood";

export type DonorRow = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bloodType: BloodType;
  district: string | null;
  isVerified: boolean;
  isAvailable: boolean;
  distanceKm: number | null;
};

export type DonorSearch = {
  bloodType?: BloodType;
  city: string;
  q?: string;
  /** Kecamatan (harus persis salah satu nama di DISTRICTS); kosong = semua kecamatan. */
  district?: string;
  maxKm?: number;
  sort?: "terdekat" | "nama";
  lat?: number;
  lng?: number;
  limit?: number;
};

/** Cari pendonor dari PostgreSQL. Jarak dihitung dengan rumus Haversine; semua nilai ter-bind sebagai parameter. */
export async function searchDonors(s: DonorSearch): Promise<DonorRow[]> {
  const center =
    s.lat !== undefined && s.lng !== undefined && Number.isFinite(s.lat) && Number.isFinite(s.lng)
      ? { lat: s.lat, lng: s.lng }
      : isCity(s.city) ? CITY_CENTERS[s.city] : undefined;
  const maxKm = Math.min(Math.max(s.maxKm ?? 25, 1), 100);
  const q = s.q?.trim();

  const distance = center
    ? Prisma.sql`(6371 * 2 * ASIN(SQRT(
        POWER(SIN(RADIANS(dp.latitude::float8 - ${center.lat}) / 2), 2) +
        COS(RADIANS(${center.lat})) * COS(RADIANS(dp.latitude::float8)) *
        POWER(SIN(RADIANS(dp.longitude::float8 - ${center.lng}) / 2), 2))))`
    : Prisma.sql`NULL::float8`;

  const order =
    s.sort === "nama" || !center
      ? Prisma.sql`ORDER BY name ASC`
      : Prisma.sql`ORDER BY "distanceKm" ASC NULLS LAST, name ASC`;

  const rows = await prisma.$queryRaw<DonorRow[]>(Prisma.sql`
    SELECT * FROM (
      SELECT dp.id, u.name, u.avatar_url AS "avatarUrl", dp.blood_type AS "bloodType", dp.district,
             dp.is_verified AS "isVerified", dp.is_available AS "isAvailable",
             ${distance} AS "distanceKm"
      FROM donor_profiles dp
      JOIN users u ON u.id = dp.user_id
      WHERE u.status = 'ACTIVE'
        AND dp.city = ${s.city}
        ${s.bloodType ? Prisma.sql`AND dp.blood_type = ${s.bloodType}::"BloodType"` : Prisma.empty}
        ${s.district ? Prisma.sql`AND dp.district = ${s.district}` : Prisma.empty}
        ${q ? Prisma.sql`AND (u.name ILIKE ${"%" + q + "%"} OR dp.district ILIKE ${"%" + q + "%"})` : Prisma.empty}
    ) t
    ${center ? Prisma.sql`WHERE "distanceKm" IS NULL OR "distanceKm" <= ${maxKm}` : Prisma.empty}
    ${order}
    LIMIT ${s.limit ?? 50}
  `);

  return rows.map((r) => ({ ...r, distanceKm: r.distanceKm === null ? null : Math.round(Number(r.distanceKm) * 10) / 10 }));
}
