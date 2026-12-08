# Menjalankan BloodConnect di Laptop Developer (Server Lokal)

> **Cara tercepat (Windows):** klik dua kali `MULAI.bat`. File itu menyiapkan semuanya pada pemakaian pertama dan langsung menyalakan aplikasi pada pemakaian berikutnya. `setup.bat` dan `jalankan.bat` tetap ada sebagai alternatif.


Laptop Developer berperan sebagai server. Arsitekturnya tetap: **Next.js + PostgreSQL (dikelola lewat pgAdmin 4) + Prisma**.
Tidak ada layanan cloud, tidak ada email, tidak ada SMS.

> **Penting, jujur soal jangkauan:** secara bawaan aplikasi hanya bisa dibuka dari **jaringan yang sama** (satu Wi-Fi / LAN dengan laptop).
> Aplikasi **belum bisa diakses dari internet**. Mengaktifkan akses internet (port forwarding, tunnel, domain) adalah langkah terpisah
> yang belum dikonfigurasi dan punya risiko keamanan sendiri. Selama laptop mati, tidur, atau jendela server ditutup, aplikasi tidak bisa dibuka siapa pun.

---

## 0. Cara tercepat di Windows (tanpa mengetik perintah)

Syarat: **Node.js** (nodejs.org, versi LTS) dan **PostgreSQL** sudah terpasang dan menyala.

1. Klik dua kali **`setup.bat`** (hanya sekali). Ia akan:
   - memasang pustaka,
   - meminta host, port, dan password user `postgres` (dipakai sekali untuk membuat user + database aplikasi, tidak disimpan),
   - membuat user `bloodconnect_app` dan database `bloodconnect`,
   - menulis `.env` lengkap dengan kunci enkripsi baru,
   - membuat semua tabel dan mengisi akun demo.
   Bila database `bloodconnect` sudah berisi tabel (mis. percobaan sebelumnya yang gagal), ia bertanya dulu; ketik `YA` untuk mengosongkannya, atau Enter untuk membatalkan tanpa mengubah apa pun.
2. Klik dua kali **`jalankan.bat`** untuk menyalakan aplikasi, lalu buka `http://localhost:3000`.
3. Besok-besok cukup `jalankan.bat`. Jangan ulang `setup.bat` kecuali ingin mengosongkan database.

Bagian di bawah ini adalah cara manual dan penjelasan rinci, bila ingin tahu apa yang dilakukan `setup.bat`.

---

## 1. Persiapan sekali saja

1. Pasang **Node.js 20+** dan **PostgreSQL 16 + pgAdmin 4**. Buat user `bloodconnect_app` dan database `bloodconnect` (langkah lengkap: `docs/PANDUAN.md` bagian 1–2).
2. Salin `.env.example` menjadi `.env`, lalu isi:

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | Alamat database, mis. `postgresql://bloodconnect_app:PASSWORD@localhost:5432/bloodconnect?schema=public` |
| `SCREENING_ENC_KEY` | **Wajib.** Kunci enkripsi jawaban screening. Buat dengan `npm run gen:key`, tempel hasilnya. **Simpan cadangannya** di tempat aman. Kalau kunci hilang/berubah, jawaban screening lama tidak bisa dibuka lagi. |
| `APP_HOST` | `0.0.0.0` = bisa diakses perangkat lain di jaringan yang sama. `127.0.0.1` = hanya laptop ini. |
| `APP_PORT` | Port aplikasi, bawaan `3000`. |
| `ALLOWED_DEV_ORIGINS` | (Opsional) hostname/IP tambahan untuk mode dev, dipisah koma. IP LAN laptop sudah otomatis. |
| `COOKIE_SECURE` | `false` bila diakses lewat `http://`. Isi `true` **hanya** bila memakai HTTPS (bagian 5). |
| `DEVELOPER_STATS_DATABASE_URL` | (Opsional, disarankan) koneksi role database terbatas untuk panel Developer (bagian 6). |
| `APP_PUBLIC_URL` | (Opsional) hanya ditampilkan di panel Developer. Kosongkan bila belum ada akses internet. |

   Tidak ada alamat `localhost` yang ditulis permanen di kode; semua alamat berasal dari variabel di atas.

3. Pasang dependensi dan buat tabel:
   ```bash
   npm install
   npx prisma migrate deploy      # membuat/ memperbarui tabel lewat Prisma
   npm run db:seed                # (opsional) data DEMO
   ```
   Alternatif tanpa Prisma: jalankan `database/schema.sql` di Query Tool pgAdmin pada database **kosong** (Jalur B di `PANDUAN.md`).

### Bila database lama sudah berisi data
`npx prisma migrate deploy` hanya **menambah** kolom/tabel; akun, nama, email, dan riwayat donor tidak dihapus.
Satu-satunya perubahan data lama: **semua nomor HP lama di tabel pengguna dikosongkan** (termasuk nomor yang ganda atau berformat campur-campur), supaya tidak ada nomor yang bentrok.
Akun lama tetap bisa masuk dengan **email**, lalu mengisi nomor HP sendiri di halaman Profil. Pengguna baru mendaftar sendiri dengan nomor HP masing-masing. Setiap nomor HP hanya bisa dipakai satu akun.
**Cadangkan database dulu** (pgAdmin → klik kanan database → *Backup…*) sebelum migrasi pada data asli.

