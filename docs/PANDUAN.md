# Panduan Database BloodConnect — PostgreSQL + pgAdmin 4 + Prisma + Next.js

Isi paket:

```
prisma/schema.prisma                         model & relasi (sumber kebenaran)
prisma/migrations/20261113000000_init/       migration awal (SQL)
prisma/migrations/20261114000000_roles_screening_tickets/  migration revisi (role, screening, tiket, reset password)
prisma/seed.ts                               seed data DEMO
database/schema.sql                          SQL schema lengkap (Bagian 1 dasar + Bagian 2 revisi) untuk Query Tool pgAdmin
database/least_privilege.sql                 role DB terbatas untuk panel Developer
docs/MENJALANKAN-SERVER.md                   laptop sebagai server, IP LAN, reset password, batas privasi
docs/ERD.md                                  ERD (Mermaid) + pemetaan UI → tabel
src/lib/prisma.ts, src/lib/auth.ts           koneksi DB & autentikasi
src/app/api/auth/*, src/app/api/donors       contoh Route Handler
.env.example                                 contoh DATABASE_URL
```

## 1. Instal PostgreSQL & pgAdmin 4

1. Unduh installer PostgreSQL (versi 14 ke atas, disarankan 16) dari postgresql.org/download. Installer Windows/macOS sudah menyertakan **pgAdmin 4**.
2. Saat instalasi, catat **password user `postgres`** dan port (default `5432`).

## 2. Membuat database di pgAdmin 4

1. Buka pgAdmin 4 → expand **Servers** → klik kanan **PostgreSQL 16** → *Connect* (masukkan password `postgres`).
2. Buat **user aplikasi** (jangan pakai superuser `postgres` untuk aplikasi):
   klik kanan **Login/Group Roles → Create → Login/Group Role**
   - tab *General*: Name = `bloodconnect_app`
   - tab *Definition*: isi password kuat
   - tab *Privileges*: aktifkan **Can login**; **Superuser = No**. Untuk menjalankan `prisma migrate dev` di lokal, aktifkan juga **Can create databases** (Prisma memakai *shadow database*).
3. Buat database: klik kanan **Databases → Create → Database**
   - Database = `bloodconnect`, Owner = `bloodconnect_app`, Encoding = `UTF8` → **Save**.
4. Buka **Query Tool** pada database `bloodconnect` (klik database → ikon Query Tool / Alt+Shift+Q), lalu jalankan:
   ```sql
   GRANT ALL ON SCHEMA public TO bloodconnect_app;
   ```
   (PostgreSQL 15+ tidak lagi memberi hak CREATE di schema `public` ke user biasa. Jika database dimiliki `bloodconnect_app` biasanya sudah cukup, tapi perintah ini aman dijalankan.)

## 3. Membuat tabel — pilih SALAH SATU jalur

**Jalur A (disarankan): Prisma migration.** Lihat bagian 5–6. Prisma yang membuat & mencatat riwayat struktur database.

**Jalur B: SQL manual lewat pgAdmin.** Di Query Tool, *Open File* → pilih `database/schema.sql` → **Execute (F5)**. Jangan menjalankan jalur A dan B pada database yang sama.
File ini sudah memuat **kedua** migration (dasar + revisi) dan hasilnya identik dengan jalur A. Pakai hanya pada database **kosong**.
Jika setelah jalur B Anda ingin beralih ke Prisma migration, tandai keduanya sudah diterapkan:
`npx prisma migrate resolve --applied 20261113000000_init` lalu `npx prisma migrate resolve --applied 20261114000000_roles_screening_tickets`

## 4. Melihat ERD & data di pgAdmin 4

- **ERD Tool**: klik kanan database `bloodconnect` → **ERD Tool** → gunakan *Generate ERD* untuk menggambar diagram dari tabel yang sudah ada.
- **Lihat data**: Schemas → public → Tables → klik kanan tabel → **View/Edit Data → All Rows**.
- Diagram versi dokumen ada di `docs/ERD.md`.

## 5. Menghubungkan Next.js ke PostgreSQL

1. Di root proyek Next.js, salin folder `prisma/`, `src/lib/`, `src/app/api/`, dan `.env.example` dari paket ini (sesuaikan jika proyek tidak memakai `src/`).
2. Pasang dependensi (Prisma dipin ke versi 6 agar `url = env("DATABASE_URL")` di `schema.prisma` berlaku; Prisma 7 memakai `prisma.config.ts` sehingga konfigurasinya berbeda):
   ```bash
   npm i @prisma/client@6 bcryptjs zod server-only
   npm i -D prisma@6 tsx @types/bcryptjs
   ```
3. Tambahkan di `package.json`:
   ```json
   "scripts": {
     "db:migrate": "prisma migrate dev",
     "db:deploy": "prisma migrate deploy",
     "db:seed": "tsx prisma/seed.ts",
     "db:studio": "prisma studio"
   },
   "prisma": { "seed": "tsx prisma/seed.ts" }
   ```
4. Salin `.env.example` → `.env`, isi `DATABASE_URL`, dan pastikan `.env` ada di `.gitignore`:
   ```
   DATABASE_URL="postgresql://bloodconnect_app:PASSWORD@localhost:5432/bloodconnect?schema=public"
   ```
5. Pastikan di `tsconfig.json` ada alias `"@/*": ["./src/*"]` (default `create-next-app`).

