-- ============================================================================
-- Ruang Donor - PostgreSQL schema
-- Setara dengan prisma/schema.prisma (+ CHECK constraint tambahan).
-- Jalankan di pgAdmin 4: klik database "bloodconnect" > Tools > Query Tool >
-- buka file ini > Execute (F5).
-- Butuh PostgreSQL 13+ (gen_random_uuid() bawaan).
--
-- File ini berisi TUJUH bagian yang harus dijalankan berurutan dalam satu kali Execute:
--   BAGIAN 1 : skema dasar (tabel, index, foreign key, CHECK)
--   BAGIAN 2 : revisi (role Staff/Medis/Developer, login nomor HP, reset password oleh
--              Developer, screening terenkripsi, tiket QR, penugasan petugas, error log,
--              view agregat screening_stats). Isinya sama dengan
--              prisma/migrations/20261114000000_roles_screening_tickets/migration.sql
--   BAGIAN 3 : donor mandiri (tabel self_donations). Isinya sama dengan
--              prisma/migrations/20261208120000_self_donation/migration.sql
--   BAGIAN 4 : alur donor mandiri lengkap (QR, antrian, pemeriksaan). Isinya sama dengan
--              prisma/migrations/20261208150000_self_donation_flow/migration.sql
--   BAGIAN 5 : permintaan darah diproses di UDD PMI Provinsi Lampung (surat, sampel, darah siap).
--              Isinya sama dengan prisma/migrations/20261210160000_permintaan_udd/migration.sql
--   BAGIAN 6 : stok darah per golongan (tabel blood_stocks).
--   BAGIAN 7 : serah terima darah (status COLLECTED + foto serah terima). Isinya sama dengan
--              prisma/migrations/20261212100000_serah_terima_darah/migration.sql
--              Isinya sama dengan prisma/migrations/20261211170000_blood_stocks/migration.sql
-- Pakai file ini HANYA di database KOSONG. Kalau memakai Prisma, jangan jalankan file ini;
-- cukup `npx prisma migrate deploy`.
-- ============================================================================

-- ################################ BAGIAN 1 ################################

-- ─────────────────────────────── ENUM ───────────────────────────────
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "BloodType" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');
CREATE TYPE "UrgencyLevel" AS ENUM ('NORMAL', 'URGENT', 'CRITICAL');
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'APPROVED', 'FULFILLED', 'REJECTED', 'CANCELLED');
CREATE TYPE "ResponseStatus" AS ENUM ('OFFERED', 'ACCEPTED', 'DECLINED', 'COMPLETED');
CREATE TYPE "DonationStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ONGOING', 'FINISHED', 'CANCELLED');
CREATE TYPE "RegistrationStatus" AS ENUM ('REGISTERED', 'ATTENDED', 'CANCELLED');
CREATE TYPE "NotificationType" AS ENUM ('BLOOD_REQUEST', 'EVENT', 'DONATION', 'SYSTEM');

-- ─────────────────────────────── TABEL ───────────────────────────────
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20),
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "avatar_url" VARCHAR(500),
    "email_verified_at" TIMESTAMPTZ(6),
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "donor_profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "blood_type" "BloodType" NOT NULL,
    "gender" "Gender",
    "birth_date" DATE,
    "weight_kg" DECIMAL(5,2),
    "city" VARCHAR(100) NOT NULL,
    "district" VARCHAR(100),
    "address" VARCHAR(255),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "last_donation_date" DATE,
    "health_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "donor_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hospitals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "address" VARCHAR(255),
    "city" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospitals_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "blood_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requester_id" UUID NOT NULL,
    "hospital_id" UUID NOT NULL,
    "patient_name" VARCHAR(120) NOT NULL,
    "blood_type" "BloodType" NOT NULL,
    "units_needed" INTEGER NOT NULL,
    "units_filled" INTEGER NOT NULL DEFAULT 0,
    "urgency" "UrgencyLevel" NOT NULL DEFAULT 'NORMAL',
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "contact_phone" VARCHAR(20) NOT NULL,
    "needed_by" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "blood_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "blood_request_responses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "donor_id" UUID NOT NULL,
    "status" "ResponseStatus" NOT NULL DEFAULT 'OFFERED',
    "message" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "blood_request_responses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "donation_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_by_id" UUID,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "description" TEXT,
    "organizer" VARCHAR(150),
    "location_name" VARCHAR(200) NOT NULL,
    "address" VARCHAR(255),
    "city" VARCHAR(100) NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "quota" INTEGER,
    "image_url" VARCHAR(500),
    "status" "EventStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "donation_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_registrations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'REGISTERED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "donations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "donor_id" UUID NOT NULL,
    "hospital_id" UUID,
    "request_id" UUID,
    "event_id" UUID,
    "donated_at" TIMESTAMPTZ(6) NOT NULL,
    "units" INTEGER NOT NULL DEFAULT 1,
    "status" "DonationStatus" NOT NULL DEFAULT 'COMPLETED',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT,
    "link" VARCHAR(300),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "health_tips" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "health_tips_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "user_agent" VARCHAR(300),
    "ip_address" VARCHAR(45),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID,
    "action" VARCHAR(100) NOT NULL,
    "entity" VARCHAR(100) NOT NULL,
    "entity_id" UUID,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- ───────────────────── UNIQUE CONSTRAINT & INDEX ─────────────────────
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_status_idx" ON "users"("status");

