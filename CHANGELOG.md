# Changelog

Semua perubahan penting pada Ruang Donor dicatat di sini.

## [Belum dirilis]

### Ditambahkan
- Donor mandiri: pendonor memilih UDD PMI atau rumah sakit dan tanggal sendiri (`/dashboard/mandiri`) dan mendapat QR. Staff memindai QR dan mendaftarkan pendonor (`/staff/mandiri`), nomor antrian dibuat per lokasi per hari dengan struk yang bisa dicetak. Petugas medis memeriksa dari antrian (`/medis/mandiri`) lalu menyatakan selesai atau menunda; riwayat, leaderboard, dan badge ikut terbarui. Tabel baru `self_donations`.
- Tips kesehatan di dashboard pendonor, beserta data demo dan pengelolaannya oleh Admin (`/admin/tips`).
- Admin dapat melihat daftar penawar bantuan pada permintaan darah.
- Tombol Hubungi via WhatsApp untuk penawar dan pemohon di halaman Kelola Permintaan, dengan teks pesan yang sudah terisi.
- Admin dapat menandai penawar sudah donor untuk sebuah permintaan darah: donor tercatat di riwayat, badge, dan leaderboard pendonor, kantong terpenuhi bertambah, dan status permintaan otomatis jadi Terpenuhi saat kantong penuh.
- Filter golongan darah di halaman permintaan darah.
- Pemohon dapat membatalkan permintaan darahnya sendiri.
- FAQ seputar donor di halaman Tentang.
- Halaman 404, halaman error, indikator memuat, dan ikon aplikasi.
- UDD PMI dan rumah sakit Bandar Lampung pada pilihan fasilitas.
- Email kontak resmi tim di halaman Tentang.
- Script `typecheck`, workflow CI, template Pull Request, `CONTRIBUTING.md`, dan `CHANGELOG.md`.

### Diubah
- Fitur Cari Donor dihapus (halaman, API, query, menu navbar, footer, akses cepat, dan bagian pencarian di beranda); hero beranda disesuaikan.
- Warna badge status riwayat donor di dashboard disesuaikan dengan statusnya.
- Kebijakan privasi disesuaikan dengan perilaku aplikasi.
- README diperbarui (halaman dan fitur terbaru, daftar "Belum ada").

### Diperbaiki
- Pendaftaran kegiatan tidak lagi bisa melebihi kuota.
- Validasi tanggal dibutuhkan pada permintaan darah.
- `unitsFilled` di-reset ketika status permintaan keluar dari FULFILLED.
- Semua sesi lama dicabut setelah password diganti.
- Bucket rate limit kedaluwarsa dibuang agar memori tidak membengkak.
- `sharp` ditambahkan sebagai dependensi langsung agar upload gambar tidak gagal.
