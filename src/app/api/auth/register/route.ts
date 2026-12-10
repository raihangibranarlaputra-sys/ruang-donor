import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession, passwordProblem } from "@/lib/auth";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { hit } from "@/lib/ratelimit";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().toLowerCase().email().max(255).optional().or(z.literal("")),
  password: z.string().min(8).max(72), // batas 72 byte milik bcrypt
});

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "lokal").split(",")[0]!.trim();
  // IP berasal dari header yang bisa dipalsukan, jadi ada juga batas global (semua pendaftar) per jam.
  if (!hit(`register:${ip}`, 10, 60 * 60 * 1000).ok || !hit("register:all", 200, 60 * 60 * 1000).ok) {
    return NextResponse.json({ error: "Terlalu banyak pendaftaran dari perangkat ini. Coba lagi nanti." }, { status: 429 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid. Periksa nama, nomor HP, dan password (min. 8 karakter)." }, { status: 400 });
  }
  const { name, password } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  const email = parsed.data.email || null;

  if (!isValidPhone(phone)) {
    return NextResponse.json({ error: "Nomor HP tidak valid (contoh 081234567890)." }, { status: 400 });
  }
  const pwProblem = passwordProblem(password);
  if (pwProblem) return NextResponse.json({ error: pwProblem }, { status: 400 });

  if (await prisma.user.findUnique({ where: { phone } })) {
    return NextResponse.json({ error: "Nomor HP sudah terdaftar" }, { status: 409 });
  }
  if (email && (await prisma.user.findUnique({ where: { email } }))) {
    return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });
  }

  // Peran selalu USER: peran lain hanya dibuat Admin (Staff/Medis) atau lewat database (Admin/Developer).
  const user = await prisma.user.create({
    data: { name, phone, email, passwordHash: await hashPassword(password), role: "USER" },
    select: { id: true, name: true, role: true },
  });
  await createSession(user.id, { ip, userAgent: req.headers.get("user-agent") ?? undefined });
  return NextResponse.json({ user }, { status: 201 });
}
