"use client";

import { useEffect, useState } from "react";

/** Tombol ganti tema terang/gelap. Pilihan disimpan di browser; awalnya mengikuti pengaturan perangkat. */
export default function ThemeToggle({ className = "", withLabel = false }: { className?: string; withLabel?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch { /* penyimpanan diblokir: tema tetap berlaku untuk sesi ini */ }
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={dark} aria-label={dark ? "Beralih ke mode terang" : "Beralih ke mode gelap"}
      className={`inline-flex items-center gap-2.5 rounded-xl p-2 text-ink transition hover:bg-brand-50 ${className}`}>
      {dark ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
      {withLabel && <span className="text-sm font-semibold">{dark ? "Mode Terang" : "Mode Gelap"}</span>}
    </button>
  );
}
