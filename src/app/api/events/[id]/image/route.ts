import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorizeApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fileUrl } from "@/lib/files";
import { processImage, removeImage, saveImage } from "@/lib/storage";
import { json, readUploadedFile, uploadErrorResponse, uploadLimited } from "@/lib/upload";

export const runtime = "nodejs";

// Hanya ADMIN yang boleh mengunggah / mengganti / menghapus gambar kegiatan (Developer, Staff, Medis, Pengguna ditolak).
async function load(params: Promise<{ id: string }>) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return null;
  return prisma.donationEvent.findUnique({ where: { id }, select: { id: true, slug: true, imageUrl: true } });
}
const refresh = (slug: string) => {
  revalidatePath("/kegiatan");
  revalidatePath(`/kegiatan/${slug}`);
  revalidatePath("/");
  revalidatePath("/admin/kegiatan");
};

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await authorizeApi("ADMIN");
  if ("error" in g) return g.error;
  const limited = uploadLimited(g.user.id);
  if (limited) return limited;
  const ev = await load(params);
  if (!ev) return json({ error: "Kegiatan tidak ditemukan." }, 404);

  let key: string;
  try {
    const out = await processImage(await readUploadedFile(req), "event");
    key = await saveImage("event", ev.id, out);
  } catch (e) {
    const r = uploadErrorResponse(e);
    if (r) return r;
    throw e;
  }
  try {
    await prisma.donationEvent.update({ where: { id: ev.id }, data: { imageUrl: key } });
  } catch (e) {
    await removeImage(key); // jangan tinggalkan file yatim bila database gagal
    throw e;
  }
  await removeImage(ev.imageUrl); // gambar lama diganti → file lama dihapus
  await prisma.auditLog.create({ data: { actorId: g.user.id, action: "EVENT_IMAGE_SET", entity: "donation_events", entityId: ev.id } });
  refresh(ev.slug);
  return json({ ok: true, imageUrl: fileUrl(key) });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await authorizeApi("ADMIN");
  if ("error" in g) return g.error;
  const ev = await load(params);
  if (!ev) return json({ error: "Kegiatan tidak ditemukan." }, 404);
  await prisma.donationEvent.update({ where: { id: ev.id }, data: { imageUrl: null } });
  await removeImage(ev.imageUrl);
  await prisma.auditLog.create({ data: { actorId: g.user.id, action: "EVENT_IMAGE_DELETE", entity: "donation_events", entityId: ev.id } });
  refresh(ev.slug);
  return json({ ok: true, imageUrl: null });
}
