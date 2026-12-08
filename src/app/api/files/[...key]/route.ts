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
 */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const k = key.join("/");
  if (!FILE_KEY_RE.test(k)) return notFound();

  const isAvatar = k.startsWith("avatars/");
  if (isAvatar && !(await getCurrentUser())) {
    return new Response("Belum login", { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const data = await readImage(k);
  if (!data) return notFound();

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.length),
      // Nama file acak & berganti tiap unggah ulang, jadi aman di-cache lama.
      "Cache-Control": isAvatar ? "private, max-age=31536000, immutable" : "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": "inline",
      ...(isAvatar ? { Vary: "Cookie" } : {}),
    },
  });
}
