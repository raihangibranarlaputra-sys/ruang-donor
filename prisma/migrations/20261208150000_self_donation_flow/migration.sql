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
