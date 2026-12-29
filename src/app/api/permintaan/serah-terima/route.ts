import { authorizeApi } from "@/lib/auth";
import { processImage, saveImage } from "@/lib/storage";
import { json, readUploadedFile, uploadErrorResponse, uploadLimited } from "@/lib/upload";

export const runtime = "nodejs";

// Unggah foto serah terima darah. Hanya Staff. Berkas disimpan di folder milik Staff yang sedang login (dari sesi);
// kuncinya dikirim balik untuk disertakan di form serah terima. Fotonya sendiri hanya bisa dibuka Admin,
// jadi alamat gambar sengaja tidak dikembalikan.
export async function POST(req: Request) {
  const g = await authorizeApi("STAFF");
  if ("error" in g) return g.error;
  const limited = uploadLimited(g.user.id);
  if (limited) return limited;

  try {
    const out = await processImage(await readUploadedFile(req), "handover");
    const key = await saveImage("handover", g.user.id, out);
    return json({ ok: true, key });
  } catch (e) {
    const r = uploadErrorResponse(e);
    if (r) return r;
    throw e;
  }
}