**Aturan keamanan yang sudah diterapkan di kode:**
- `DATABASE_URL` tidak berawalan `NEXT_PUBLIC_`, jadi tidak pernah masuk bundle frontend.
- `src/lib/prisma.ts` dan `src/lib/auth.ts` hanya dipakai di server (`auth.ts` memakai `import "server-only"`; build gagal bila ter-import dari komponen client).
- Semua akses data lewat Route Handler / Server Component / Server Action. Komponen client hanya memanggil `fetch("/api/...")`.
- Query mentah memakai `Prisma.sql` (parameter ter-bind), bukan string concat.

## 6. Migration & seed

```bash
# Terapkan migration awal ke database bloodconnect (membuat semua tabel)
npx prisma migrate dev

# Isi data DEMO
npm run db:seed
```

Akun demo (password semua: `Demo12345!`) — masuk dengan nomor HP, daftar lengkapnya ada di `README.md` dan `docs/MENJALANKAN-SERVER.md`.

**Mengubah struktur di kemudian hari:** edit `prisma/schema.prisma`, lalu
```bash
npx prisma migrate dev --name tambah_kolom_xyz
```
Prisma membuat folder migration baru; commit ke Git. Di server production gunakan `npx prisma migrate deploy` (tidak pernah `migrate dev`/`reset`).

> CHECK constraint (berat ≥ 45 kg, `units_needed > 0`, `ends_at > starts_at`, rentang koordinat) ada di migration awal. Prisma tidak mengelola CHECK, jadi jika Anda membuat migration baru yang mengubah tabel terkait, periksa SQL yang dihasilkan agar constraint tidak hilang.

## 7. Autentikasi

- **Password**: di-hash dengan bcrypt (cost 12), batas 72 byte, tidak pernah disimpan/dikirim dalam bentuk asli.
- **Session**: token acak 256-bit disimpan di cookie `httpOnly`, `SameSite=Lax`, `Secure` di production. Di tabel `sessions` hanya tersimpan **hash SHA-256** token, jadi kebocoran isi DB tidak membocorkan sesi aktif. Masa berlaku 7 hari; logout menghapus barisnya.
- **Endpoint**: `POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/staff/scan` (khusus Staff).
- **Proteksi halaman**: panggil `requireUser()`, `requireRole(...)`, `requireStaff()`, `requireMedic()`, `requireAdmin()` atau `requireDeveloper()` di awal Server Component / layout halaman dashboard (`/dashboard`, `/admin`). Cek peran dilakukan di server, bukan hanya menyembunyikan menu.
- Login memakai pesan error yang sama untuk email salah/password salah dan menjalankan hash palsu agar waktu respons seragam.
- **Login** memakai nomor HP (atau email lama). Ada rate limit di login, daftar, dan lupa password.
- **Reset password** hanya oleh Developer setelah verifikasi manual (lihat `MENJALANKAN-SERVER.md` bagian 4). Tidak memakai email/SMS.
- Pembersihan berkala sesi kedaluwarsa (opsional): `DELETE FROM sessions WHERE expires_at < now();`.
- Alternatif yang juga kompatibel dengan Next.js + PostgreSQL: **Auth.js (NextAuth)** dengan Prisma adapter. Implementasi di sini sengaja ringan dan tanpa ketergantungan layanan luar.

## 8. Contoh pemakaian data (bukan data statis)

- Beranda (statistik): `await Promise.all([prisma.donorProfile.count(), prisma.donation.count({ where: { status: "COMPLETED" } }), prisma.donationEvent.count({ where: { status: { in: ["PUBLISHED","ONGOING"] } } })])`
- Cari Donor: `GET /api/donors?bloodType=O_POS&lat=-5.39&lng=105.26&maxKm=10` (sudah disediakan).
- Kegiatan mendatang: `prisma.donationEvent.findMany({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 3 })`
- Permintaan terbaru: `prisma.bloodRequest.findMany({ include: { hospital: true }, orderBy: { createdAt: "desc" }, take: 5 })`
- Dashboard admin, golongan darah: `prisma.donorProfile.groupBy({ by: ["bloodType"], _count: true })`

Mapping golongan darah di UI: `A_POS`→A+, `A_NEG`→A-, `B_POS`→B+, `B_NEG`→B-, `AB_POS`→AB+, `AB_NEG`→AB-, `O_POS`→O+, `O_NEG`→O-. Status permintaan: `PENDING`→Pending, `APPROVED`→Disetujui, `FULFILLED`→Terpenuhi.

## 9. Pemecahan masalah

| Gejala | Penyebab / solusi |
|---|---|
| `P1001 Can't reach database server` | Layanan PostgreSQL belum jalan, host/port salah di `DATABASE_URL`. |
| `P1000 Authentication failed` | Password salah, atau karakter khusus belum di-URL-encode. |
| `permission denied for schema public` | Jalankan `GRANT ALL ON SCHEMA public TO bloodconnect_app;` sebagai `postgres`. |
| `P3014 / shadow database` saat `migrate dev` | Beri role `bloodconnect_app` hak **Can create databases**. |
| `P3009 / drift detected` | Tabel dibuat manual (jalur B) lalu memakai `migrate dev`: jalankan `migrate resolve --applied` (bagian 3). |
| `SCREENING_ENC_KEY` error | Isi di `.env` dengan 32 byte acak (`npm run gen:key`). |
| `gen_random_uuid() does not exist` | PostgreSQL < 13: jalankan `CREATE EXTENSION IF NOT EXISTS pgcrypto;` |
