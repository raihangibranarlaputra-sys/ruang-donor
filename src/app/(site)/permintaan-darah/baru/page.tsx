import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createBloodRequest } from "@/app/actions";
import { Flash } from "@/components/ui";
import FilteredInput from "@/components/FilteredInput";
import LetterUploader from "@/components/LetterUploader";
import { BLOOD_LABEL, BLOOD_ORDER, URGENCY_LABEL } from "@/lib/blood";
import { UDD_NAME } from "@/lib/udd";

export const metadata: Metadata = { title: "Buat Permintaan Darah" };
export const dynamic = "force-dynamic";

export default async function BuatPermintaanPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Link href="/permintaan-darah" className="text-sm font-semibold text-brand-600 hover:underline">← Kembali</Link>
      <h1 className="mt-3 text-2xl font-extrabold">Buat Permintaan Darah</h1>
      <p className="mb-2 text-sm text-muted">Admin akan memeriksa suratmu sebelum permintaan diumumkan ke pendonor.</p>
      <p className="mb-6 text-sm text-muted">Darah diproses di <strong>{UDD_NAME}</strong>. Darah tidak diperjualbelikan.</p>
      <Flash error={error} />
      <form action={createBloodRequest} className="card space-y-4 p-6">
        <div>
          <label className="label" htmlFor="letterFile">Foto surat permintaan darah</label>
          <LetterUploader />
          <p className="mt-1 text-xs text-muted">Surat dari dokter atau rumah sakit. Hanya bisa dilihat olehmu, admin, dan petugas UDD.</p>
        </div>
        <div>
          <label className="label" htmlFor="treatingHospital">Rumah sakit tempat pasien dirawat (opsional)</label>
          <input id="treatingHospital" name="treatingHospital" maxLength={200} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="patientName">Nama pasien</label>
          <FilteredInput allow="letters" id="patientName" name="patientName" required minLength={2} maxLength={120} className="input" />
          <p className="mt-1 text-xs text-muted">Tidak ditampilkan di halaman publik.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="bloodType">Golongan darah</label>
            <select id="bloodType" name="bloodType" required className="input" defaultValue="">
              <option value="" disabled>Pilih</option>
              {BLOOD_ORDER.map((t) => <option key={t} value={t}>{BLOOD_LABEL[t]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="unitsNeeded">Jumlah kantong</label>
            <input id="unitsNeeded" name="unitsNeeded" type="number" min={1} max={20} defaultValue={1} required className="input" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="urgency">Tingkat urgensi</label>
            <select id="urgency" name="urgency" className="input" defaultValue="NORMAL">
              {Object.entries(URGENCY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="neededBy">Dibutuhkan sebelum</label>
            <input id="neededBy" name="neededBy" type="datetime-local" required className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="contactPhone">Nomor HP yang bisa dihubungi</label>
          <FilteredInput allow="digits" id="contactPhone" name="contactPhone" type="tel" inputMode="numeric" required placeholder="081234567890" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="notes">Catatan (opsional)</label>
          <textarea id="notes" name="notes" rows={3} maxLength={1000} className="input" />
        </div>
        <button className="btn btn-primary w-full">Kirim Permintaan</button>
        <p className="text-center text-xs text-muted">Dikirim sebagai {user.name}</p>
      </form>
    </div>
  );
}
