import type { Instrumentation } from "next";

// Setiap error server dicatat (tersanitasi) ke tabel error_logs agar bisa dilihat Developer.
export const onRequestError: Instrumentation.onRequestError = async (err, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("@/lib/errorlog");
  await logError(err, request.path, request.method);
};
