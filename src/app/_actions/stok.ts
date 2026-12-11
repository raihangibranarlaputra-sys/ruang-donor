"use server";

import { revalidatePath } from "next/cache";
import type { BloodType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { auditData } from "@/lib/audit";
import { go, str } from "@/lib/form";
import { BLOOD_LABEL, isBloodType } from "@/lib/blood";
import { STOCK_MAX } from "@/lib/stock";

const BACK = "/admin/stok";

/**
 * Admin mengisi jumlah kantong darah untuk satu golongan.
 * Satu baris per golongan: dibuat saat pertama kali diisi, setelah itu diperbarui.
 */
export async function saveBloodStock(fd: FormData) {
  const admin = await requireAdmin();
  const type = str(fd, "bloodType");
  if (!isBloodType(type)) go(BACK, "error", "Golongan darah tidak dikenal.");

  const raw = str(fd, "units");
  if (!/^\d{1,4}$/.test(raw)) go(BACK, "error", `Isi jumlah kantong dengan angka bulat 0 sampai ${STOCK_MAX}.`);
  const units = Number(raw);
  if (units > STOCK_MAX) go(BACK, "error", `Jumlah kantong paling banyak ${STOCK_MAX}.`);

  const bloodType = type as BloodType; // sudah lolos isBloodType di atas
  const before = await prisma.bloodStock.findUnique({ where: { bloodType }, select: { units: true } });
  await prisma.$transaction([
    prisma.bloodStock.upsert({
      where: { bloodType },
      create: { bloodType, units, updatedById: admin.id },
      update: { units, updatedById: admin.id },
    }),
    prisma.auditLog.create({
      data: auditData(admin.id, "STOCK_UPDATE", "BloodStock", null, { bloodType, from: before?.units ?? null, to: units }),
    }),
  ]);

  revalidatePath(BACK);
  revalidatePath("/permintaan-darah");
  go(BACK, "ok", `Stok golongan ${BLOOD_LABEL[bloodType]} disimpan: ${units} kantong.`);
}
