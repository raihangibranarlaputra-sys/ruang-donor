"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ACCEPT_ATTR, ACCEPT_TYPES, EXT_RE, MAX_UPLOAD_BYTES, MSG } from "@/lib/files";

type UploadResult = { ok?: boolean; key?: string; error?: string } | null;

function check(file: File): string | null {
  if (file.size === 0) return MSG.empty;
  if (!(ACCEPT_TYPES as readonly string[]).includes(file.type) || !EXT_RE.test(file.name)) return MSG.type;
  if (file.size > MAX_UPLOAD_BYTES) return MSG.size;
  return null;
}

type Props = {
  name?: string;
  /** Alamat API unggah. Bawaan: foto surat permintaan darah. */
  endpoint?: string;
  /** Nama benda yang diunggah, dipakai di pesan (mis. "surat", "foto serah terima"). */
  noun?: string;
  /** true = di HP langsung membuka kamera (untuk foto bukti yang diambil di tempat). */
  camera?: boolean;
};

/** Pilih foto -> langsung diunggah -> kuncinya masuk ke input tersembunyi yang ikut terkirim bersama form. */
export default function LetterUploader({ name = "letterKey", endpoint = "/api/permintaan/surat", noun = "surat", camera = false }: Props) {
  const uid = useId();
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1);
  const input = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function clear() {
    setPreview(null);
    setKey("");
    if (input.current) input.current.value = "";
  }

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || busyRef.current) return;
    const bad = check(f);
    if (bad) {
      clear();
      setError(bad);
      return;
    }
    setError(null);
    setKey("");
    setPreview(URL.createObjectURL(f));
    send(f);
  }

  function send(f: File) {
    busyRef.current = true;
    setProgress(0);
    const fd = new FormData();
    fd.append("file", f);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.responseType = "json";
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    const done = () => {
      busyRef.current = false;
      setProgress(null);
    };
    xhr.onload = () => {
      done();
      const body = xhr.response as UploadResult;
      if (xhr.status >= 200 && xhr.status < 300 && body?.ok && body.key) {
        setKey(body.key);
      } else {
        clear();
        setError(body?.error ?? `Gagal mengunggah ${noun}. Coba lagi.`);
      }
    };
    xhr.onerror = () => {
      done();
      clear();
      setError(`Koneksi terputus. ${Noun} belum tersimpan, coba lagi.`);
    };
    xhr.send(fd);
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={key} />
      <input
        ref={input}
        id={uid}
        type="file"
        accept={ACCEPT_ATTR}
        {...(camera ? { capture: "environment" as const } : {})}
        onChange={pick}
        disabled={progress !== null}
        className="input"
        aria-label={`Pilih foto ${noun}`}
      />
      {preview && (
        <img src={preview} alt={`Pratinjau ${noun}`} className="max-h-56 w-auto rounded-lg border border-brand-100 object-contain" />
      )}
      {progress !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progres unggah">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {progress !== null && <p className="text-xs text-muted">Mengunggah… {progress}%</p>}
      {key && progress === null && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">{Noun} berhasil diunggah.</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
      {!key && !error && progress === null && <p className="text-xs text-muted">Format JPG, JPEG, PNG, atau WEBP. Maksimal 5 MB.</p>}
    </div>
  );
}