CREATE UNIQUE INDEX "donor_profiles_user_id_key" ON "donor_profiles"("user_id");
CREATE INDEX "donor_profiles_blood_type_city_idx" ON "donor_profiles"("blood_type", "city");
CREATE INDEX "donor_profiles_city_district_idx" ON "donor_profiles"("city", "district");
CREATE INDEX "donor_profiles_is_available_is_verified_idx" ON "donor_profiles"("is_available", "is_verified");

CREATE UNIQUE INDEX "hospitals_name_city_key" ON "hospitals"("name", "city");
CREATE INDEX "hospitals_city_idx" ON "hospitals"("city");

CREATE INDEX "blood_requests_status_created_at_idx" ON "blood_requests"("status", "created_at" DESC);
CREATE INDEX "blood_requests_blood_type_status_idx" ON "blood_requests"("blood_type", "status");
CREATE INDEX "blood_requests_hospital_id_idx" ON "blood_requests"("hospital_id");
CREATE INDEX "blood_requests_requester_id_idx" ON "blood_requests"("requester_id");

CREATE UNIQUE INDEX "blood_request_responses_request_id_donor_id_key" ON "blood_request_responses"("request_id", "donor_id");
CREATE INDEX "blood_request_responses_donor_id_idx" ON "blood_request_responses"("donor_id");

CREATE UNIQUE INDEX "donation_events_slug_key" ON "donation_events"("slug");
CREATE INDEX "donation_events_status_starts_at_idx" ON "donation_events"("status", "starts_at");
CREATE INDEX "donation_events_city_starts_at_idx" ON "donation_events"("city", "starts_at");

CREATE UNIQUE INDEX "event_registrations_event_id_user_id_key" ON "event_registrations"("event_id", "user_id");
CREATE INDEX "event_registrations_user_id_idx" ON "event_registrations"("user_id");

CREATE INDEX "donations_donor_id_donated_at_idx" ON "donations"("donor_id", "donated_at" DESC);
CREATE INDEX "donations_status_donated_at_idx" ON "donations"("status", "donated_at");
CREATE INDEX "donations_hospital_id_idx" ON "donations"("hospital_id");
CREATE INDEX "donations_request_id_idx" ON "donations"("request_id");
CREATE INDEX "donations_event_id_idx" ON "donations"("event_id");

CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at" DESC);

CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");
CREATE INDEX "audit_logs_entity_entity_id_idx" ON "audit_logs"("entity", "entity_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at" DESC);

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "donor_profiles" ADD CONSTRAINT "donor_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "blood_request_responses" ADD CONSTRAINT "blood_request_responses_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "blood_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blood_request_responses" ADD CONSTRAINT "blood_request_responses_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "donation_events" ADD CONSTRAINT "donation_events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "donation_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "donations" ADD CONSTRAINT "donations_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "donations" ADD CONSTRAINT "donations_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "donations" ADD CONSTRAINT "donations_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "blood_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "donations" ADD CONSTRAINT "donations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "donation_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ───────────── CHECK CONSTRAINT (validasi data, tidak dikelola Prisma) ─────────────
ALTER TABLE "donor_profiles"
    ADD CONSTRAINT "chk_donor_weight_min" CHECK ("weight_kg" IS NULL OR "weight_kg" >= 45),
    ADD CONSTRAINT "chk_donor_lat" CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90),
    ADD CONSTRAINT "chk_donor_lng" CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180);

