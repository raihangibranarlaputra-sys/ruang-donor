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
/** Bentuk satu-satunya yang dianggap kunci file milik aplikasi: events|avatars / <uuid pemilik> / <24 hex acak>.webp */
export const FILE_KEY_RE = new RegExp(`^(events|avatars)/${UUID}/[0-9a-f]{24}\\.webp$`);

/**
 * Database menyimpan KUNCI file (mis. "events/<id>/<acak>.webp"), bukan URL penuh.
 * Nilai lama yang sudah berupa URL (http...) atau path (/...) dibiarkan apa adanya.
 */
export function fileUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
  return FILE_KEY_RE.test(value) ? `/api/files/${value}` : null;
}
