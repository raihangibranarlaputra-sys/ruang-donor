"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Pop-up notifikasi di TENGAH layar (hijau = berhasil, merah = gagal).
 * Muncul sendiri begitu halaman dimuat, jadi terlihat walau halaman sedang digulir ke bawah.
 * Ditutup lewat tombol OK, klik latar gelap, atau tombol Esc. Pesan berhasil menutup sendiri setelah 5 detik.
 * Saat ditutup, parameter ?ok= / ?error= dihapus dari alamat supaya tidak muncul lagi ketika halaman dimuat ulang.
 */
export default function FlashPopup({ ok, error }: { ok?: string; error?: string }) {
  const message = error ?? ok ?? "";
  const isError = !!error;
  const [open, setOpen] = useState(true);
  const btn = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.has("ok") || u.searchParams.has("error")) {
        u.searchParams.delete("ok");
        u.searchParams.delete("error");
        window.history.replaceState(window.history.state, "", u.pathname + (u.search || "") + u.hash);
      }
    } catch { /* abaikan */ }
  }, []);

  // pesan baru (halaman yang sama, pesan berbeda) -> tampilkan lagi
  useEffect(() => { setOpen(true); }, [message]);

  useEffect(() => {
    if (!open) return;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    const t = isError ? undefined : window.setTimeout(close, 5000);
    return () => { window.removeEventListener("keydown", onKey); if (t) window.clearTimeout(t); };
  }, [open, isError, message, close]);

  if (!message || !open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/45 p-4" onClick={close} data-testid="flash-popup">
      <div
        role={isError ? "alert" : "status"}
        aria-live={isError ? "assertive" : "polite"}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm rounded-2xl bg-surface p-6 text-center shadow-2xl ring-1 ${isError ? "ring-rose-200" : "ring-emerald-200"}`}
        style={{ animation: "bc-rise .25s ease-out both" }}
      >
        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${isError ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`} aria-hidden="true">
          {isError ? (
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
          )}
        </div>
        <h2 className={`mt-4 text-lg font-extrabold ${isError ? "text-rose-800" : "text-emerald-800"}`}>{isError ? "Belum berhasil" : "Berhasil"}</h2>
        <p className="mt-1.5 text-sm text-ink/80">{message}</p>
        <button ref={btn} type="button" onClick={close} className="btn btn-primary mt-5 w-full">OK</button>
      </div>
    </div>
  );
}
