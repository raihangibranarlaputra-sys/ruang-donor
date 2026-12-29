# Ruang Donor

Aplikasi Next.js (App Router) + PostgreSQL + Prisma. Semua data (statistik, pendonor, permintaan darah, kegiatan, dashboard) dibaca dan ditulis ke PostgreSQL lewat backend Next.js — tidak ada data statis.

> **Server = laptop Developer.** Cara menjalankan di jaringan lokal (IP LAN, firewall, HTTPS untuk kamera, lupa password, batas privasi): **`docs/MENJALANKAN-SERVER.md`**.
> Aplikasi **tidak** dikonfigurasi untuk akses internet; hanya jaringan yang sama dengan laptop.

Ingin ikut berkontribusi? Baca **`CONTRIBUTING.md`**. Riwayat perubahan ada di **`CHANGELOG.md`**.

## Menjalankan (lokal)

**Windows, cara tercepat:** klik dua kali `setup.bat` (sekali), lalu `jalankan.bat`. Lihat `BACA-DULU.txt`. Cara manual ada di bawah.

1. Install **PostgreSQL** + **pgAdmin 4**, lalu buat user `bloodconnect_app` dan database `bloodconnect` — langkah lengkap di `docs/PANDUAN.md` (bagian 1–2).
2. Salin `.env.example` ke `.env`: isi `DATABASE_URL` dan **`SCREENING_ENC_KEY`** (buat dengan `npm run gen:key`, simpan cadangannya).
3. Jalankan:
   ```bash
   npm install            # postinstall otomatis menjalankan `prisma generate`
   npx prisma migrate dev # membuat / memperbarui semua tabel (server: `migrate deploy`)
   npm run db:seed        # data DEMO
   npm run dev:lan        # http://localhost:3000 dan http://<IP laptop>:3000 dari perangkat lain
   ```
4. (Opsional) Cek tipe TypeScript dan jalankan tes otomatis sebelum commit: `npm run typecheck` dan `npm test`.

## Akun demo (password: `Demo12345!`)

Masuk memakai **nomor HP** (email lama tetap bisa).

| Nomor HP | Peran |
|---|---|
| `081100000001` | Admin → `/admin` |
| `081100000002` | Developer → `/developer` |
| `081100000003` | Staff → `/staff` |
| `081100000004` | Petugas Medis → `/medis` |
| `081100000100` | Pendonor (Raihan) → `/dashboard` |

## Peran & hak akses

| Peran | Boleh | Tidak boleh |
|---|---|---|
| **User** | profil, daftar kegiatan, isi screening sendiri, tiket QR, riwayat, badge, leaderboard, membuat & membatalkan permintaan darah sendiri, melihat tips kesehatan | halaman peran lain |
| **Staff** | login, lihat kegiatan yang ditugaskan, pindai QR, check-in, daftarkan donor mandiri (antrian + struk), catat sampel darah pemohon, catat serah terima darah (foto bukti wajib) | melihat/ubah screening, panel Developer, kelola akun, reset password |
| **Petugas Medis** | tinjau screening peserta yang sudah check-in di kegiatannya, tandai donor selesai (termasuk donor mandiri dan donor untuk permintaan darah), nyatakan darah siap diambil | kelola akun, panel Developer |
| **Admin** | kelola kegiatan, permintaan (periksa surat, setujui atau tolak, lihat foto serah terima darah), pengguna, tips kesehatan, buat akun Staff/Medis, penugasan | membaca screening, reset password, panel Developer |
| **Developer** | statistik agregat, reset password (setelah verifikasi), status server/DB, error log, audit log, pratinjau User/Admin (simulasi) | membaca jawaban/kesehatan individual |

## Halaman

