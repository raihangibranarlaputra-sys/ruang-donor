import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { saveDonorProfile } from "@/app/actions";
import { Flash } from "@/components/ui";
import ImageUploader from "@/components/ImageUploader";
import { fileUrl } from "@/lib/files";
import { BLOOD_LABEL, BLOOD_ORDER, DISTRICTS } from "@/lib/blood";

export const metadata: Metadata = { title: "Profil Pendonor" };
export const dynamic = "force-dynamic";

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireUser();
  const { ok, error } = await searchParams;
  const [u, p] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true, email: true, phone: true, avatarUrl: true } }),
    prisma.donorProfile.findUnique({ where: { userId: user.id } }),
  ]);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold">Profil Pendonor</h1>
      <p className="mb-6 text-sm text-muted">
        {p ? "Perbarui data agar tetap akurat." : "Isi data berikut untuk terdaftar sebagai pendonor."}
        {" "}Lokasi disimpan sebagai titik perkiraan kecamatan, bukan alamat rumah.
      </p>
      <Flash ok={ok} error={error} />
      <section className="card mb-4 p-6" aria-labelledby="foto-profil">
        <h2 id="foto-profil" className="mb-3 text-lg font-extrabold">Foto Profil</h2>
        <ImageUploader kind="avatar" endpoint="/api/me/avatar" current={fileUrl(u.avatarUrl)} name={u.name} />
      </section>
      <form action={saveDonorProfile} className="card space-y-4 p-6">
        <div>
          <label htmlFor="name" className="label">Nama lengkap</label>
          <input id="name" name="name" required defaultValue={u.name} className="input" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email (opsional)</label>
          <input id="email" value={u.email ?? "(tidak diisi)"} disabled readOnly className="input bg-brand-50/60" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Nomor HP</label>
          <input id="phone" name="phone" type="tel" required defaultValue={u.phone ?? ""} placeholder="081234567890" className="input" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bloodType" className="label">Golongan darah</label>
            <select id="bloodType" name="bloodType" required defaultValue={p?.bloodType ?? ""} className="input">
              <option value="" disabled>Pilih</option>
              {BLOOD_ORDER.map((t) => <option key={t} value={t}>{BLOOD_LABEL[t]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="gender" className="label">Jenis kelamin</label>
            <select id="gender" name="gender" required defaultValue={p?.gender ?? ""} className="input">
              <option value="" disabled>Pilih</option>
              <option value="MALE">Laki-laki</option>
              <option value="FEMALE">Perempuan</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="birthDate" className="label">Tanggal lahir</label>
            <input id="birthDate" name="birthDate" type="date" required defaultValue={p?.birthDate?.toISOString().slice(0, 10) ?? ""} className="input" />
          </div>
          <div>
            <label htmlFor="weightKg" className="label">Berat badan (kg)</label>
            <input id="weightKg" name="weightKg" type="number" min={45} max={250} step="0.1" required defaultValue={p?.weightKg?.toString() ?? ""} className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="district" className="label">Kecamatan (Bandar Lampung)</label>
          <select id="district" name="district" required defaultValue={p?.district ?? ""} className="input">
            <option value="" disabled>Pilih kecamatan</option>
            {Object.keys(DISTRICTS).map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 text-sm font-medium">
          <input type="checkbox" name="isAvailable" defaultChecked={p?.isAvailable ?? true} className="h-4 w-4 accent-brand-600" />
          Saya siap dihubungi untuk donor darah
        </label>
        <button className="btn btn-primary w-full">Simpan Profil</button>
      </form>
    </div>
  );
}
