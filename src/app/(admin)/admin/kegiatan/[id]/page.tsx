import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateEvent } from "@/app/actions";
import { Flash } from "@/components/ui";

export const metadata: Metadata = { title: "Edit Kegiatan" };
export const dynamic = "force-dynamic";

// Nilai input datetime-local dalam WIB (UTC+7).
const toWibInput = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 16);

export default async function EditKegiatan({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const e = await prisma.donationEvent.findUnique({ where: { id } });
  if (!e) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/kegiatan" className="text-sm font-semibold text-brand-600 hover:underline">← Kembali</Link>
      <h1 className="mb-4 mt-2 text-2xl font-extrabold">Edit Kegiatan</h1>
      <Flash ok={ok} error={error} />
      <form action={updateEvent} className="card space-y-4 p-5">
        <input type="hidden" name="id" value={e.id} />
        <div><label className="label" htmlFor="title">Judul</label><input id="title" name="title" required minLength={5} maxLength={200} defaultValue={e.title} className="input" /></div>
        <div><label className="label" htmlFor="organizer">Penyelenggara</label><input id="organizer" name="organizer" maxLength={150} defaultValue={e.organizer ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="locationName">Lokasi</label><input id="locationName" name="locationName" required minLength={3} maxLength={200} defaultValue={e.locationName} className="input" /></div>
        <div><label className="label" htmlFor="address">Alamat (opsional)</label><input id="address" name="address" maxLength={255} defaultValue={e.address ?? ""} className="input" /></div>
        <div>
          <label className="label" htmlFor="coords">Koordinat peta (opsional)</label>
          <input id="coords" name="coords" className="input" placeholder="-5.443612, 105.279213"
            defaultValue={e.latitude != null && e.longitude != null ? `${Number(e.latitude)}, ${Number(e.longitude)}` : ""} />
          <p className="mt-1 text-xs text-muted">Kosongkan jika tidak ingin tampil di Peta.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="startsAt">Mulai (WIB)</label><input id="startsAt" name="startsAt" type="datetime-local" required defaultValue={toWibInput(e.startsAt)} className="input" /></div>
          <div><label className="label" htmlFor="endsAt">Selesai (WIB)</label><input id="endsAt" name="endsAt" type="datetime-local" required defaultValue={toWibInput(e.endsAt)} className="input" /></div>
        </div>
        <div><label className="label" htmlFor="quota">Kuota peserta (opsional)</label><input id="quota" name="quota" type="number" min={1} defaultValue={e.quota ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="description">Deskripsi</label><textarea id="description" name="description" rows={3} maxLength={2000} defaultValue={e.description ?? ""} className="input" /></div>
        <button className="btn btn-primary w-full">Simpan Perubahan</button>
      </form>
    </div>
  );
}
