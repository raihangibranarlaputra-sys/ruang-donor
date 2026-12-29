// Aturan gambar upload — murni konstanta/fungsi kecil, aman dipakai di server maupun di browser.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ACCEPT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPT_ATTR = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
export const EXT_RE = /\.(jpe?g|png|webp)$/i;

export const MSG = {
  type: "Format gambar tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.",
  size: "Ukuran gambar melebihi 5 MB. Pilih gambar yang lebih kecil.",
  empty: "Pilih gambar terlebih dahulu.",
  broken: "File ini bukan gambar yang valid atau rusak. Coba gambar lain.",
} as const;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
/** Bentuk satu-satunya yang dianggap kunci file milik aplikasi: events|avatars|letters|handovers / <uuid pemilik> / <24 hex acak>.webp */
export const FILE_KEY_RE = new RegExp(`^(events|avatars|letters|handovers)/${UUID}/[0-9a-f]{24}\\.webp$`);

/** Kunci surat permintaan darah milik pengguna ini? (surat bersifat privat, kuncinya memuat id pemohon) */
export const isLetterKeyOf = (userId: string, key: string) => key.startsWith(`letters/${userId}/`) && FILE_KEY_RE.test(key);

/** Kunci foto serah terima darah milik Staff ini? (foto privat, kuncinya memuat id Staff yang mengunggah) */
export const isHandoverKeyOf = (userId: string, key: string) => key.startsWith(`handovers/${userId}/`) && FILE_KEY_RE.test(key);

/**
 * Database menyimpan KUNCI file (mis. "events/<id>/<acak>.webp"), bukan URL penuh.
 * Nilai lama yang sudah berupa URL (http...) atau path (/...) dibiarkan apa adanya.
 */
export function fileUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
  return FILE_KEY_RE.test(value) ? `/api/files/${value}` : null;
}
