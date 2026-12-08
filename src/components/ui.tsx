import Link from "next/link";
import type { ReactNode } from "react";
import type { BloodType, RequestStatus } from "@prisma/client";
import { BLOOD_LABEL, STATUS_LABEL, STATUS_STYLE } from "@/lib/blood";
import { initials } from "@/lib/format";
import { fileUrl } from "@/lib/files";
import FlashPopup from "@/components/FlashPopup";

// Pratinjau sebelum disimpan memakai alamat sementara blob: dari browser; selain itu nilai dari database.
const imgSrc = (v?: string | null) => (v?.startsWith("blob:") ? v : fileUrl(v));

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight">
      <svg viewBox="0 0 32 40" className="h-8 w-7" aria-hidden>
        <defs>
          <linearGradient id={light ? "lg-l" : "lg-d"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light ? "#fff" : "#c4586c"} />
            <stop offset="1" stopColor={light ? "#ecc0c9" : "#a50021"} />
          </linearGradient>
        </defs>
        <path d="M16 2C16 2 3 17 3 26a13 13 0 0 0 26 0C29 17 16 2 16 2Z" fill={`url(#${light ? "lg-l" : "lg-d"})`} />
        <path d="M14 19h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill={light ? "#750a1d" : "#fff"} />
      </svg>
      <span className={`text-[1.05rem] ${light ? "text-white" : "text-ink"}`}>
        Blood<span className={light ? "text-brand-200" : "text-brand-600"}>Connect</span>
      </span>
    </span>
  );
}

export function BloodDrop({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 260" className={className} aria-hidden>
      <defs>
        <radialGradient id="drop" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#d9667a" />
          <stop offset="0.45" stopColor="#8f0f25" />
          <stop offset="1" stopColor="#3f0710" />
        </radialGradient>
      </defs>
      <path d="M100 10C100 10 18 105 18 160a82 82 0 0 0 164 0C182 105 100 10 100 10Z" fill="url(#drop)" />
      <path d="M52 150c0-30 18-58 36-82" stroke="#fff" strokeOpacity=".45" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M88 118h24v34h34v24h-34v34H88v-34H54v-24h34z" fill="#fff" />
    </svg>
  );
}

export function BloodBadge({ type, size = "md" }: { type: BloodType; size?: "md" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-brand-100 font-bold text-brand-700 ${
        size === "lg" ? "h-10 min-w-12 px-2 text-base" : "h-7 min-w-9 px-2 text-sm"
      }`}
    >
      {BLOOD_LABEL[type]}
    </span>
  );
}

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function Avatar({ name, url, size = 44 }: { name: string; url?: string | null; size?: number }) {
  const src = imgSrc(url);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} width={size} height={size} loading="lazy" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-300 to-brand-600 font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-label={name}
    >
      {initials(name)}
    </span>
  );
}

export function Stat({ icon, value, label }: { icon: ReactNode; value: ReactNode; label: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">{icon}</span>
      <div>
        <div className="text-xl font-extrabold leading-tight text-ink">{value}</div>
        <div className="text-xs text-muted">{label}</div>
      </div>
    </div>
  );
}

/** Notifikasi berhasil/gagal: pop-up di tengah layar (lihat FlashPopup). */
export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return <FlashPopup key={error ?? ok} ok={ok} error={error} />;
}

export function SectionHead({ title, href, linkText = "Lihat Semua" }: { title: ReactNode; href?: string; linkText?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-extrabold text-ink">{title}</h2>
      {href && (
        <Link href={href} className="text-sm font-semibold text-brand-600 hover:underline">
          {linkText} →
        </Link>
      )}
    </div>
  );
}

/** Ikon sederhana (SVG inline) agar tanpa dependensi tambahan. */
const paths: Record<string, string> = {
  users: "M16 11a4 4 0 1 0-8 0M3 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M21 21a5 5 0 0 0-4-4.9",
  drop: "M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z",
  calendar: "M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  heart: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z",
  check: "m5 12 5 5 9-10",
  home: "M3 11 12 3l9 8M5 10v10h14V10",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0",
  logout: "M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9",
  bell: "M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7Zm4 10a2 2 0 0 0 4 0",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  back: "M19 12H5m6-6-6 6 6 6",
  chart: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z",
  shield: "M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4",
  key: "M15 9a4 4 0 1 0-3.9 4L4 20v2h3v-2h2v-2h2l1.9-1.9A4 4 0 0 0 15 9Zm1-1h.01",
  server: "M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01",
  award: "M12 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm-3.5 0L7 22l5-3 5 3-1.5-8",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-11v6m0-9h.01",
  network: "M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm14 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 8v4m0 0-5.5 3.2M12 12l5.5 3.2",
  upload: "M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  image: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3.5 5.5h.01M4 16l4.5-4.5L13 16l3-3 4 4",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16",
};
export function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof paths | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={paths[name] ?? paths.drop} />
    </svg>
  );
}

/** Gambar kegiatan. Tanpa gambar → tampil latar merah dengan ikon tetes darah (placeholder). */
export function EventImage({ src, alt, className = "", dropClass = "h-24", children }: { src?: string | null; alt: string; className?: string; dropClass?: string; children?: ReactNode }) {
  const url = imgSrc(src);
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-300 to-brand-700 ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <BloodDrop className={`${dropClass} opacity-90`} />
      )}
      {children}
    </div>
  );
}
