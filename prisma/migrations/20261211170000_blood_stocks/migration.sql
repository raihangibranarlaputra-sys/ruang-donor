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
