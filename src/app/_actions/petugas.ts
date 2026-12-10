"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateTempPassword, hashPassword, requireAdmin } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { isValidPhone, normalizePhone } from "@/lib/phone";

export type AccountResult = { error?: string; done?: { name: string; phone: string; role: string; temp: string } } | null;

const schema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  phone: z.string().min(8, "Nomor HP wajib diisi").max(20),
  role: z.enum(["STAFF", "MEDIC"]),
});

/**
 * Admin membuat akun BARU untuk Staff / Petugas Medis. Ini pembuatan akun, bukan reset password:
 * Admin tidak punya fitur reset password sama sekali (hanya Developer). Password awal acak, tampil sekali,
 * pengguna wajib menggantinya saat pertama masuk.
 */
export async function createStaffAccount(_prev: AccountResult, fd: FormData): Promise<AccountResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse({ name: str(fd, "name"), phone: str(fd, "phone"), role: str(fd, "role") });
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const phone = normalizePhone(parsed.data.phone);
  if (!isValidPhone(phone)) return { error: "Nomor HP tidak valid (contoh 081234567890)." };
  if (await prisma.user.findUnique({ where: { phone }, select: { id: true } })) return { error: "Nomor HP sudah dipakai akun lain." };

  const temp = generateTempPassword();
  const user = await prisma.user.create({
    data: { name: parsed.data.name, phone, role: parsed.data.role, passwordHash: await hashPassword(temp), mustChangePassword: true },
    select: { id: true },
  });
  await prisma.auditLog.create({ data: auditData(admin.id, "STAFF_CREATE", "users", user.id, { role: parsed.data.role }) });
  revalidatePath("/admin/petugas");
  return { done: { name: parsed.data.name, phone, role: parsed.data.role === "STAFF" ? "Staff Lapangan" : "Petugas Medis", temp } };
}

export async function assignToEvent(fd: FormData) {
  const admin = await requireAdmin();
  const userId = z.string().uuid().safeParse(str(fd, "userId"));
  const eventId = z.string().uuid().safeParse(str(fd, "eventId"));
  if (!userId.success || !eventId.success) go("/admin/petugas", "error", "Pilih petugas dan kegiatan.");
  const [user, event] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId.data }, select: { role: true, status: true } }),
    prisma.donationEvent.findUnique({ where: { id: eventId.data }, select: { id: true } }),
  ]);
  if (!user || !["STAFF", "MEDIC"].includes(user.role) || user.status !== "ACTIVE") go("/admin/petugas", "error", "Hanya akun Staff/Petugas Medis aktif yang bisa ditugaskan.");
  if (!event) go("/admin/petugas", "error", "Kegiatan tidak ditemukan.");

  await prisma.eventAssignment.upsert({
    where: { eventId_userId: { eventId: eventId.data!, userId: userId.data! } },
    update: {},
    create: { eventId: eventId.data!, userId: userId.data!, createdById: admin.id },
  });
  await prisma.auditLog.create({ data: auditData(admin.id, "EVENT_ASSIGN", "event_assignments", null, { eventId: eventId.data, role: user!.role }) });
  revalidatePath("/admin/petugas");
  go("/admin/petugas", "ok", "Penugasan disimpan.");
}

export async function removeAssignment(fd: FormData) {
  const admin = await requireAdmin();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/admin/petugas", "error", "Data tidak valid.");
  const id = idP.data!;
  await prisma.eventAssignment.deleteMany({ where: { id } });
  await prisma.auditLog.create({ data: auditData(admin.id, "EVENT_UNASSIGN", "event_assignments", id) });
  revalidatePath("/admin/petugas");
  go("/admin/petugas", "ok", "Penugasan dihapus.");
}