---

## 2. Menjalankan server

```bash
npm run dev:lan       # mode pengembangan, bisa dibuka perangkat lain di jaringan yang sama
# atau, lebih ringan dan stabil untuk dipakai sungguhan:
npm run build
npm run start:lan
```

Setelah jalan, terminal menampilkan alamat, contoh:
```
Di laptop ini : http://localhost:3000
Dari HP/laptop lain (satu Wi-Fi/LAN): http://192.168.1.23:3000
```
Perangkat lain membuka alamat `http://<IP laptop>:<port>` itu. Mencari IP laptop manual: Windows `ipconfig` (IPv4 Address), macOS/Linux `ip addr` atau `ifconfig`.

**Windows Firewall:** jika perangkat lain tidak bisa membuka, izinkan port aplikasi (PowerShell sebagai Administrator):
```powershell
New-NetFirewallRule -DisplayName "BloodConnect" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```
Pastikan jaringan Wi-Fi diset sebagai *Private*. Jangan membuka port ini di jaringan publik.

Untuk menutup server: tekan `Ctrl + C` di terminal.

---

## 3. Akun demo (password semua: `Demo12345!`)

Setelah `npm run db:seed`. **Hapus/ganti sebelum dipakai sungguhan.**

| Peran | Masuk dengan | Halaman |
|---|---|---|
| Admin | `081100000001` | `/admin` |
| Developer | `081100000002` | `/developer` |
| Staff | `081100000003` | `/staff` |
| Petugas Medis | `081100000004` | `/medis` |
| Pendonor contoh | `081100000100` (Raihan) | `/dashboard` |

Email demo (`admin@`, `developer@`, `staff@`, `medis@`, `raihan@` + `demo.bloodconnect.id`) juga masih bisa dipakai untuk masuk.

---

## 4. Lupa password (tanpa email / SMS / Gmail)

Alurnya sepenuhnya ditangani **Developer**; Admin dan Staff tidak bisa mereset password.

1. Pengguna membuka **Lupa password** di halaman masuk, mengisi nomor HP dan keterangan akun (nama, kecamatan, dsb.).
   Pesan yang tampil sama untuk nomor terdaftar maupun tidak, jadi nomor orang lain tidak bisa ditebak.
2. Developer membuka `/developer/reset-password`, **memverifikasi sendiri** bahwa peminta benar pemilik akun
   (misalnya menghubungi nomor itu lewat cara yang Developer pilih, atau bertemu langsung).
3. Jika yakin, Developer menekan **Buat password sementara**. Password sementara tampil **satu kali** di layar, lalu hilang.
   Developer menyampaikannya **langsung** kepada pengguna. Password sementara tidak disimpan dalam bentuk asli di mana pun (database hanya menyimpan hash) dan tidak masuk audit log.
4. Pengguna masuk dengan password sementara, lalu **wajib** membuat password baru sebelum bisa memakai fitur lain. Semua sesi lama akun itu dicabut.
5. Bila tidak yakin, Developer menekan **Tolak**.

Audit log hanya mencatat *siapa memproses permintaan siapa dan kapan*, tanpa password.

---

## 5. Kamera pemindai QR (Staff)

Browser hanya mengizinkan kamera pada alamat yang **aman**: `https://…` atau `http://localhost`.
Karena itu server BloodConnect melayani **dua alamat di port yang sama**; saat dinyalakan, jendela hitam menampilkan keduanya:

- `http://192.168.x.x:3000` untuk membuka web biasa.
- `https://192.168.x.x:3000` untuk **scan kamera di HP** (alamat yang sama, hanya awalnya `https`).

Cara pakai di HP Staff:

1. Buka alamat `https://…` di atas. Pertama kali muncul peringatan "koneksi tidak privat". Itu wajar karena sertifikatnya dibuat sendiri oleh laptop. Pilih **Lanjutkan** (Chrome: *Advanced → Proceed*). Cukup sekali per HP.
2. Masuk sebagai Staff, buka kegiatan, lalu izinkan akses **Kamera**. Kamera menyala otomatis dan QR terbaca sendiri saat diarahkan.
3. Bila halaman pemindai terbuka lewat `http://`, ada tombol **Buka pemindai kamera (HTTPS)** yang langsung memindahkan ke alamat yang benar.

Staff hanya bisa memindai kegiatan yang **ditugaskan** kepadanya. Saat membuat kegiatan baru, Admin mencentang Staff pada bagian "Tugaskan petugas" (kegiatan lama: menu Kelola Petugas). Tiket kegiatan yang belum ditugaskan akan dijawab "asli, tetapi untuk kegiatan lain yang belum ditugaskan ke akunmu".

Cadangan bila kamera bermasalah: **ketik kode tiket** manual (kode ada di bawah QR pada tiket peserta).

