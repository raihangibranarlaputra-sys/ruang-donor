import "server-only";
import { prisma } from "./prisma";
import { SENSITIVE_ROUTE, sanitizeMessage } from "./sanitize";

/** Catat error ke tabel error_logs secara tersanitasi. Tidak pernah melempar error baru. */
export async function logError(err: unknown, path?: string, method?: string, digest?: string) {
  try {
    const name = err instanceof Error ? err.name : "Error";
    const raw = err instanceof Error ? err.message : String(err);
    const route = sanitizeMessage((path ?? "").split("?")[0]!).slice(0, 200) || null;
    const message = route && SENSITIVE_ROUTE.test(route)
      ? `${name} (isi pesan tidak dicatat untuk rute sensitif)`
      : sanitizeMessage(`${name}: ${raw}`);
    const dg = (digest ?? (typeof err === "object" && err && "digest" in err ? String((err as { digest: unknown }).digest) : ""))?.slice(0, 64) || null;
    await prisma.errorLog.create({ data: { message: message.slice(0, 500), route, method: method?.slice(0, 10) ?? null, digest: dg } });
  } catch {
    /* log tidak boleh membuat masalah baru */
  }
}
