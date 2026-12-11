"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ACCEPT_ATTR, ACCEPT_TYPES, EXT_RE, MAX_UPLOAD_BYTES, MSG } from "@/lib/files";
import { Avatar, EventImage, Icon } from "./ui";

type Props = {
  kind: "event" | "avatar";
  endpoint: string; // POST (unggah/ganti) dan DELETE (hapus)
  current: string | null; // URL gambar saat ini (sudah dalam bentuk /api/files/...) atau null
  name: string; // dipakai untuk alt & inisial
  compact?: boolean;
};

type Msg = { type: "ok" | "error"; text: string } | null;

function check(file: File): string | null {
  if (file.size === 0) return MSG.empty;
  if (!(ACCEPT_TYPES as readonly string[]).includes(file.type) || !EXT_RE.test(file.name)) return MSG.type;
  if (file.size > MAX_UPLOAD_BYTES) return MSG.size;
  return null;
}

const SHRINK_OVER = 1.5 * 1024 * 1024; // foto lebih besar dari ini dikecilkan dulu di browser
const MAX_SIDE = 1600;

/** Kecilkan foto besar (mis. dari kamera HP) sebelum diunggah. Bila gagal, kembalikan file asli. */
async function shrink(f: File): Promise<File> {
  if (f.size <= SHRINK_OVER) return f;
  try {
    const bmp = await createImageBitmap(f);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= f.size) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return f;
  }
}

export default function ImageUploader({ kind, endpoint, current, name, compact }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false); // cegah kirim ganda walau tombol diklik cepat
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null); // null = tidak sedang mengunggah
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [shown, setShown] = useState<string | null>(current);
  const id = `up-${kind}-${endpoint.replace(/\W/g, "")}`;

  useEffect(() => setShown(current), [current]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function reset() {
    setFile(null);
    setPreview(null);
    if (input.current) input.current.value = "";
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    setConfirmDel(false);
    if (!picked) return;
    // format dicek dulu; foto besar dikecilkan otomatis sebelum cek ukuran
    const badType = picked.size === 0 ? MSG.empty : !(ACCEPT_TYPES as readonly string[]).includes(picked.type) || !EXT_RE.test(picked.name) ? MSG.type : null;
    const f = badType ? picked : await shrink(picked);
    const bad = badType ?? check(f);
    if (bad) {
      reset();
      setMsg({ type: "error", text: bad });
      return;
    }
    setMsg(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function send() {
    if (!file || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setProgress(0);
    setMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.responseType = "json";
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    const done = () => {
      busyRef.current = false;
      setBusy(false);
      setProgress(null);
    };
    xhr.onload = () => {
      done();
      const body = xhr.response as { ok?: boolean; imageUrl?: string; error?: string } | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.ok) {
        setShown(body.imageUrl ?? null);
        reset();
        setMsg({ type: "ok", text: kind === "avatar" ? "Foto profil berhasil disimpan." : "Gambar kegiatan berhasil disimpan." });
        router.refresh();
      } else {
        setMsg({ type: "error", text: body?.error ?? "Gagal mengunggah gambar. Coba lagi." });
      }
    };
    xhr.onerror = () => {
      done();
      setMsg({ type: "error", text: "Koneksi terputus. Gambar belum tersimpan, coba lagi." });
    };
    xhr.send(fd);
  }

  async function remove() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(endpoint, { method: "DELETE" });
      const body = (await r.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (r.ok && body?.ok) {
        setShown(null);
        setConfirmDel(false);
        setMsg({ type: "ok", text: kind === "avatar" ? "Foto profil dihapus. Kembali ke tampilan awal." : "Gambar kegiatan dihapus." });
        router.refresh();
      } else {
        setMsg({ type: "error", text: body?.error ?? "Gagal menghapus gambar. Coba lagi." });
      }
    } catch {
      setMsg({ type: "error", text: "Koneksi terputus. Coba lagi." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const shownSrc = preview ?? shown;
  const label = kind === "avatar" ? "Foto" : "Gambar";

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div className={kind === "avatar" ? "flex items-center gap-4" : ""}>
        {kind === "avatar" ? (
          <Avatar name={name} url={shownSrc} size={compact ? 64 : 96} />
        ) : (
          <EventImage src={shownSrc} alt={`Gambar kegiatan ${name}`} className={`w-full rounded-xl ${compact ? "h-32" : "h-44"}`} dropClass="h-16" />
        )}
        <div className={`flex flex-wrap items-center gap-2 ${kind === "event" ? "mt-3" : ""}`}>
          <input
            ref={input}
            id={id}
            type="file"
            accept={ACCEPT_ATTR}
            onChange={pick}
            disabled={busy}
            className="sr-only"
            aria-label={`Pilih ${label.toLowerCase()} dari perangkat`}
          />
          {!file && (
            <>
              <label
                htmlFor={id}
                className={`btn btn-outline cursor-pointer text-sm ${busy ? "pointer-events-none opacity-50" : ""}`}
              >
                <Icon name="upload" className="h-4 w-4" /> {shown ? `Ganti ${label}` : `Upload ${label}`}
              </label>
              {shown && !confirmDel && (
                <button type="button" onClick={() => setConfirmDel(true)} disabled={busy} className="btn btn-outline text-sm text-red-700 disabled:opacity-50">
                  <Icon name="trash" className="h-4 w-4" /> Hapus {label}
                </button>
              )}
              {shown && confirmDel && (
                <span className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">Hapus {label.toLowerCase()} ini?</span>
                  <button type="button" onClick={remove} disabled={busy} className="btn btn-primary text-sm disabled:opacity-50">{busy ? "Menghapus…" : "Ya, hapus"}</button>
                  <button type="button" onClick={() => setConfirmDel(false)} disabled={busy} className="btn btn-outline text-sm">Batal</button>
                </span>
              )}
            </>
          )}
          {file && (
            <>
              <button type="button" onClick={send} disabled={busy} className="btn btn-primary text-sm disabled:opacity-60">
                {busy ? `Mengunggah… ${progress ?? 0}%` : `Simpan ${label}`}
              </button>
              <button type="button" onClick={reset} disabled={busy} className="btn btn-outline text-sm disabled:opacity-50">Batal</button>
            </>
          )}
        </div>
      </div>

      {file && <p className="truncate text-xs text-muted">Pratinjau: {file.name} ({(file.size / 1024).toFixed(0)} KB) — belum disimpan.</p>}
      {progress !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progres unggah">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {!file && !msg && <p className="text-xs text-muted">Format JPG, JPEG, PNG, atau WEBP. Maksimal 5 MB.</p>}
      {msg && (
        <p role={msg.type === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm font-medium ${msg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
