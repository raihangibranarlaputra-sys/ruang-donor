# Upload Gambar (Foto Profil & Gambar Kegiatan)

## Siapa boleh apa
| Aksi | Siapa |
|---|---|
| Upload / ganti / hapus **gambar kegiatan** | Hanya **Admin** (halaman Kelola Kegiatan) |
| Upload / ganti / hapus **foto profil** | Setiap pengguna, hanya untuk **fotonya sendiri** (Dashboard > Profil) |
| Melihat gambar kegiatan | Siapa saja (halaman publik) |
| Melihat foto profil pendonor | Hanya pengguna yang sudah login |

## Aturan file
- Format: JPG, JPEG, PNG, WEBP. Maksimal 5 MB.
- Dicek di browser (pesan langsung) dan diulang di server. Server memeriksa **isi file**, bukan hanya nama/ekstensi:
  file palsu (mis. HTML atau PDF yang diganti nama jadi .png) ditolak.
- Setiap gambar dibaca penuh lalu disimpan ulang sebagai WEBP baru: metadata kamera dan lokasi GPS ikut terbuang,
  dan gambar dikecilkan (kegiatan maks 1600 px, foto profil maks 768 px).

## Tempat penyimpanan
- File disimpan di **disk laptop server**, di folder `storage/uploads` (bisa diubah lewat `UPLOAD_DIR` di `.env`).
  - `storage/uploads/events/<id-kegiatan>/<nama-acak>.webp`
  - `storage/uploads/avatars/<id-pengguna>/<nama-acak>.webp`
- Database hanya menyimpan **alamat file** di kolom yang sudah ada: `users.avatar_url` dan `donation_events.image_url`.
  Tidak ada perubahan struktur database, jadi **tidak ada migrasi baru**.
- Gambar dibuka lewat `/api/files/...`. Alamat itu hanya melayani file berpola tetap (tidak bisa dipakai membaca file lain di komputer).
- Nama file acak dan berganti setiap kali gambar diganti. File lama otomatis dihapus.

## PENTING: cadangan
Folder `storage/uploads` **bukan bagian database**. Saat memindahkan/mencadangkan aplikasi,
salin folder `storage` bersama cadangan database. Kalau folder ini hilang, data akun/kegiatan tetap ada,
tetapi gambar kembali ke tampilan awal (inisial / placeholder).

## Catatan teknis
- Endpoint: `POST/DELETE /api/events/<id>/image` (Admin), `POST/DELETE /api/me/avatar` (pemilik akun).
- Pembatasan: 30 unggahan per 10 menit per akun. Setiap upload/hapus tercatat di audit log
  (`EVENT_IMAGE_SET/DELETE`, `AVATAR_SET/DELETE`).
- Pengolah gambar memakai pustaka `sharp` (terpasang otomatis lewat `npm install`).
