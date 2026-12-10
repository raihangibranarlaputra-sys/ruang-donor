import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { clearHits, hit } from "@/lib/ratelimit";

// `identifier` = nomor HP atau email (akun lama yang masuk dengan email tetap bisa login).
const schema = z.object({
  identifier: z.string().trim().min(3).max(255),
  password: z.string().min(1).max(72),
});

// Hash palsu agar waktu respons sama baik akun ada maupun tidak (anti user-enumeration)
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);
const BAD = { error: "Nomor HP/email atau password salah" };

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  // kompatibel dengan klien lama yang mengirim "email"
  const parsed = schema.safeParse(raw && typeof raw === "object" && "identifier" in raw ? raw : { ...raw, identifier: raw?.email });
  if (!parsed.success) return NextResponse.json(BAD, { status: 400 });

  const { identifier, password } = parsed.data;
  const ip = (req.headers.get("x-forwarded-for") ?? "lokal").split(",")[0]!.trim();
  const key = `login:${ip}:${identifier.toLowerCase()}`;
  // Header X-Forwarded-For bisa dipalsukan penyerang (ganti-ganti nilainya agar kunci di atas selalu baru).
  // Batas kedua per akun tidak bergantung pada IP, jadi tebak-tebak password tetap dibatasi.
  const limit = hit(key, 8, 15 * 60 * 1000);
  const perAccount = hit(`login-acct:${identifier.toLowerCase()}`, 30, 15 * 60 * 1000);
  if (!limit.ok || !perAccount.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(Math.max(limit.retryAfter, perAccount.retryAfter) / 60)} menit.` },
      { status: 429 },
    );
  }

  const user = identifier.includes("@")
    ? await prisma.user.findUnique({ where: { email: identifier.toLowerCase() } })
    : await prisma.user.findUnique({ where: { phone: normalizePhone(identifier) } });
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !ok || user.status !== "ACTIVE") return NextResponse.json(BAD, { status: 401 });

  clearHits(key);
  clearHits(`login-acct:${identifier.toLowerCase()}`);
  await createSession(user.id, { ip, userAgent: req.headers.get("user-agent") ?? undefined });
  return NextResponse.json({ user: { id: user.id, name: user.name, role: user.role, mustChangePassword: user.mustChangePassword } });
}