ALTER TABLE "hospitals"
    ADD CONSTRAINT "chk_hospital_lat" CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90),
    ADD CONSTRAINT "chk_hospital_lng" CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180);

ALTER TABLE "blood_requests"
    ADD CONSTRAINT "chk_request_units_needed" CHECK ("units_needed" > 0),
    ADD CONSTRAINT "chk_request_units_filled" CHECK ("units_filled" >= 0 AND "units_filled" <= "units_needed");

ALTER TABLE "donation_events"
    ADD CONSTRAINT "chk_event_time" CHECK ("ends_at" > "starts_at"),
    ADD CONSTRAINT "chk_event_quota" CHECK ("quota" IS NULL OR "quota" > 0);

ALTER TABLE "donations"
    ADD CONSTRAINT "chk_donation_units" CHECK ("units" > 0);


-- ################################ BAGIAN 2 ################################
-- ============================================================================
-- Ruang Donor - migration 2: role baru, login nomor HP, reset password oleh Developer,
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

-- ################################ BAGIAN 3 ################################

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

-- ################################ BAGIAN 4 ################################

-- ============================================================================
-- Ruang Donor - migration 4: alur donor mandiri lengkap
--   jadwal -> QR -> Staff memindai & mendaftarkan -> nomor antrian & struk -> Medis memeriksa -> selesai / ditunda
--
-- AMAN untuk data lama: hanya MENAMBAH nilai enum dan kolom. Tidak ada DROP / DELETE.
-- Baris self_donations yang sudah ada otomatis mendapat qr_token.
-- ============================================================================

-- ─────────────────────────────── ENUM ───────────────────────────────
ALTER TYPE "SelfDonationStatus" ADD VALUE 'CHECKED_IN';
ALTER TYPE "SelfDonationStatus" ADD VALUE 'DEFERRED';

-- ─────────────────────────────── KOLOM BARU ───────────────────────────────
ALTER TABLE "self_donations"
    ADD COLUMN "qr_token" VARCHAR(64),
    ADD COLUMN "checked_in_at" TIMESTAMPTZ(6),
    ADD COLUMN "checked_in_by_id" UUID,
    ADD COLUMN "queue_date" DATE,
    ADD COLUMN "queue_number" INTEGER,
    ADD COLUMN "examined_at" TIMESTAMPTZ(6),
    ADD COLUMN "examined_by_id" UUID;

-- isi token untuk baris lama (64 karakter acak), lalu wajibkan
UPDATE "self_donations"
SET "qr_token" = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
WHERE "qr_token" IS NULL;
ALTER TABLE "self_donations" ALTER COLUMN "qr_token" SET NOT NULL;

