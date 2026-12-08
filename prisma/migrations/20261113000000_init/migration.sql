-- ============================================================================
-- BloodConnect - PostgreSQL schema
-- Setara dengan prisma/schema.prisma (+ CHECK constraint tambahan).
-- (Migration awal Prisma - sama dengan database/schema.sql)
-- Butuh PostgreSQL 13+ (gen_random_uuid() bawaan).
-- ============================================================================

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
