import { authorizeApi } from "@/lib/auth";
import { ROLE_LABEL, type RoleName } from "@/lib/roles";
import { fileUrl } from "@/lib/files";
import { processImage, saveImage } from "@/lib/storage";
import { json, readUploadedFile, uploadErrorResponse, uploadLimited } from "@/lib/upload";

export const runtime = "nodejs";

const ALL_ROLES = Object.keys(ROLE_LABEL) as RoleName[];

// Unggah foto surat permintaan darah. Berkas selalu disimpan di folder milik pengguna yang sedang login
// (dari sesi), lalu kuncinya dikirim balik untuk disertakan di form permintaan.
export async function POST(req: Request) {
  const g = await authorizeApi(...ALL_ROLES);
  if ("error" in g) return g.error;
  const limited = uploadLimited(g.user.id);
  if (limited) return limited;

  try {
    const out = await processImage(await readUploadedFile(req), "letter");
    const key = await saveImage("letter", g.user.id, out);
    return json({ ok: true, key, imageUrl: fileUrl(key) });
  } catch (e) {
    const r = uploadErrorResponse(e);
    if (r) return r;
    throw e;
  }
}
