import "server-only";
import { redirect } from "next/navigation";

/** Redirect dengan pesan ?ok=... / ?error=... (ditampilkan komponen <Flash />). */
export const go = (path: string, key: "ok" | "error", msg: string): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`);

export const str = (fd: FormData, k: string) => (fd.get(k) ?? "").toString().trim();