| URL | Isi |
|---|---|
| `/` | Beranda: statistik dari DB, kegiatan terdekat |
| `/permintaan-darah`, `/permintaan-darah/baru` | Daftar permintaan terbaru (bisa difilter menurut golongan darah) + form buat permintaan (wajib unggah foto surat, diproses di UDD PMI Provinsi Lampung), tombol "Saya bisa bantu" (pilih tanggal lalu dapat QR); pemohon dapat membatalkan permintaannya sendiri |
| `/kegiatan` | Kegiatan mendatang dan tab **Sudah Selesai** (riwayat), bisa dicari; daftar / batal daftar (dibatasi sesuai kuota kegiatan) |
| `/tentang` | Tentang Ruang Donor, FAQ seputar donor (`#faq`), kontak (`#kontak`), dan kebijakan privasi (`#privasi`, masih draf) |
| `/jadi-pendonor` | Pintasan: belum login → `/daftar`, sudah login → `/dashboard/profil` |
| `/masuk`, `/daftar` | Autentikasi (bcrypt + sesi di tabel `sessions`) |
| `/dashboard` (+ `riwayat`, `permintaan`, `profil`) | Dashboard pendonor, termasuk tips kesehatan |
| `/staff/serah-terima` | Staff mencatat darah diserahkan ke pemohon (foto wajib, hanya Admin yang bisa melihatnya) |
| `/admin` (+ `pengguna`, `permintaan`, `kegiatan`, `petugas`, `tips`, `statistik`, `stok`) | Dashboard admin: statistik, grafik, statistik perkembangan pendonor per bulan/tahun, setujui/tolak permintaan, buat dan edit kegiatan, kelola tips kesehatan, isi stok darah per golongan, akun & penugasan Staff/Medis |
| `/dashboard/tiket`, `/dashboard/pencapaian` | Screening, tiket QR, badge, leaderboard |
| `/lupa-password`, `/ganti-password` | Permintaan reset (diproses Developer) dan ganti password (semua sesi lama dicabut setelah password diganti) |
| `/staff` (+ `kegiatan/[id]`, `mandiri`, `sampel`) | Pemindai QR & check-in, donor mandiri, pencatatan sampel pemohon |
| `/medis` (+ `kegiatan/[id]`, `screening/[id]`, `mandiri`, `permintaan`) | Peserta check-in, tinjauan screening, donor selesai, antrian donor mandiri, darah siap diambil |
| `/developer` (+ `reset-password`, `audit`, `error-log`, `preview`) | Control Panel Developer (hanya agregat) |

Halaman error (`error.tsx`), halaman 404 (`not-found.tsx`), dan indikator memuat (`loading.tsx`) tersedia di `src/app/`.

## Struktur penting

```
prisma/schema.prisma     model & relasi        prisma/seed.ts   data DEMO
src/lib/prisma.ts        client tunggal         src/lib/auth.ts  hash password + sesi + guard
src/app/actions.ts       Server Actions (validasi zod + cek peran + audit log)
database/schema.sql      SQL setara untuk pgAdmin       docs/   ERD & panduan
```

## Keamanan yang diterapkan

- `DATABASE_URL` hanya di server; semua akses DB lewat Route Handler / Server Component / Server Action.
- Cek peran di server (`requireRole`/`requireStaff`/`requireMedic`/`requireDeveloper` di layout dan lagi di setiap Server Action / API).
- Screening dienkripsi AES-256-GCM; Developer hanya membaca view agregat `screening_stats` (opsional: role DB terbatas, `database/least_privilege.sql`).
- Tiket QR: token acak 256-bit, hanya valid untuk kegiatan & harinya, check-in atomik (tidak bisa dipakai dua kali, aman dari scan paralel).
- Password sementara hanya dibuat Developer, tampil sekali, wajib diganti; tidak masuk audit log. Rate limit login/daftar/lupa password.
- Sesi: token acak di cookie httpOnly; DB hanya menyimpan hash SHA-256-nya. Semua sesi lama dicabut saat password diganti.
- Data pendonor di halaman publik: nama, golongan darah, kecamatan. Nama pasien tidak ditampilkan. Lokasi disimpan sebagai titik perkiraan kecamatan.

## Upload gambar
Foto profil dan gambar kegiatan: lihat `docs/UPLOAD-GAMBAR.md`. File disimpan di `storage/uploads` (ikut dicadangkan bersama database).

## Belum ada (disarankan sebelum production)

Akses dari internet (sengaja belum dikonfigurasi), verifikasi nomor HP lewat OTP (sengaja tidak memakai SMS), notifikasi email/WhatsApp, tes otomatis untuk alur halaman dan database (tes yang ada baru mencakup fungsi di `src/lib`), dan finalisasi teks Kebijakan Privasi sesuai UU PDP (saat ini masih draf). Rate limiter bersifat memori proses (reset saat server restart, cukup untuk satu laptop).
