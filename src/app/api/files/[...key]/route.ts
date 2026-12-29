import { getCurrentUser } from "@/lib/auth";
import { readImage } from "@/lib/storage";
import { FILE_KEY_RE } from "@/lib/files";

export const runtime = "nodejs";

const notFound = () => new Response("Tidak ditemukan", { status: 404, headers: { "Cache-Control": "no-store" } });

/**
 * Menyajikan gambar upload. Hanya kunci berbentuk events|avatars/<uuid>/<hex>.webp yang dilayani,
 * jadi tidak ada cara membaca file lain di server (path traversal, .env, dsb).
 * - events/*  : publik (gambar kegiatan tampil di halaman publik).
 * - avatars/* : hanya untuk pengguna yang sedang login.
 * - letters/* : surat permintaan darah (data pasien), hanya untuk pemohon sendiri, Admin, Staff, dan Medis.
 * - handovers/*: foto serah terima darah (memuat wajah pengambil), hanya untuk Admin.
 */
const LETTER_ROLES: string[] = ["ADMIN", "STAFF", "MEDIC"];

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const k = key.join("/");
  if (!FILE_KEY_RE.test(k)) return notFound();

  const isAvatar = k.startsWith("avatars/");
  const isLetter = k.startsWith("letters/");
  const isHandover = k.startsWith("handovers/");
  const isPrivate = isAvatar || isLetter || isHandover;
  const viewer = isPrivate ? await getCurrentUser() : null;
  if (isPrivate && !viewer) {
    return new Response("Belum login", { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  // Surat milik orang lain dijawab "tidak ditemukan", bukan "dilarang", supaya keberadaannya tidak bocor.
  if (isLetter && viewer && viewer.id !== k.split("/")[1] && !LETTER_ROLES.includes(viewer.role)) return notFound();
  // Foto serah terima: hanya Admin. Staff yang mengunggahnya pun tidak bisa membukanya lagi.
  if (isHandover && viewer && viewer.role !== "ADMIN") return notFound();

  const data = await readImage(k);
  if (!data) return notFound();

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.length),
      // Nama file acak & berganti tiap unggah ulang, jadi aman di-cache lama.
      "Cache-Control": isLetter || isHandover ? "private, no-store" : isAvatar ? "private, max-age=31536000, immutable" : "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": "inline",
      ...(isPrivate ? { Vary: "Cookie" } : {}),
    },
  });
}
