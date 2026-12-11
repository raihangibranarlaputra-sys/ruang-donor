# Changelog

Semua perubahan penting pada Ruang Donor dicatat di sini.

## [Belum dirilis]

### Ditambahkan
- Donor mandiri: pendonor memilih UDD PMI atau rumah sakit dan tanggal sendiri (`/dashboard/mandiri`) dan mendapat QR. Staff memindai QR dan mendaftarkan pendonor (`/staff/mandiri`), nomor antrian dibuat per lokasi per hari dengan struk yang bisa dicetak. Petugas medis memeriksa dari antrian (`/medis/mandiri`) lalu menyatakan selesai atau menunda; riwayat, leaderboard, dan badge ikut terbarui. Tabel baru `self_donations`.
- Stok darah per golongan: Admin mengisi jumlah kantong di `/admin/stok` (stok di bawah 5 ditandai menipis, golongan yang belum diisi tampil "Belum diisi"), dan stok tampil di halaman Permintaan Darah. Tabel baru `blood_stocks`; setiap perubahan dicatat di audit log.
- Tips kesehatan di dashboard pendonor, beserta data demo dan pengelolaannya oleh Admin (`/admin/tips`).
- Permintaan darah diproses di UDD PMI Provinsi Lampung. Pemohon mengunggah foto surat permintaan (privat: hanya bisa dibuka pemohon, Admin, Staff, dan Medis) dan tidak lagi memilih rumah sakit; rumah sakit tempat pasien dirawat menjadi isian opsional, dan "Dibutuhkan sebelum" wajib diisi.
- Admin memeriksa surat lalu menyetujui atau menolak (alasan opsional). Saat disetujui, permintaan diumumkan lewat notifikasi ke pendonor bergolongan darah sama yang siap dihubungi dan sudah lewat 60 hari sejak donor terakhir, dan pemohon diberi langkah berikutnya (ambil sampel pasien, bawa ke UDD).
- Pendonor menekan "Saya bisa bantu", memilih tanggal sampai batas "Dibutuhkan sebelum", lalu mendapat QR donor mandiri ke UDD. Kolom baru `self_donations.request_id`; nomor HP pendonor tidak dibagikan.
- Staff mencatat sampel darah pasien yang dibawa pemohon (`/staff/sampel`). Saat Medis menyatakan donor selesai, kantong permintaan terisi bertambah secara atomik dan status otomatis jadi Kantong terpenuhi; Medis lalu menyatakan Darah siap diambil (`/medis/permintaan`) hanya setelah sampel diterima dan kantong terpenuhi. Pemohon diberi notifikasi di tiap tahap. Status baru `READY` dan kolom baru di `blood_requests`.
- Tombol Hubungi via WhatsApp ke pemohon di halaman Kelola Permintaan, untuk menanyakan suratnya.
- Filter golongan darah di halaman permintaan darah.
- Pemohon dapat membatalkan permintaan darahnya sendiri.
- FAQ seputar donor di halaman Tentang.
- Halaman 404, halaman error, indikator memuat, dan ikon aplikasi.
- UDD PMI dan rumah sakit Bandar Lampung pada pilihan fasilitas.
- Email kontak resmi tim di halaman Tentang.
- Script `typecheck`, workflow CI, template Pull Request, `CONTRIBUTING.md`, dan `CHANGELOG.md`.

### Diubah
- Alur lama permintaan darah dihapus: daftar penawar, WhatsApp ke pendonor, tombol Tandai sudah donor, dan dropdown status bebas oleh Admin (diganti Setujui atau Tolak). Tabel `blood_request_responses` tidak dipakai lagi tetapi dibiarkan.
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
