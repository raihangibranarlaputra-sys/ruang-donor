-- ============================================================================
-- Ruang Donor - migration 3: donor mandiri (pendonor datang sendiri ke UDD/rumah sakit).
--
-- AMAN untuk data lama: hanya MENAMBAH enum dan tabel baru. Tidak ada DROP / DELETE / UPDATE.
-- ============================================================================

-- ─────────────────────────────── ENUM ───────────────────────────────
CREATE TYPE "SelfDonationStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');

-- ─────────────────────────────── TABEL BARU ───────────────────────────────
CREATE TABLE "self_donations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "hospital_id" UUID NOT NULL,
    "planned_for" DATE NOT NULL,
    "status" "SelfDonationStatus" NOT NULL DEFAULT 'SCHEDULED',
    "donation_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "self_donations_pkey" PRIMARY KEY ("id")
);

-- ───────────────────── UNIQUE CONSTRAINT & INDEX ─────────────────────
CREATE UNIQUE INDEX "self_donations_donation_id_key" ON "self_donations"("donation_id");
CREATE INDEX "self_donations_user_id_status_idx" ON "self_donations"("user_id", "status");
CREATE INDEX "self_donations_hospital_id_planned_for_idx" ON "self_donations"("hospital_id", "planned_for");
CREATE INDEX "self_donations_status_planned_for_idx" ON "self_donations"("status", "planned_for");

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "self_donations" ADD CONSTRAINT "self_donations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "self_donations" ADD CONSTRAINT "self_donations_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "self_donations" ADD CONSTRAINT "self_donations_donation_id_fkey" FOREIGN KEY ("donation_id") REFERENCES "donations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
