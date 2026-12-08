"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

type Result = {
  state: "REGISTERED" | "CHECKED_IN" | "EXPIRED" | "INVALID";
  label: string;
  reason: string;
  participant?: string;
  event?: string;
  justCheckedIn?: boolean;
  otherEventId?: string;
  detail?: string; // baris tambahan (mis. lokasi dan golongan darah pada donor mandiri)
  nextHref?: string; // bila ada: tombol lanjut (donor mandiri) menggantikan tombol Check-in
  nextLabel?: string;
};

// BarcodeDetector (bawaan Chrome/Android) lebih cepat & tahan blur daripada jsQR; dipakai bila ada, jsQR sebagai cadangan.
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window { BarcodeDetector?: { new (o?: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> } }
}

const STYLE: Record<Result["state"], string> = {
  REGISTERED: "border-emerald-300 bg-emerald-50 text-emerald-900",
  CHECKED_IN: "border-sky-300 bg-sky-50 text-sky-900",
  EXPIRED: "border-amber-300 bg-amber-50 text-amber-900",
  INVALID: "border-rose-300 bg-rose-50 text-rose-900",
};

/** endpoint bawaan = tiket kegiatan (butuh eventId). Donor mandiri memakai endpoint sendiri tanpa eventId. */
export default function Scanner({ eventId, endpoint = "/api/staff/scan" }: { eventId?: string; endpoint?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastRef = useRef(0);
  const tokenRef = useRef<string>("");
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [secure, setSecure] = useState<boolean | null>(null); // null = belum dicek (hindari beda tampilan server/browser)
  const [httpsUrl, setHttpsUrl] = useState("");
  const startedRef = useRef(false);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  async function call(token: string, action: "lookup" | "checkin") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Gagal memproses tiket."); return; }
      tokenRef.current = token;
      setResult(data as Result);
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  const onCode = useCallback((code: string) => {
    stopCamera();
    void call(code, "lookup");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setResult(null);
    setError(null);
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      } catch (e) {
        if (e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError")) throw e;
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); // cadangan: kamera apa pun
      }
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      setCamera(true);

      let detector: Detector | null = null;
      try {
        if (window.BarcodeDetector) detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      } catch { detector = null; }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      let working = false;
      const tick = async () => {
        rafRef.current = requestAnimationFrame(tick);
        const now = performance.now();
        if (working || now - lastRef.current < 120 || v.readyState < 2 || !v.videoWidth) return;
        lastRef.current = now;
        working = true;
        try {
          let text: string | null = null;
          if (detector) {
            const found = await detector.detect(v).catch(() => []);
            text = found[0]?.rawValue ?? null;
          }
          if (!text) {
            // jsQR: kecilkan frame (maks 960 px) supaya cepat, tetap cukup tajam untuk QR di jarak normal
            const sc = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight));
            canvas.width = Math.round(v.videoWidth * sc); canvas.height = Math.round(v.videoHeight * sc);
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            text = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
          }
          if (text) onCode(text);
        } finally { working = false; }
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (e) {
      const denied = e instanceof DOMException && e.name === "NotAllowedError";
      setCameraError(denied
        ? "Akses kamera ditolak. Ketuk ikon gembok/kamera di bilah alamat browser, izinkan Kamera, lalu tekan \"Buka kamera\" lagi."
        : "Kamera tidak bisa dibuka (mungkin sedang dipakai aplikasi lain). Tutup aplikasi kamera lalu coba lagi, atau ketik kode tiket di bawah.");
      stopCamera();
    }
  }, [onCode, stopCamera]);

  // Cek apakah kamera boleh dipakai (HTTPS/localhost); bila ya, langsung nyalakan: Staff tinggal mengarahkan ke QR.
  useEffect(() => {
    const ok = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
    setSecure(ok);
    if (!ok) {
      const port = window.location.port ? `:${window.location.port}` : "";
      setHttpsUrl(`https://${window.location.hostname}${port}${window.location.pathname}`);
      return;
    }
    if (!startedRef.current) { startedRef.current = true; void startCamera(); }
  }, [startCamera]);

  const reset = () => {
    setResult(null); setError(null); setManual(""); tokenRef.current = "";
    if (secure) void startCamera(); // lanjut pindai tiket berikutnya tanpa menekan apa pun lagi
  };

  return (
    <div className="space-y-4">
      {!result && (
        <>
          <div className="card space-y-3 p-4">
            <div className={`relative overflow-hidden rounded-xl bg-black ${camera ? "" : "hidden"}`}>
              <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover" />
              <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-white/70" />
            </div>
            {secure === false && (
              <div className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-bold">Kamera belum bisa dinyalakan di alamat ini.</p>
                <p>Browser hanya mengizinkan kamera di halaman yang aman (HTTPS). Ketuk tombol di bawah untuk membuka versi amannya. Jika muncul peringatan &quot;koneksi tidak privat&quot;, pilih <b>Lanjutkan</b> / <b>Advanced → Proceed</b>. Aman, itu server laptopmu sendiri. Cukup sekali per HP.</p>
                {httpsUrl && <a href={httpsUrl} className="btn btn-primary">Buka pemindai kamera (HTTPS)</a>}
              </div>
            )}
            {secure && (
              <div className="flex flex-wrap items-center gap-2">
                {camera
                  ? <><p className="flex-1 text-sm text-muted">Arahkan kamera ke QR tiket. Terbaca otomatis.</p><button type="button" onClick={stopCamera} className="btn btn-outline">Matikan kamera</button></>
                  : <button type="button" onClick={() => void startCamera()} className="btn btn-primary">Buka kamera</button>}
              </div>
            )}
            {cameraError && <p role="alert" className="text-sm text-rose-700">{cameraError}</p>}
          </div>

          <form
            className="card flex flex-wrap items-end gap-2 p-4"
            onSubmit={(e) => { e.preventDefault(); if (manual.trim()) void call(manual, "lookup"); }}
          >
            <div className="min-w-48 flex-1">
              <label htmlFor="manual" className="label">Kamera bermasalah? Ketik kode tiket</label>
              <input id="manual" value={manual} onChange={(e) => setManual(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} className="input" />
            </div>
            <button disabled={busy || !manual.trim()} className="btn btn-primary">{busy ? "Memeriksa..." : "Periksa"}</button>
          </form>
        </>
      )}

      {error && <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      {result && (
        <section className={`space-y-3 rounded-2xl border-2 p-5 ${STYLE[result.state]}`} aria-live="polite">
          <div className="text-xs font-bold uppercase tracking-wide">Status tiket</div>
          <div className="text-2xl font-extrabold">{result.label}</div>
          {result.participant && <div className="text-lg font-bold">{result.participant}</div>}
          {result.detail && <div className="text-sm font-semibold">{result.detail}</div>}
          <p className="text-sm">{result.reason}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {result.state === "REGISTERED" && !result.nextHref && (
              <button disabled={busy} onClick={() => void call(tokenRef.current, "checkin")} className="btn btn-primary">{busy ? "Memproses..." : "Check-in sekarang"}</button>
            )}
            {result.nextHref && (
              <a href={result.nextHref} className="btn btn-primary">{result.nextLabel ?? "Lanjut"}</a>
            )}
            {result.otherEventId && (
              <a href={`/staff/kegiatan/${result.otherEventId}`} className="btn btn-primary">Buka pemindai kegiatan itu</a>
            )}
            <button onClick={reset} className="btn btn-outline">Pindai tiket berikutnya</button>
          </div>
        </section>
      )}
    </div>
  );
}
