-- =====================================================================
-- BloodConnect — akses database dengan hak minimum untuk panel Developer
-- =====================================================================
-- Tujuan: panel Developer hanya boleh membaca ANGKA agregat screening,
-- bukan jawaban/keluhan individual.
--
-- Cara pakai (di pgAdmin → Query Tool, login sebagai superuser "postgres",
-- sambil membuka database "bloodconnect"):
--   1. Ganti GANTI_PASSWORD_KUAT di bawah dengan password acak yang panjang.
--   2. Jalankan seluruh isi file ini.
--   3. Isi di .env:
--        DEVELOPER_STATS_DATABASE_URL="postgresql://bloodconnect_dev_stats:GANTI_PASSWORD_KUAT@localhost:5432/bloodconnect?schema=public"
--   4. Restart server.
--
-- Prasyarat: migrasi sudah dijalankan (view "screening_stats" sudah ada).
-- File ini aman dijalankan berulang kali.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bloodconnect_dev_stats') THEN
    CREATE ROLE bloodconnect_dev_stats LOGIN PASSWORD 'GANTI_PASSWORD_KUAT'
      NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END $$;

-- Mulai dari nol: cabut semua hak, lalu beri hanya yang diperlukan.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM bloodconnect_dev_stats;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM bloodconnect_dev_stats;
REVOKE ALL ON SCHEMA public FROM bloodconnect_dev_stats;

DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO bloodconnect_dev_stats', current_database());
END $$;

GRANT USAGE ON SCHEMA public TO bloodconnect_dev_stats;

-- SATU-SATUNYA yang boleh dibaca: view agregat (kolom: status, total, users).
GRANT SELECT ON "screening_stats" TO bloodconnect_dev_stats;

-- Pastikan tabel screening tidak bisa dibaca langsung oleh peran ini.
REVOKE ALL ON "screening_submissions" FROM bloodconnect_dev_stats;
