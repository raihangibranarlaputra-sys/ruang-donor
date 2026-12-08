-- ============================================================================
-- BloodConnect - migration 2: role baru, login nomor HP, reset password oleh Developer,
-- screening terenkripsi, tiket QR, penugasan petugas, log error.
--
-- AMAN untuk data lama: hanya MENAMBAH enum/kolom/tabel. Tidak ada DROP / DELETE.
-- Satu-satunya perubahan data lama: nomor HP di tabel users dikosongkan (user mengisi/mendaftar sendiri).
-- ============================================================================

-- ─────────────────────────────── ENUM ───────────────────────────────
ALTER TYPE "Role" ADD VALUE 'STAFF';
ALTER TYPE "Role" ADD VALUE 'MEDIC';
ALTER TYPE "Role" ADD VALUE 'DEVELOPER';

CREATE TYPE "ResetRequestStatus" AS ENUM ('PENDING', 'COMPLETED', 'REJECTED');
CREATE TYPE "ScreeningStatus" AS ENUM ('SUBMITTED', 'NEEDS_MEDICAL', 'REVIEWED');
CREATE TYPE "ScreeningOutcome" AS ENUM ('ELIGIBLE', 'DEFERRED');

-- ───────────── users: login nomor HP, email jadi opsional ─────────────
-- 1) Kosongkan SEMUA nomor HP lama (termasuk yang ganda / berformat campur-campur).
--    Nomor HP sekarang dipakai untuk login dan harus unik. Supaya tidak ada yang bentrok,
--    nomor lama tidak dibawa. Yang dihapus HANYA kolom nomor HP; akun, nama, email, riwayat donor tetap ada.
--    Akun lama tetap bisa masuk dengan EMAIL, lalu mengisi nomor HP sendiri di halaman Profil.
--    Pengguna baru mendaftar sendiri dengan nomor HP masing-masing.
UPDATE "users" SET "phone" = NULL WHERE "phone" IS NOT NULL;

-- 2) Nomor HP harus unik (kolom kosong/NULL boleh banyak).
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;
ALTER TABLE "users" ADD COLUMN "must_change_password" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" ADD COLUMN "password_changed_at" TIMESTAMPTZ(6);
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- ───────────── donations: 1 pendaftaran = maks. 1 donor selesai ─────────────
ALTER TABLE "donations" ADD COLUMN "registration_id" UUID;
ALTER TABLE "donations" ADD COLUMN "verified_by_id" UUID;
CREATE UNIQUE INDEX "donations_registration_id_key" ON "donations"("registration_id");

-- ─────────────────────────────── TABEL BARU ───────────────────────────────
CREATE TABLE "password_reset_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "phone" VARCHAR(20) NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "info" VARCHAR(500),
    "status" "ResetRequestStatus" NOT NULL DEFAULT 'PENDING',
    "handled_by_id" UUID,
    "handled_at" TIMESTAMPTZ(6),
    "handled_note" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_assignments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "event_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "screening_submissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "registration_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "status" "ScreeningStatus" NOT NULL DEFAULT 'SUBMITTED',
    "answers_enc" TEXT NOT NULL,
    "outcome" "ScreeningOutcome",
    "review_note_enc" TEXT,
    "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    CONSTRAINT "screening_submissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tickets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "registration_id" UUID NOT NULL,
    "token" VARCHAR(64) NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checked_in_at" TIMESTAMPTZ(6),
    "checked_in_by_id" UUID,
    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "error_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "message" VARCHAR(500) NOT NULL,
    "route" VARCHAR(200),
    "method" VARCHAR(10),
    "digest" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "error_logs_pkey" PRIMARY KEY ("id")
);

-- ───────────────────── UNIQUE CONSTRAINT & INDEX ─────────────────────
CREATE INDEX "password_reset_requests_status_created_at_idx" ON "password_reset_requests"("status", "created_at" DESC);
CREATE INDEX "password_reset_requests_user_id_idx" ON "password_reset_requests"("user_id");
CREATE INDEX "password_reset_requests_phone_idx" ON "password_reset_requests"("phone");

CREATE UNIQUE INDEX "event_assignments_event_id_user_id_key" ON "event_assignments"("event_id", "user_id");
CREATE INDEX "event_assignments_user_id_idx" ON "event_assignments"("user_id");

CREATE UNIQUE INDEX "screening_submissions_registration_id_key" ON "screening_submissions"("registration_id");
CREATE INDEX "screening_submissions_status_idx" ON "screening_submissions"("status");
CREATE INDEX "screening_submissions_event_id_status_idx" ON "screening_submissions"("event_id", "status");
CREATE INDEX "screening_submissions_user_id_idx" ON "screening_submissions"("user_id");

CREATE UNIQUE INDEX "tickets_registration_id_key" ON "tickets"("registration_id");
CREATE UNIQUE INDEX "tickets_token_key" ON "tickets"("token");
CREATE INDEX "tickets_checked_in_at_idx" ON "tickets"("checked_in_at");

CREATE INDEX "error_logs_created_at_idx" ON "error_logs"("created_at" DESC);

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "donations" ADD CONSTRAINT "donations_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "event_registrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "donations" ADD CONSTRAINT "donations_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "password_reset_requests" ADD CONSTRAINT "password_reset_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "password_reset_requests" ADD CONSTRAINT "password_reset_requests_handled_by_id_fkey" FOREIGN KEY ("handled_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "event_assignments" ADD CONSTRAINT "event_assignments_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "donation_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_assignments" ADD CONSTRAINT "event_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_assignments" ADD CONSTRAINT "event_assignments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "screening_submissions" ADD CONSTRAINT "screening_submissions_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "event_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "screening_submissions" ADD CONSTRAINT "screening_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "screening_submissions" ADD CONSTRAINT "screening_submissions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "donation_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "screening_submissions" ADD CONSTRAINT "screening_submissions_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tickets" ADD CONSTRAINT "tickets_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "event_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_checked_in_by_id_fkey" FOREIGN KEY ("checked_in_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ───────── VIEW AGREGAT SCREENING (hanya angka, tanpa identitas & tanpa jawaban) ─────────
-- Dipakai Developer Control Panel. Role DB khusus statistik cukup diberi SELECT di view ini
-- (lihat database/least_privilege.sql). Prisma tidak mengelola view.
CREATE VIEW "screening_stats" AS
SELECT s."status"::text AS "status", COUNT(*)::int AS "total", COUNT(DISTINCT s."user_id")::int AS "users"
FROM "screening_submissions" s
GROUP BY s."status"
UNION ALL
SELECT 'ALL'::text, COUNT(*)::int, COUNT(DISTINCT s."user_id")::int
FROM "screening_submissions" s;
