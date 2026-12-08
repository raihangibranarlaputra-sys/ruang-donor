import { revalidatePath } from "next/cache";
import { authorizeApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_LABEL, type RoleName } from "@/lib/roles";
import { fileUrl } from "@/lib/files";
import { processImage, removeImage, saveImage } from "@/lib/storage";
import { json, readUploadedFile, uploadErrorResponse, uploadLimited } from "@/lib/upload";

export const runtime = "nodejs";

const ALL_ROLES = Object.keys(ROLE_LABEL) as RoleName[];

// Foto profil SELALU milik pengguna yang sedang login (dari sesi). Tidak ada parameter id pengguna,
// jadi tidak mungkin mengubah foto orang lain.
export async function POST(req: Request) {
  const g = await authorizeApi(...ALL_ROLES);
  if ("error" in g) return g.error;
  const limited = uploadLimited(g.user.id);
  if (limited) return limited;

  let key: string;
  try {
    const out = await processImage(await readUploadedFile(req), "avatar");
    key = await saveImage("avatar", g.user.id, out);
  } catch (e) {
    const r = uploadErrorResponse(e);
    if (r) return r;
    throw e;
  }
  const before = await prisma.user.findUnique({ where: { id: g.user.id }, select: { avatarUrl: true } });
  try {
    await prisma.user.update({ where: { id: g.user.id }, data: { avatarUrl: key } });
  } catch (e) {
    await removeImage(key);
    throw e;
  }
  await removeImage(before?.avatarUrl);
  await prisma.auditLog.create({ data: { actorId: g.user.id, action: "AVATAR_SET", entity: "users", entityId: g.user.id } });
  revalidatePath("/", "layout");
  return json({ ok: true, imageUrl: fileUrl(key) });
}

export async function DELETE() {
  const g = await authorizeApi(...ALL_ROLES);
  if ("error" in g) return g.error;
  const before = await prisma.user.findUnique({ where: { id: g.user.id }, select: { avatarUrl: true } });
  await prisma.user.update({ where: { id: g.user.id }, data: { avatarUrl: null } });
  await removeImage(before?.avatarUrl);
  await prisma.auditLog.create({ data: { actorId: g.user.id, action: "AVATAR_DELETE", entity: "users", entityId: g.user.id } });
  revalidatePath("/", "layout");
  return json({ ok: true, imageUrl: null });
}
