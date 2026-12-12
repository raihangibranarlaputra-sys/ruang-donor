// Membersihkan teks sebelum masuk error log / audit log: tanpa email, nomor HP, token, URL database, atau password.
export function sanitizeMessage(input: string): string {
  return input
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[db-url]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/(password|passwd|pwd|token|secret|authorization|cookie|jawaban|answers?)\s*[:=]\s*\S+/gi, "$1=[disembunyikan]")
    .replace(/(?:\+?62[\s-]?|0)8[0-9](?:[\s-]?[0-9]){6,12}/g, "[hp]")
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "[token]")
    .replace(/\d{6,}/g, "[angka]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

/** Rute yang menyentuh data sensitif: isi pesan error TIDAK disimpan, hanya jenis error-nya. */
export const SENSITIVE_ROUTE = /screening|tiket|medis|staff|scan|password|masuk|login|register|daftar|developer/i;

const SENSITIVE_KEY = /pass|token|secret|answer|jawaban|screen|keluhan|complaint|note|cookie/i;

/** Buang kunci sensitif dari metadata audit log. */
export function cleanMetadata(meta: Record<string, unknown> | undefined) {
  if (!meta) return undefined;
  return Object.fromEntries(Object.entries(meta).filter(([k]) => !SENSITIVE_KEY.test(k)));
}
