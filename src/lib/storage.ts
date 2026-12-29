import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { FILE_KEY_RE, MSG } from "./files";

/**
 * Penyimpanan gambar = FILE di disk laptop server (bukan localStorage, bukan base64 di database).
 * Lokasi: UPLOAD_DIR di .env, atau storage/uploads di dalam folder proyek.
 * Database hanya menyimpan kunci file (users.avatar_url, donation_events.image_url).
 * Folder ini harus ikut dicadangkan bersama database.
 */
export const uploadRoot = () => path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "storage", "uploads"));

export type ImageKind = "event" | "avatar" | "letter" | "handover";

export class UploadError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Jenis gambar dari ISI file (magic bytes), bukan dari nama/ekstensi atau header MIME kiriman klien. */
function sniff(b: Buffer): "jpeg" | "png" | "webp" | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

/**
 * Validasi isi + normalisasi: gambar didekode penuh lalu ditulis ulang sebagai WEBP baru.
 * Akibatnya: file palsu / polyglot ditolak, metadata (EXIF, termasuk lokasi GPS) hilang,
 * dan ukuran dibatasi.
 */
export async function processImage(input: Buffer, kind: ImageKind): Promise<Buffer> {
  if (!sniff(input)) throw new UploadError(415, MSG.type);
  let sharp: typeof import("sharp").default;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    throw new UploadError(500, "Pemrosesan gambar belum tersedia di server. Jalankan `npm install` lalu mulai ulang aplikasi.");
  }
  try {
    const img = sharp(input, { limitInputPixels: 50_000_000, failOn: "error" });
    const meta = await img.metadata();
    if (!meta.width || !meta.height || !["jpeg", "png", "webp"].includes(meta.format ?? "")) throw new UploadError(415, MSG.type);
    const max = kind === "avatar" ? 768 : kind === "letter" ? 2000 : 1600; // surat dibiarkan besar supaya tulisannya tetap terbaca
    return await img
      .rotate() // putar sesuai orientasi EXIF, lalu metadata dibuang
      .resize({ width: max, height: max, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (e) {
    if (e instanceof UploadError) throw e;
    throw new UploadError(422, MSG.broken);
  }
}

/** Ubah kunci → path di disk. null bila bentuknya bukan kunci milik aplikasi / mencoba keluar dari folder. */
export function resolveKey(key: string): string | null {
  if (!FILE_KEY_RE.test(key)) return null;
  const root = uploadRoot();
  const full = path.resolve(root, key);
  return full.startsWith(root + path.sep) ? full : null;
}

export async function saveImage(kind: ImageKind, ownerId: string, data: Buffer): Promise<string> {
  const folder = kind === "event" ? "events" : kind === "letter" ? "letters" : kind === "handover" ? "handovers" : "avatars";
  const key = `${folder}/${ownerId}/${randomBytes(12).toString("hex")}.webp`;
  const full = resolveKey(key);
  if (!full) throw new UploadError(400, "ID pemilik tidak valid.");
  await fs.mkdir(path.dirname(full), { recursive: true });
  const tmp = `${full}.tmp`;
  await fs.writeFile(tmp, data, { mode: 0o600 });
  await fs.rename(tmp, full); // atomik: file tidak pernah terbaca setengah jadi
  return key;
}

export async function readImage(key: string): Promise<Buffer | null> {
  const full = resolveKey(key);
  if (!full) return null;
  try {
    return await fs.readFile(full);
  } catch {
    return null;
  }
}

/** Hapus file (dan folder pemilik bila jadi kosong). Nilai yang bukan kunci milik aplikasi diabaikan. */
export async function removeImage(key: string | null | undefined): Promise<void> {
  if (!key) return;
  const full = resolveKey(key);
  if (!full) return;
  await fs.rm(full, { force: true }).catch(() => {});
  await fs.rmdir(path.dirname(full)).catch(() => {}); // hanya berhasil bila kosong
}
