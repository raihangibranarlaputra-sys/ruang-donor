# ERD Ruang Donor (PostgreSQL)

Diagram ini memakai Mermaid — tampil otomatis di GitHub, VS Code (ekstensi *Markdown Preview Mermaid Support*), atau tempel ke https://mermaid.live.
Selain itu, setelah database dibuat, pgAdmin 4 bisa menggambar ERD dari tabel asli: klik kanan database → **ERD Tool** (lihat PANDUAN.md bagian 4).

```mermaid
erDiagram
    users ||--o| donor_profiles : "punya profil"
    users ||--o{ sessions : "login"
    users ||--o{ blood_requests : "membuat"
    users ||--o{ blood_request_responses : "menawarkan bantuan"
    users ||--o{ event_registrations : "mendaftar"
    users ||--o{ notifications : "menerima"
    users ||--o{ donation_events : "membuat (admin)"
    users ||--o{ audit_logs : "aktor"
    users ||--o{ password_reset_requests : "meminta / memproses (Developer)"
    users ||--o{ event_assignments : "Staff / Medis ditugaskan"
    users ||--o{ screening_submissions : "mengisi"
    donation_events ||--o{ event_assignments : "petugas"
    event_registrations ||--o| screening_submissions : "1 screening"
    event_registrations ||--o| tickets : "1 tiket QR"
    event_registrations ||--o| donations : "donor selesai"
    users ||--o{ tickets : "check-in oleh Staff"

    donor_profiles ||--o{ donations : "riwayat donor"
    hospitals ||--o{ blood_requests : "tujuan"
    hospitals ||--o{ donations : "lokasi"
    users ||--o{ self_donations : "jadwal donor mandiri"
    hospitals ||--o{ self_donations : "lokasi"
    self_donations |o--o| donations : "jadi donor selesai"
    users ||--o{ self_donations : "Staff mendaftarkan / Medis memeriksa"
    blood_requests ||--o{ blood_request_responses : "ditanggapi (alur lama, tidak dipakai lagi)"
    blood_requests ||--o{ donations : "dipenuhi lewat"
    blood_requests |o--o{ self_donations : "jadwal donor untuk permintaan"
    users |o--o{ blood_stocks : "Admin terakhir mengubah stok"
    donation_events ||--o{ event_registrations : "peserta"
    donation_events ||--o{ donations : "hasil"

    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar name
        varchar phone UK "login utama, 08xxxxxxxxxx"
        varchar email UK "opsional (akun lama)"
        boolean must_change_password
        enum role "USER|ADMIN|STAFF|MEDIC|DEVELOPER"
        enum status "ACTIVE|SUSPENDED"
    }
    donor_profiles {
        uuid id PK
        uuid user_id FK,UK
        enum blood_type "A_POS..O_NEG"
        varchar city
        varchar district
        decimal latitude
        decimal longitude
        boolean is_available
        boolean is_verified
        date last_donation_date
    }
    hospitals {
        uuid id PK
        varchar name "UK bersama city"
        varchar city
        decimal latitude
        decimal longitude
    }
    blood_requests {
        uuid id PK
        uuid requester_id FK
        uuid hospital_id FK
        enum blood_type
        int units_needed
        int units_filled
        enum urgency
        enum status "PENDING|APPROVED|FULFILLED|READY|COLLECTED|REJECTED|CANCELLED"
        varchar letter_key "foto surat permintaan (privat)"
        varchar treating_hospital "RS tempat pasien dirawat (info)"
        timestamptz sample_received_at "sampel pasien diterima UDD"
        uuid sample_received_by_id FK "Staff UDD"
        timestamptz ready_at "darah siap diambil"
        uuid ready_by_id FK "Medis UDD"
        timestamptz collected_at "darah diserahkan ke pemohon"
        uuid collected_by_id FK "Staff UDD"
        varchar collector_name "nama yang mengambil"
        varchar handover_key "foto serah terima (privat, hanya Admin)"
        varchar handover_note
    }
    blood_request_responses {
        uuid id PK
        uuid request_id FK
        uuid donor_id FK "UK request_id+donor_id"
        enum status
    }
    donation_events {
        uuid id PK
        uuid created_by_id FK
        varchar slug UK
        varchar title
        timestamptz starts_at
        timestamptz ends_at
        int quota
        enum status
    }
    event_registrations {
        uuid id PK
        uuid event_id FK "UK event_id+user_id"
        uuid user_id FK
        enum status
    }
    donations {
        uuid id PK
        uuid donor_id FK "-> donor_profiles"
        uuid hospital_id FK
        uuid request_id FK
        uuid event_id FK
        timestamptz donated_at
        enum status
    }
    self_donations {
        uuid id PK
        uuid user_id FK
        uuid hospital_id FK
        date planned_for "tanggal rencana datang"
        enum status "SCHEDULED/CHECKED_IN/COMPLETED/DEFERRED/CANCELLED"
        varchar qr_token UK "isi QR, acak"
        timestamptz checked_in_at "dipindai Staff"
        uuid checked_in_by_id FK "Staff"
        date queue_date
        int queue_number "UK hospital_id+queue_date+queue_number"
        timestamptz examined_at "diperiksa Medis"
        uuid examined_by_id FK "Medis"
        uuid donation_id FK "UK, terisi saat selesai"
        uuid request_id FK "kosong = donor mandiri biasa"
    }
    blood_stocks {
        uuid id PK
        enum blood_type UK "satu baris per golongan"
        int units "jumlah kantong, minimal 0"
        uuid updated_by_id FK "Admin"
    }
    notifications {
        uuid id PK
        uuid user_id FK
        boolean is_read
    }
    health_tips {
        uuid id PK
        varchar title
        boolean is_active
    }
    sessions {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamptz expires_at
    }
    audit_logs {
        uuid id PK
        uuid actor_id FK
        varchar action
        varchar entity
        jsonb metadata "disaring: tanpa password/jawaban/token"
    }
    password_reset_requests {
        uuid id PK
        uuid user_id FK "null bila nomor tidak terdaftar"
        varchar phone
        varchar full_name "nama yang diketik peminta"
        varchar info "keterangan akun dari peminta"
        enum status "PENDING|COMPLETED|REJECTED"
        uuid handled_by_id FK "hanya Developer"
    }
    event_assignments {
        uuid id PK
        uuid event_id FK "UK event_id+user_id"
        uuid user_id FK "Staff atau Medis"
    }
    screening_submissions {
        uuid id PK
        uuid registration_id FK,UK
        uuid user_id FK
        uuid event_id FK
        text answers_enc "AES-256-GCM, bukan teks asli"
        enum status "SUBMITTED|NEEDS_MEDICAL|REVIEWED"
        enum outcome "ELIGIBLE|DEFERRED"
        text review_note_enc "terenkripsi"
    }
    tickets {
        uuid id PK
        uuid registration_id FK,UK
        varchar token UK "acak 256-bit, tanpa data pribadi"
        timestamptz checked_in_at "null = belum dipakai"
        uuid checked_in_by_id FK "Staff"
    }
    error_logs {
        uuid id PK
        varchar message "sudah disanitasi, maks 500"
        varchar route
        timestamptz created_at
    }
```

