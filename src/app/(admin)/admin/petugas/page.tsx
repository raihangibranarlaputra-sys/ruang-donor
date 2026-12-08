import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { assignToEvent, removeAssignment } from "@/app/_actions/petugas";
import { Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/roles";
import StaffForm from "./StaffForm";

export const metadata: Metadata = { title: "Kelola Petugas" };
export const dynamic = "force-dynamic";

export default async function AdminPetugas({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const [crew, events] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["STAFF", "MEDIC"] } }, orderBy: { createdAt: "desc" }, take: 200,
      select: {
        id: true, name: true, phone: true, role: true, status: true,
        eventAssignments: { select: { id: true, event: { select: { title: true, startsAt: true } } } },
      },
    }),
    prisma.donationEvent.findMany({ where: { status: { in: ["PUBLISHED", "ONGOING"] } }, orderBy: { startsAt: "asc" }, take: 50, select: { id: true, title: true, startsAt: true } }),
  ]);
  const active = crew.filter((c) => c.status === "ACTIVE");

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_1.4fr]">
      <section className="space-y-6">
        <div>
          <h1 className="mb-4 text-2xl font-extrabold">Tambah Petugas</h1>
          <Flash ok={ok} error={error} />
          <StaffForm />
          <p className="mt-2 text-xs text-muted">Admin tidak bisa mereset password. Petugas yang lupa password menghubungi Developer lewat halaman Lupa Password.</p>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-extrabold">Tugaskan ke Kegiatan</h2>
          <form action={assignToEvent} className="card space-y-3 p-5">
            <div>
              <label className="label" htmlFor="userId">Petugas</label>
              <select id="userId" name="userId" required defaultValue="" className="input">
                <option value="" disabled>Pilih petugas</option>
                {active.map((c) => <option key={c.id} value={c.id}>{c.name} — {ROLE_LABEL[c.role]}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="eventId">Kegiatan</label>
              <select id="eventId" name="eventId" required defaultValue="" className="input">
                <option value="" disabled>Pilih kegiatan</option>
                {events.map((e) => <option key={e.id} value={e.id}>{e.title} ({fmtDate(e.startsAt)})</option>)}
              </select>
            </div>
            <button className="btn btn-primary w-full">Simpan Penugasan</button>
          </form>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">Daftar Petugas</h2>
        <ul className="space-y-3">
          {crew.length === 0 && <li className="card p-8 text-center text-sm text-muted">Belum ada akun petugas.</li>}
          {crew.map((c) => (
            <li key={c.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{c.name}</div>
                  <div className="text-xs text-muted">{ROLE_LABEL[c.role]} • {c.phone ?? "—"}{c.status !== "ACTIVE" ? " • dinonaktifkan" : ""}</div>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5">
                {c.eventAssignments.length === 0 && <li className="text-xs text-muted">Belum ditugaskan ke kegiatan.</li>}
                {c.eventAssignments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-1.5 text-sm">
                    <span>{a.event.title} <span className="text-xs text-muted">({fmtDate(a.event.startsAt)})</span></span>
                    <form action={removeAssignment}><input type="hidden" name="id" value={a.id} /><button className="text-xs font-semibold text-muted underline hover:text-brand-700">Hapus</button></form>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