Catatan:
- Sertifikat disimpan di folder `.certs` dan dibuat ulang otomatis bila IP laptop berubah. Tidak perlu internet.
- `COOKIE_SECURE` tetap `false`: login berlaku di alamat http maupun https.

---

## 6. Akses database dengan hak minimum untuk panel Developer (disarankan)

Panel Developer hanya membutuhkan **angka agregat** screening. Agar itu ditegakkan sampai tingkat database:

1. Buka `database/least_privilege.sql`, ganti `GANTI_PASSWORD_KUAT`, jalankan di pgAdmin sebagai `postgres` pada database `bloodconnect`.
2. Isi `DEVELOPER_STATS_DATABASE_URL` di `.env` dengan role `bloodconnect_dev_stats`, lalu restart server.

Role ini **hanya** boleh `SELECT` pada view `screening_stats` (kolom: status, total, users). Membaca tabel `screening_submissions`, `users`, dsb. ditolak PostgreSQL dengan `permission denied`.
Panel Developer menampilkan status "role database terbatas aktif" bila variabel ini terisi.

---

## 7. Batas privasi yang perlu dipahami (jujur)

- **Lewat aplikasi**, Developer tidak punya halaman, API, atau fungsi untuk membaca jawaban screening seseorang. Hanya angka: Total Screening, Menunggu Pemeriksaan, Perlu Pemeriksaan Medis, Sudah Ditinjau, dan jumlah pengguna yang mengisi.
- Jawaban screening **dienkripsi** (AES-256-GCM) sebelum masuk database; yang terlihat di pgAdmin hanya teks acak. Hanya Petugas Medis yang ditugaskan di kegiatan itu, dan hanya untuk peserta yang sudah check-in, yang dapat membukanya. Setiap pembukaan tercatat di audit log.
- **Namun** pemilik laptop secara teknis memegang `.env` (termasuk kunci enkripsi) dan akses langsung ke PostgreSQL. Orang dengan kedua hal itu *bisa* mendekripsi data bila sengaja mau.
  Perlindungan di sini adalah **kontrol aplikasi + enkripsi + role database terbatas**, bukan jaminan mutlak terhadap pemilik server. Kunci `SCREENING_ENC_KEY` sebaiknya hanya ada pada orang yang memang berwenang, dan `.env` jangan pernah dikirim/di-commit.
- Error log hanya menyimpan pesan yang sudah dibersihkan (tanpa nomor HP, email, token, URL database). Untuk rute sensitif (screening, tiket, medis, scan, password) hanya jenis errornya yang disimpan.

---

## 8. Alur operasional

1. **Admin** membuat kegiatan, membuat akun **Staff** dan **Petugas Medis** (`/admin/petugas`), dan menugaskan mereka ke kegiatan.
2. **Pendonor** daftar dengan nomor HP, melengkapi profil, mendaftar kegiatan, mengisi **screening**, lalu mendapat **tiket QR** (kode acak, berlaku hanya untuk kegiatan dan harinya).
3. **Staff** memindai QR: hanya melihat status tiket, nama peserta, dan nama kegiatan, lalu menekan check-in. Tiket yang sudah check-in ditolak bila dipindai lagi.
4. **Petugas Medis** meninjau screening peserta yang sudah check-in dan menetapkan layak/ditunda.
5. Hanya **Petugas Medis** yang dapat menekan **Tandai donor selesai**. Saat itu riwayat donor, jumlah donor, leaderboard, dan badge pendonor diperbarui. Check-in saja tidak menambah donor.

---

## 9. Pemecahan masalah

| Gejala | Penyebab / solusi |
|---|---|
| HP tidak bisa membuka alamat laptop | Beda jaringan; firewall belum mengizinkan port; `APP_HOST` masih `127.0.0.1`; IP laptop berubah (cek lagi dengan `ipconfig`). |
| Halaman terbuka tetapi tombol/formulir tidak bereaksi (mode dev) | IP/hostname belum diizinkan: tambahkan ke `ALLOWED_DEV_ORIGINS`, restart. Atau pakai `npm run build` + `npm run start:lan`. |
| `SCREENING_ENC_KEY` error saat membuka screening | Variabel belum diisi atau bukan 32 byte (64 karakter hex). Jalankan `npm run gen:key`. |
| Tidak bisa login setelah `COOKIE_SECURE="true"` di `http://` | Cookie aman tidak dikirim lewat http. Kembalikan ke `false`, atau pakai HTTPS. |
| Kamera Staff tidak muncul | Lihat bagian 5. |
| `P3009 ... failed migrations` | Migrasi pernah gagal di tengah jalan. Paling mudah: klik `setup.bat` lagi dan ketik `YA` saat ditanya (mengosongkan database `bloodconnect` lalu membangunnya ulang). Cara manual: `npx --no-install prisma migrate reset --force`. |
| `npx` menanyakan "Need to install the following packages" | Terminal tidak berada di folder proyek (tidak ada `node_modules`). Batalkan (Ctrl + C) dan masuk ke folder yang berisi `package.json`. |
