import "server-only";
import { NextResponse } from "next/server";
import { MAX_UPLOAD_BYTES, MSG } from "./files";
import { hit } from "./ratelimit";
import { UploadError } from "./storage";

export const json = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Batasi unggahan beruntun per pengguna. */
export function uploadLimited(userId: string) {
  const r = hit(`upload:${userId}`, 30, 10 * 60 * 1000);
  return r.ok ? null : json({ error: `Terlalu banyak unggahan. Coba lagi dalam ${Math.ceil(r.retryAfter / 60)} menit.` }, 429);
}

/**
 * Baca berkas dari multipart/form-data (field "file") dengan batas ukuran yang dicek SEBELUM badan permintaan dibaca penuh.
 * Mengembalikan isi berkas, atau melempar UploadError dengan pesan siap tampil.
 */
export async function readUploadedFile(req: Request): Promise<Buffer> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("multipart/form-data")) throw new UploadError(415, MSG.empty);
  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) throw new UploadError(411, MSG.empty);
  if (len > MAX_UPLOAD_BYTES + 256 * 1024) throw new UploadError(413, MSG.size); // + ruang untuk bagian form lain
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") throw new UploadError(400, MSG.empty);
  if (file.size === 0) throw new UploadError(400, MSG.empty);
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(413, MSG.size);
  return Buffer.from(await file.arrayBuffer());
}

export const uploadErrorResponse = (e: unknown) =>
  e instanceof UploadError ? json({ error: e.message }, e.status) : null;
