# Panduan Kontribusi

Terima kasih sudah ikut mengembangkan Ruang Donor.

## Alur kerja

1. Ambil perubahan terbaru: `git pull origin main`.
2. Buat branch baru dari `main`, beri nama sesuai isi pekerjaan:
   `feat/nama-fitur`, `fix/nama-bug`, `docs/nama-dokumen`.
3. Kerjakan perubahan kecil dan fokus, satu tujuan per commit.
4. Jalankan `npm run typecheck` dan `npm test` sebelum push.
5. Push branch, lalu buat Pull Request ke `main` memakai template yang tersedia.
6. Minta minimal satu anggota tim meninjau sebelum di-merge.

## Format pesan commit

Gunakan format `jenis: ringkasan singkat dalam bahasa Indonesia`.

| Jenis | Dipakai untuk |
|---|---|
| `feat` | fitur baru |
| `fix` | perbaikan bug |
| `refactor` | merapikan kode tanpa mengubah perilaku |
| `docs` | dokumentasi |
| `chore` | pengaturan, dependensi, script |

Contoh: `feat: tambah filter golongan darah di permintaan darah`

## Aturan penting

- Jangan commit `.env`, kunci enkripsi, atau data pribadi pendonor. Gunakan `.env.example` sebagai acuan.
- Perubahan skema database harus lewat migrasi Prisma (`npx prisma migrate dev`) dan memperbarui `docs/ERD.md` bila perlu.
- Cek peran (`requireRole` dan sejenisnya) wajib dilakukan di server untuk setiap Server Action / API baru.
- Jangan menampilkan data screening atau kesehatan individual di luar peran yang berhak.