### View agregat untuk Developer

`screening_stats` (view, bukan tabel) berisi hanya `status`, `total`, `users` per status ditambah baris `ALL`.
Panel Developer membaca view ini saja. Role database `bloodconnect_dev_stats` (lihat `database/least_privilege.sql`) hanya diberi `SELECT` pada view ini.

## Pemetaan fitur UI → tabel

| Bagian UI (gambar referensi) | Sumber data |
|---|---|
| Statistik beranda: Pendonor Terdaftar / Donasi Terkumpul / Kegiatan Donor | `COUNT` dari `donor_profiles`, `donations` (COMPLETED), `donation_events` |
| Informasi Kegiatan / Kegiatan Mendatang / Daftar Sekarang | `donation_events`, `event_registrations` |
| Buat Permintaan Darah / Permintaan Terbaru (Pending, Disetujui, Terpenuhi) | `blood_requests`, `hospitals`, `self_donations` |
| Stok Darah (Admin mengisi, tampil di halaman Permintaan Darah) | `blood_stocks` |
| Dashboard pendonor (Total Donor, Riwayat Donor Terakhir, Status, Tips) | `donations`, `donor_profiles`, `health_tips`, `notifications` |
| Dashboard admin (Kelola Pengguna/Donor/Permintaan/Kegiatan/Laporan, grafik, golongan darah) | semua tabel + `audit_logs`; grafik memakai `GROUP BY` |
| Login (nomor HP) / sesi | `users`, `sessions` |
| Lupa password (diproses Developer) | `password_reset_requests`, `users`, `audit_logs` |
| Screening & tiket QR | `screening_submissions` (terenkripsi), `tickets`, `event_registrations` |
| Penugasan Staff / Medis, scan, check-in | `event_assignments`, `tickets` |
| Donor selesai, riwayat, badge, leaderboard | `donations` (satu per pendaftaran, diverifikasi Medis), `donor_profiles` |
| Control Panel Developer | `screening_stats` (view), hitungan tabel, `error_logs`, `audit_logs` |
