"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { processResetRequest, rejectResetRequest, type ResetResult } from "@/app/_actions/developer";

export type ResetCardProps = {
  id: string;
  phone: string;
  fullName: string;
  info: string | null;
  createdAt: string;
  account: { name: string; role: string; createdAt: string } | null;
  blockedReason: string | null;
  /** true bila sudah diproses barusan: kartu hanya tampil kalau password sementara masih perlu ditampilkan. */
  completed?: boolean;
};

export default function ResetCard(p: ResetCardProps) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ResetResult, FormData>(processResetRequest, null);
  const [copied, setCopied] = useState(false);

  // Permintaan yang barusan selesai ikut dimuat server hanya supaya password sementara tidak hilang bila halaman dimuat ulang
  // oleh browser tanpa JavaScript. Tanpa hasil di layar, kartunya disembunyikan.
  if (p.completed && !state?.done) return null;

  return (
    <li className="card space-y-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-bold">{p.fullName}</div>
          <div className="text-sm text-muted">HP: <span className="font-semibold text-ink">{p.phone}</span> • diminta {p.createdAt}</div>
        </div>
        {p.account ? (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Akun ditemukan</span>
        ) : (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Nomor tidak cocok akun mana pun</span>
        )}
      </div>

      {p.account && (
        <p className="text-sm text-muted">
          Akun terdaftar: <span className="font-semibold text-ink">{p.account.name}</span> • {p.account.role} • daftar {p.account.createdAt}
        </p>
      )}
      {p.info && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm">Info dari pengguna: {p.info}</p>}

      {state?.done ? (
        <div role="status" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="text-sm font-semibold text-emerald-900">Password sementara untuk {state.done.name} ({state.done.phone}):</div>
          <div className="flex items-center gap-2">
            <code className="rounded-lg bg-surface px-3 py-2 text-lg font-bold tracking-wider">{state.done.temp}</code>
            <button
              type="button"
              className="btn btn-outline !px-3 !py-1.5"
              onClick={() => { void navigator.clipboard?.writeText(state.done!.temp); setCopied(true); }}
            >
              {copied ? "Tersalin" : "Salin"}
            </button>
          </div>
          <p className="text-xs text-emerald-900">
            Ini hanya ditampilkan SEKALI dan tidak disimpan. Sampaikan ke pemilik akun lewat jalur yang aman. Pengguna wajib menggantinya saat masuk.
          </p>
          <button type="button" className="btn btn-primary !px-4 !py-1.5" onClick={() => router.refresh()}>Selesai</button>
        </div>
      ) : p.blockedReason ? (
        <p className="text-sm font-semibold text-rose-700">{p.blockedReason}</p>
      ) : (
        <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={p.id} />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="verified" className="mt-1" />
            <span>Saya sudah memverifikasi bahwa orang ini benar pemilik akun (misalnya lewat telepon/WhatsApp ke nomor terdaftar atau bertemu langsung).</span>
          </label>
          {state?.error && <div role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">{state.error}</div>}
          <button disabled={pending} className="btn btn-primary">{pending ? "Memproses..." : "Buat password sementara"}</button>
        </form>
      )}

      {!state?.done && (
        <form action={rejectResetRequest} className="flex flex-wrap items-center gap-2 border-t border-brand-100 pt-3">
          <input type="hidden" name="id" value={p.id} />
          <input name="note" maxLength={300} placeholder="Alasan menolak (opsional)" className="input !w-auto min-w-52 flex-1 !py-1.5" aria-label="Alasan menolak" />
          <button className="btn btn-outline !px-3 !py-1.5">Tolak</button>
        </form>
      )}
    </li>
  );
}
