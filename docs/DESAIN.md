# Sistem Desain BloodConnect

- Warna: maroon darah `#8F0F25` (brand-600, utama), maroon gelap `#750A1D` (brand-700), pink lembut `#FBEFF1` (brand-50), navy `#17233C` (teks), abu-abu `#5F6B82` (teks pendukung). Acuan warna darah: `#880808`, `#8A0303`, `#780606`. Semua ada di `src/app/globals.css` (bagian `@theme`); mengubah di sana mengubah seluruh aplikasi.
- Font: Plus Jakarta Sans (dimuat di `src/app/layout.tsx`).
- Bentuk: kartu `rounded-2xl` + bayangan lembut (`.card`), tombol bulat penuh (`.btn`), isian `rounded-xl` (`.input`).
- Kelas bantu: `.card-hover` (naik halus saat disentuh), `.container-page`, `.section-title`, `.eyebrow`, `.btn-lg`, `.btn-white`, animasi `.anim-float/.anim-beat/.anim-rise` (otomatis mati bila perangkat memilih "kurangi gerakan").
- Komponen beranda: `src/components/home/` (Hero, QuickAccess, SearchSection, StatsSection, NextEvent, WhyDonate, CtaBanner). Ilustrasi: `src/components/illustrations.tsx`.
- Statistik beranda dibaca langsung dari database (pendonor, donasi selesai, kegiatan, permintaan darah terpenuhi), tanpa angka tetap.