-- ───────────────────── UNIQUE CONSTRAINT & INDEX ─────────────────────
CREATE UNIQUE INDEX "self_donations_qr_token_key" ON "self_donations"("qr_token");
CREATE UNIQUE INDEX "self_donations_hospital_id_queue_date_queue_number_key" ON "self_donations"("hospital_id", "queue_date", "queue_number");
CREATE INDEX "self_donations_queue_date_status_idx" ON "self_donations"("queue_date", "status");

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "self_donations" ADD CONSTRAINT "self_donations_checked_in_by_id_fkey" FOREIGN KEY ("checked_in_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "self_donations" ADD CONSTRAINT "self_donations_examined_by_id_fkey" FOREIGN KEY ("examined_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ################################ BAGIAN 5 ################################

-- ============================================================================
-- Ruang Donor - migration 5: permintaan darah diproses di UDD PMI Provinsi Lampung
--   pemohon unggah surat -> Admin verifikasi -> pendonor ambil jadwal (QR) -> UDD catat sampel
--   -> donor selesai -> kantong terpenuhi -> darah siap diambil
--
-- AMAN untuk data lama: hanya MENAMBAH nilai enum, kolom, index, dan satu baris hospitals
-- (kalau belum ada). Tidak ada DROP / DELETE.
-- ============================================================================

-- ─────────────────────────────── ENUM ───────────────────────────────
ALTER TYPE "RequestStatus" ADD VALUE 'READY';

-- ─────────────────────────────── KOLOM BARU ───────────────────────────────
ALTER TABLE "blood_requests"
    ADD COLUMN "letter_key" VARCHAR(200),
    ADD COLUMN "treating_hospital" VARCHAR(200),
    ADD COLUMN "sample_received_at" TIMESTAMPTZ(6),
    ADD COLUMN "sample_received_by_id" UUID,
    ADD COLUMN "ready_at" TIMESTAMPTZ(6),
    ADD COLUMN "ready_by_id" UUID;

ALTER TABLE "self_donations"
    ADD COLUMN "request_id" UUID;

-- ─────────────────────────────── INDEX ───────────────────────────────
CREATE INDEX "self_donations_request_id_idx" ON "self_donations"("request_id");

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_sample_received_by_id_fkey" FOREIGN KEY ("sample_received_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_ready_by_id_fkey" FOREIGN KEY ("ready_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "self_donations" ADD CONSTRAINT "self_donations_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "blood_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ─────────────── LOKASI TETAP: UDD PMI PROVINSI LAMPUNG ───────────────
-- Dibuat hanya kalau belum ada (seed sudah membuatnya di database demo).
INSERT INTO "hospitals" ("name", "address", "city")
SELECT 'UDD PMI Provinsi Lampung', 'Jl. Sam Ratulangi No.105, Penengahan', 'Bandar Lampung'
WHERE NOT EXISTS (
    SELECT 1 FROM "hospitals" WHERE "name" = 'UDD PMI Provinsi Lampung' AND "city" = 'Bandar Lampung'
);


-- ################################ BAGIAN 6 ################################

-- ============================================================================
-- Ruang Donor - migration 6: stok darah per golongan (diisi manual oleh Admin).
--
-- AMAN untuk data lama: hanya MENAMBAH tabel baru. Tidak ada DROP / DELETE / UPDATE.
-- Tidak ada baris awal: golongan yang belum diisi Admin berarti "belum diisi".
-- ============================================================================

-- ─────────────────────────────── TABEL BARU ───────────────────────────────
CREATE TABLE "blood_stocks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "blood_type" "BloodType" NOT NULL,
    "units" INTEGER NOT NULL DEFAULT 0,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "blood_stocks_pkey" PRIMARY KEY ("id")
);

-- ───────────────────── UNIQUE CONSTRAINT & INDEX ─────────────────────
CREATE UNIQUE INDEX "blood_stocks_blood_type_key" ON "blood_stocks"("blood_type");

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "blood_stocks" ADD CONSTRAINT "blood_stocks_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ───────────── CHECK CONSTRAINT (validasi data, tidak dikelola Prisma) ─────────────
ALTER TABLE "blood_stocks"
    ADD CONSTRAINT "chk_stock_units" CHECK ("units" >= 0);


-- ################################ BAGIAN 7 ################################

-- ============================================================================
-- Ruang Donor - migration 7: serah terima darah (status "Darah sudah diambil").
--
-- AMAN untuk data lama: hanya MENAMBAH nilai enum dan kolom baru (semua boleh kosong).
-- Tidak ada DROP / DELETE / UPDATE. Permintaan lama tidak berubah.
-- ============================================================================

-- ─────────────────────────────── ENUM ───────────────────────────────
ALTER TYPE "RequestStatus" ADD VALUE IF NOT EXISTS 'COLLECTED';

-- ─────────────────────────────── KOLOM BARU ───────────────────────────────
ALTER TABLE "blood_requests"
    ADD COLUMN "collected_at" TIMESTAMPTZ(6),
    ADD COLUMN "collected_by_id" UUID,
    ADD COLUMN "collector_name" VARCHAR(120),
    ADD COLUMN "handover_key" VARCHAR(200),
    ADD COLUMN "handover_note" VARCHAR(300);

-- ─────────────────────────── FOREIGN KEY ───────────────────────────
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_collected_by_id_fkey" FOREIGN KEY ("collected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
