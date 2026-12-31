import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { createEvent, duplicateEvent, setEventStatus } from "@/app/actions";
import { Flash } from "@/components/ui";
import ImageUploader from "@/components/ImageUploader";
import { fileUrl } from "@/lib/files";
import { fmtDate, fmtTimeRange } from "@/lib/format";
import Link from "next/link";

export const metadata: Metadata = { title: "Kelola Kegiatan" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { DRAFT: "Draft", PUBLISHED: "Dipublikasi", ONGOING: "Berlangsung", FINISHED: "Selesai", CANCELLED: "Dibatalkan" };

export default async function AdminKegiatan({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const [events, crew] = await Promise.all([
    prisma.donationEvent.findMany({
      orderBy: { startsAt: "desc" }, take: 50,
      include: {
        _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
        assignments: { select: { user: { select: { name: true, role: true } } } },
      },
    }),
    prisma.user.findMany({ where: { role: { in: ["STAFF", "MEDIC"] }, status: "ACTIVE" }, orderBy: [{ role: "asc" }, { name: "asc" }], take: 200, select: { id: true, name: true, role: true } }),
  ]);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_1.3fr]">
      <section>
        <h1 className="mb-4 text-2xl font-extrabold">Tambah Kegiatan Donor</h1>
        <Flash ok={ok} error={error} />
        <form action={createEvent} className="card space-y-4 p-5">
          <div><label className="label" htmlFor="title">Judul</label><input id="title" name="title" required minLength={5} className="input" /></div>
          <div><label className="label" htmlFor="organizer">Penyelenggara</label><input id="organizer" name="organizer" className="input" placeholder="PMI Bandar Lampung" /></div>
          <div><label className="label" htmlFor="locationName">Lokasi</label><input id="locationName" name="locationName" required className="input" placeholder="Gedung PMI Lampung" /></div>
          <div><label className="label" htmlFor="address">Alamat (opsional)</label><input id="address" name="address" className="input" /></div>
          <div>
            <label className="label" htmlFor="coords">Koordinat peta (opsional)</label>
            <input id="coords" name="coords" className="input" placeholder="-5.443612, 105.279213" />
            <p className="mt-1 text-xs text-muted">Agar kegiatan tampil di Peta. Di Google Maps, klik kanan tepat di lokasi, klik angkanya untuk menyalin, lalu tempel di sini.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="startsAt">Mulai (WIB)</label><input id="startsAt" name="startsAt" type="datetime-local" required className="input" /></div>
            <div><label className="label" htmlFor="endsAt">Selesai (WIB)</label><input id="endsAt" name="endsAt" type="datetime-local" required className="input" /></div>
          </div>
          <div><label className="label" htmlFor="quota">Kuota peserta (opsional)</label><input id="quota" name="quota" type="number" min={1} className="input" /></div>
          <div><label className="label" htmlFor="description">Deskripsi</label><textarea id="description" name="description" rows={3} className="input" /></div>
          <fieldset className="space-y-2 rounded-xl border border-brand-100 p-3">
            <legend className="px-1 text-sm font-semibold">Tugaskan petugas</legend>
            <p className="text-xs text-muted">Tiket peserta hanya bisa dipindai oleh Staff yang <b>ditugaskan</b> di kegiatan ini. Centang agar kegiatan baru langsung bisa dipindai. Bisa diubah nanti di menu Kelola Petugas.</p>
            {crew.length === 0 && <p className="text-xs text-amber-800">Belum ada akun Staff/Petugas Medis aktif. Buat dulu di menu Kelola Petugas.</p>}
            {crew.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="crew" value={c.id} defaultChecked={c.role === "STAFF"} />
                <span>{c.name} <span className="text-xs text-muted">({c.role === "STAFF" ? "Staff Lapangan" : "Petugas Medis"})</span></span>
              </label>
            ))}
          </fieldset>
          <p className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-muted">Gambar kegiatan (opsional) diunggah setelah kegiatan dibuat, lewat tombol <b>Upload Gambar</b> pada kegiatan di daftar.</p>
          <button className="btn btn-primary w-full">Publikasikan</button>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">Daftar Kegiatan</h2>
        <ul className="space-y-3">
          {events.length === 0 && <li className="card p-8 text-center text-sm text-muted">Belum ada kegiatan.</li>}
          {events.map((e) => (
            <li key={e.id} id={`kegiatan-${e.id}`} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{e.title}</div>
                  <div className="text-xs text-muted">{fmtDate(e.startsAt)} • {fmtTimeRange(e.startsAt, e.endsAt)} • {e.locationName}</div>
                  <div className="text-xs text-muted">{e._count.registrations}{e.quota ? ` / ${e.quota}` : ""} peserta</div>
                  {e.assignments.some((a) => a.user.role === "STAFF")
                    ? <div className="text-xs text-muted">Petugas: {e.assignments.map((a) => a.user.name).join(", ")}</div>
                    : <div className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900">Belum ada Staff yang ditugaskan, tiket kegiatan ini belum bisa dipindai. <Link href="/admin/petugas" className="underline">Tugaskan Staff</Link></div>}
                </div>
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800">{STATUS[e.status]}</span>
              </div>
              <div className="mt-3">
                <ImageUploader kind="event" endpoint={`/api/events/${e.id}/image`} current={fileUrl(e.imageUrl)} name={e.title} compact />
              </div>
              <div className="mt-3 flex items-center gap-4">
                <Link href={`/admin/kegiatan/${e.id}`} className="text-xs font-semibold text-brand-700 hover:underline">Edit kegiatan</Link>
                <form action={duplicateEvent}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="text-xs font-semibold text-brand-700 hover:underline">Duplikat</button>
                </form>
              </div>
              <form action={setEventStatus} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={e.id} />
                <select name="status" defaultValue={e.status === "ONGOING" || e.status === "DRAFT" ? "PUBLISHED" : e.status} aria-label="Status baru" className="input !w-auto !py-1.5">
                  <option value="PUBLISHED">Dipublikasi</option><option value="FINISHED">Selesai</option><option value="CANCELLED">Dibatalkan</option>
                </select>
                <button className="btn btn-outline !px-3 !py-1.5">Ubah</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
