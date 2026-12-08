const TZ = "Asia/Jakarta";

export const fmtDate = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }).format(new Date(d));

export const fmtTime = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ })
    .format(new Date(d)).replace(".", ":");

export const fmtTimeRange = (a: Date | string, b: Date | string) => `${fmtTime(a)} - ${fmtTime(b)} WIB`;

export const dayOf = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", { day: "2-digit", timeZone: TZ }).format(new Date(d));

export const monthShort = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: TZ }).format(new Date(d));

export function timeAgo(d: Date | string, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - new Date(d).getTime()) / 1000));
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit yang lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam yang lalu`;
  return `${Math.floor(s / 86400)} hari yang lalu`;
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

export const nf = (n: number) => new Intl.NumberFormat("id-ID").format(n);
