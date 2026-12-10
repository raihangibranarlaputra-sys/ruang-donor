"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword, passwordProblem, requireSignedIn, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { hit } from "@/lib/ratelimit";
import { homeFor } from "@/lib/roles";


const GENERIC_OK =
  "Permintaan terkirim. Developer akan memverifikasi identitasmu (misalnya lewat nomor HP yang kamu isi), lalu memberikan password sementara.";

const resetSchema = z.object({
  phone: z.string().min(8).max(20),
  fullName: z.string().trim().min(2, "Nama lengkap wajib diisi").max(120),
  info: z.string().trim().max(500).optional(),
});

/**
 * Lupa password TANPA email/SMS. Pesan balasan selalu sama, baik nomor HP terdaftar maupun tidak
 * (supaya orang tidak bisa menebak nomor mana yang punya akun). Jangan isi data kesehatan di kolom info.
 */
export async function requestPasswordReset(fd: FormData) {
  const ip = ((await headers()).get("x-forwarded-for") ?? "lokal").split(",")[0]!.trim();
  // Batas global juga dipakai: IP berasal dari header yang bisa dipalsukan, dan daftar permintaan dibaca Developer satu per satu.
  if (!hit(`reset:${ip}`, 5, 60 * 60 * 1000).ok || !hit("reset:all", 60, 60 * 60 * 1000).ok) go("/lupa-password", "error", "Terlalu banyak permintaan. Coba lagi dalam 1 jam.");

  const parsed = resetSchema.safeParse({ phone: str(fd, "phone"), fullName: str(fd, "fullName"), info: str(fd, "info") || undefined });
  if (!parsed.success) go("/lupa-password", "error", parsed.error.issues[0]!.message);
  const phone = normalizePhone(parsed.data!.phone);
  if (!isValidPhone(phone)) go("/lupa-password", "error", "Nomor HP tidak valid (contoh 081234567890).");

  const user = await prisma.user.findUnique({ where: { phone }, select: { id: true, status: true } });
  const already = await prisma.passwordResetRequest.findFirst({ where: { phone, status: "PENDING" }, select: { id: true } });
  if (!already) {
    await prisma.passwordResetRequest.create({
      data: {
        userId: user?.status === "ACTIVE" ? user.id : null,
        phone,
        fullName: parsed.data!.fullName,
        info: parsed.data!.info ?? null,
      },
    });
  }
  go("/lupa-password", "ok", GENERIC_OK);
}

const changeSchema = z.object({
  current: z.string().min(1, "Password saat ini wajib diisi"),
  next: z.string(),
  confirm: z.string(),
});

/** Ganti password sendiri. Wajib dilakukan setelah masuk dengan password sementara. */
export async function changePassword(fd: FormData) {
  const me = await requireSignedIn();
  const parsed = changeSchema.safeParse({ current: fd.get("current")?.toString() ?? "", next: fd.get("next")?.toString() ?? "", confirm: fd.get("confirm")?.toString() ?? "" });
  if (!parsed.success) go("/ganti-password", "error", parsed.error.issues[0]!.message);
  const d = parsed.data!;

  const ip = ((await headers()).get("x-forwarded-for") ?? "lokal").split(",")[0]!.trim();
  // Kunci per pengguna saja: IP berasal dari header yang bisa dipalsukan, jadi tidak boleh ikut menentukan batas.
  if (!hit(`chpw:${me.id}`, 8, 15 * 60 * 1000).ok) go("/ganti-password", "error", "Terlalu banyak percobaan. Coba lagi nanti.");

  const row = await prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(d.current, row.passwordHash))) go("/ganti-password", "error", "Password saat ini salah.");
  const problem = passwordProblem(d.next);
  if (problem) go("/ganti-password", "error", problem);
  if (d.next !== d.confirm) go("/ganti-password", "error", "Konfirmasi password tidak sama.");
  if (d.next === d.current) go("/ganti-password", "error", "Password baru harus berbeda dari password saat ini.");

  await prisma.$transaction([
    prisma.user.update({
      where: { id: me.id },
      data: { passwordHash: await hashPassword(d.next), mustChangePassword: false, passwordChangedAt: new Date() },
    }),
    // audit log TANPA password
    prisma.auditLog.create({ data: { actorId: me.id, action: "PASSWORD_CHANGED", entity: "users", entityId: me.id } }),
  ]);
   // Cabut semua sesi lama (termasuk di perangkat lain), lalu buat sesi baru untuk perangkat ini.
  await prisma.session.deleteMany({ where: { userId: me.id } });
  await createSession(me.id, { ip, userAgent: (await headers()).get("user-agent") ?? undefined });
  go(homeFor(me.role), "ok", "Password berhasil diganti.");
}
