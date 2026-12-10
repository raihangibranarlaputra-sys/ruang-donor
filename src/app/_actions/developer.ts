"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateTempPassword, hashPassword, requireDeveloper } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";

export type ResetResult = { error?: string; done?: { name: string; phone: string; temp: string } } | null;

/**
 * HANYA Developer. Membuat password sementara untuk akun yang permintaannya sudah diverifikasi.
 * - Password lama tidak pernah dibaca/ditampilkan (hanya hash di database, dan hash tidak dikirim ke mana pun).
 * - Password sementara dikembalikan ke layar SEKALI, tidak disimpan di database/log; yang tersimpan hanya hash-nya.
 * - Pengguna WAJIB menggantinya saat masuk (must_change_password) dan semua sesi lamanya dikeluarkan.
 */
export async function processResetRequest(_prev: ResetResult, fd: FormData): Promise<ResetResult> {
  const dev = await requireDeveloper();
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) return { error: "Permintaan tidak valid." };
  if (fd.get("verified") !== "on") return { error: "Centang dulu: identitas pengguna sudah kamu verifikasi." };

  const req = await prisma.passwordResetRequest.findUnique({
    where: { id: id.data },
    include: { user: { select: { id: true, name: true, role: true, status: true, phone: true } } },
  });
  if (!req || req.status !== "PENDING") return { error: "Permintaan ini sudah diproses." };
  if (!req.user) return { error: "Nomor HP ini tidak cocok dengan akun mana pun. Tolak permintaan ini." };
  if (req.user.status !== "ACTIVE") return { error: "Akun ini dinonaktifkan; tidak bisa direset." };
  if (req.user.role === "DEVELOPER") return { error: "Akun Developer tidak direset lewat panel ini." };

  const temp = generateTempPassword();
  const hash = await hashPassword(temp);
  const userId = req.user.id;

  try {
    await prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetRequest.updateMany({
        where: { id: req.id, status: "PENDING" },
        data: { status: "COMPLETED", handledById: dev.id, handledAt: new Date() },
      });
      if (claimed.count !== 1) throw new Error("ALREADY_HANDLED");
      await tx.user.update({ where: { id: userId }, data: { passwordHash: hash, mustChangePassword: true } });
      await tx.session.deleteMany({ where: { userId } });
      // audit log: siapa mereset siapa — TANPA password
      await tx.auditLog.create({ data: auditData(dev.id, "PASSWORD_RESET", "users", userId, { requestId: req.id }) });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "ALREADY_HANDLED") return { error: "Permintaan ini sudah diproses." };
    throw e;
  }
  return { done: { name: req.user.name, phone: req.user.phone ?? req.phone, temp } };
}

export async function rejectResetRequest(fd: FormData) {
  const dev = await requireDeveloper();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/developer/reset-password", "error", "Data tidak valid.");
  const id = idP.data!;
  const note = str(fd, "note").slice(0, 300) || null;
  const done = await prisma.passwordResetRequest.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "REJECTED", handledById: dev.id, handledAt: new Date(), handledNote: note },
  });
  if (done.count === 1) {
    await prisma.auditLog.create({ data: auditData(dev.id, "PASSWORD_RESET_REJECTED", "password_reset_requests", id) });
  }
  revalidatePath("/developer/reset-password");
  go("/developer/reset-password", "ok", "Permintaan ditolak.");
}
