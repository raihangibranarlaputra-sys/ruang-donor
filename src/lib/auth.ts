import "server-only";
import { createHash, randomBytes, randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { homeFor, type RoleName } from "./roles";

const COOKIE_NAME = "bc_session";
const SESSION_DAYS = 7;
const BCRYPT_COST = 12;

// ── Password ──
export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_COST);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Aturan password baru: 8–72 byte (batas bcrypt). Mengembalikan pesan error atau null bila valid. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Password minimal 8 karakter.";
  if (Buffer.byteLength(pw) > 72) return "Password terlalu panjang (maksimal 72 byte).";
  return null;
}

/** Password sementara acak (tanpa karakter yang mudah tertukar). Hanya ditampilkan SEKALI, tidak disimpan/di-log. */
export function generateTempPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[randomInt(chars.length)];
  return out;
}

// ── Session: token acak di cookie httpOnly; DB hanya menyimpan hash SHA-256 ──
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export async function createSession(userId: string, meta?: { ip?: string; userAgent?: string }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      expiresAt,
      ipAddress: meta?.ip?.slice(0, 45),
      userAgent: meta?.userAgent?.slice(0, 300),
    },
  });
  await prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    // Server berjalan di jaringan lokal lewat HTTP biasa. Isi COOKIE_SECURE=true hanya bila diakses lewat HTTPS.
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export type SessionUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: RoleName;
  status: "ACTIVE" | "SUSPENDED";
  avatarUrl: string | null;
  mustChangePassword: boolean;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      user: {
        select: { id: true, name: true, email: true, phone: true, role: true, status: true, avatarUrl: true, mustChangePassword: true },
      },
    },
  });
  if (!session || session.expiresAt < new Date() || session.user.status !== "ACTIVE") return null;
  return session.user;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE_NAME);
}

// ── Guard untuk Server Component / Server Action (redirect) ──
/** Pengguna login, TANPA memaksa ganti password (dipakai halaman /ganti-password saja). */
export async function requireSignedIn() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  return user;
}

/** Pengguna login. Bila memakai password sementara, wajib ganti dulu. */
export async function requireUser() {
  const user = await requireSignedIn();
  if (user.mustChangePassword) redirect("/ganti-password");
  return user;
}

/** Hanya peran yang disebut yang boleh lewat; peran lain dialihkan ke beranda perannya sendiri. */
export async function requireRole(...roles: RoleName[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

// Developer TIDAK otomatis punya hak Admin/User: tiap guard hanya menerima perannya sendiri.
export const requireAdmin = () => requireRole("ADMIN");
export const requireStaff = () => requireRole("STAFF");
export const requireMedic = () => requireRole("MEDIC");
export const requireDeveloper = () => requireRole("DEVELOPER");

// ── Guard untuk Route Handler (JSON, tanpa redirect) ──
export async function authorizeApi(...roles: RoleName[]) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Belum login." }, { status: 401 }) } as const;
  if (user.mustChangePassword) return { error: NextResponse.json({ error: "Ganti password dulu." }, { status: 403 }) } as const;
  if (!roles.includes(user.role)) return { error: NextResponse.json({ error: "Tidak punya izin." }, { status: 403 }) } as const;
  return { user } as const;
}
