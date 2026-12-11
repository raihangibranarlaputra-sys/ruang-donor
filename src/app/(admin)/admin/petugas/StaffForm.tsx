"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { createStaffAccount, type AccountResult } from "@/app/_actions/petugas";

export default function StaffForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<AccountResult, FormData>(createStaffAccount, null);
  const [copied, setCopied] = useState(false);

  if (state?.done) {
    return (
      <div role="status" className="card space-y-3 border-emerald-200 bg-emerald-50 p-5">
        <div className="text-sm font-semibold text-emerald-900">Akun {state.done.role} dibuat untuk {state.done.name} ({state.done.phone}).</div>
        <div className="flex items-center gap-2">
          <code className="rounded-lg bg-surface px-3 py-2 text-lg font-bold tracking-wider">{state.done.temp}</code>
          <button type="button" className="btn btn-outline !px-3 !py-1.5" onClick={() => { void navigator.clipboard?.writeText(state.done!.temp); setCopied(true); }}>
            {copied ? "Tersalin" : "Salin"}
          </button>
        </div>
        <p className="text-xs text-emerald-900">Password awal ini hanya tampil sekali dan tidak disimpan. Sampaikan ke petugas; ia wajib menggantinya saat pertama masuk. Jika lupa nanti, pemulihan hanya lewat Developer.</p>
        <button type="button" className="btn btn-primary !px-4 !py-1.5" onClick={() => router.refresh()}>Selesai</button>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-4 p-5">
      {state?.error && <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{state.error}</div>}
      <div><label className="label" htmlFor="name">Nama</label><input id="name" name="name" required minLength={2} className="input" /></div>
      <div><label className="label" htmlFor="phone">Nomor HP (untuk login)</label><input id="phone" name="phone" type="tel" required placeholder="081234567890" className="input" /></div>
      <div>
        <label className="label" htmlFor="role">Peran</label>
        <select id="role" name="role" defaultValue="STAFF" className="input">
          <option value="STAFF">Staff Lapangan (scan tiket)</option>
          <option value="MEDIC">Petugas Medis (tinjau screening)</option>
        </select>
      </div>
      <button disabled={pending} className="btn btn-primary w-full">{pending ? "Membuat..." : "Buat Akun"}</button>
    </form>
  );
}
