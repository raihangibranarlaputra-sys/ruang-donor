// Pembatas percobaan sederhana di memori server (cukup untuk satu server/laptop).
const g = globalThis as unknown as { __bcBuckets?: Map<string, { n: number; reset: number }> };
const buckets = (g.__bcBuckets ??= new Map());

/** Mengembalikan ok=false bila melewati `limit` percobaan dalam `windowMs`. */
export function hit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  // Sesekali buang bucket yang sudah lewat masa berlakunya supaya Map tidak membesar terus.
  if (buckets.size > 1000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.n += 1;
  return { ok: b.n <= limit, retryAfter: Math.ceil((b.reset - now) / 1000) };
}

export const clearHits = (key: string) => void buckets.delete(key);
