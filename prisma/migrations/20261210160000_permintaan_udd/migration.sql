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
