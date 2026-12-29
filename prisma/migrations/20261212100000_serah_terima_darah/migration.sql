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
