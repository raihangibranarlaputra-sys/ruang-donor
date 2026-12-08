import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

/**
 * Enkripsi AES-256-GCM untuk isi screening.
 * Kunci: SCREENING_ENC_KEY di .env (32 byte; boleh 64 karakter hex atau base64).
 * Bentuk tersimpan: v1.<iv>.<tag>.<ciphertext> (base64url). AAD = id pendaftaran, sehingga
 * ciphertext tidak bisa dipindahkan ke baris lain. Pesan error tidak pernah memuat data.
 */
function getKey(): Buffer {
  const raw = process.env.SCREENING_ENC_KEY?.trim();
  if (!raw) throw new Error("SCREENING_ENC_KEY belum diisi di .env (kunci enkripsi screening).");
  const key = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("SCREENING_ENC_KEY harus tepat 32 byte (64 karakter hex atau base64).");
  return key;
}

export function encryptText(plain: string, aad: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  cipher.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}

export function decryptText(payload: string, aad: string): string {
  const [v, iv, tag, ct] = payload.split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("Format data terenkripsi tidak dikenal.");
  const decipher = createDecipheriv("aes-256-gcm", getKey(), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}
