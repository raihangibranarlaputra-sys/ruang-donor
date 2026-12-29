import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { submitScreening } from "@/app/_actions/screening";
import { Flash } from "@/components/ui";
import { fmtDate, fmtTime, fmtTimeRange } from "@/lib/format";
import { questionsFor } from "@/lib/screening";
import { qrPayload, TICKET_LABEL, ticketState } from "@/lib/tickets";

export const metadata: Metadata = { title: "Screening & Tiket" };
export const dynamic = "force-dynamic";

const SCREEN_LABEL = { SUBMITTED: "Menunggu pemeriksaan", NEEDS_MEDICAL: "Perlu pemeriksaan medis", REVIEWED: "Sudah ditinjau petugas medis" } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function TiketDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!UUID.test(id)) notFound();

  const reg = await prisma.eventRegistration.findFirst({
    where: { id, userId: me.id },
    include: {
      event: { select: { title: true, status: true, startsAt: true, endsAt: true, locationName: true } },
      ticket: { select: { token: true, checkedInAt: true } },
      // Hanya status & hasil — isi jawaban (terenkripsi) tidak pernah dimuat di halaman ini.
      screening: { select: { status: true, outcome: true } },
      donation: { select: { donatedAt: true } },
    },
  });
  if (!reg) notFound();
  const profile = await prisma.donorProfile.findUnique({ where: { userId: me.id }, select: { gender: true } });

  const st = reg.ticket ? ticketState(reg.ticket, reg, reg.event) : null;
  const locked = !!reg.ticket?.checkedInAt || reg.screening?.status === "REVIEWED";
  const checkedIn = st?.state === "CHECKED_IN";
  const qr = reg.ticket && !checkedIn ? await QRCode.toString(qrPayload(reg.ticket.token), { type: "svg", margin: 1, width: 240, errorCorrectionLevel: "M" }) : null;
  const questions = questionsFor(profile?.gender);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/dashboard/tiket" className="text-sm font-semibold text-brand-600 hover:underline">← Semua tiket</Link>
      <header>
        <h1 className="text-2xl font-extrabold">{reg.event.title}</h1>
        <p className="text-sm text-muted">{fmtDate(reg.event.startsAt)} • {fmtTimeRange(reg.event.startsAt, reg.event.endsAt)} • {reg.event.locationName}</p>
      </header>
      <Flash ok={ok} error={error} />

      {reg.donation && (
        <div role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Donor selesai pada {fmtDate(reg.donation.donatedAt)} {fmtTime(reg.donation.donatedAt)}. Terima kasih!
        </div>
      )}

      {reg.ticket && checkedIn && (() => {
        // Setelah check-in QR tidak dipakai lagi, jadi diganti status terbaru supaya pendonor tidak bingung.
        const view = reg.donation
          ? { box: "bg-emerald-50 text-emerald-900", title: "Donor selesai", text: "Check-in dan donor sudah selesai. Terima kasih sudah mendonor." }
          : reg.screening?.status === "REVIEWED" && reg.screening.outcome === "DEFERRED"
            ? { box: "bg-amber-50 text-amber-900", title: "Donor ditunda", text: "Petugas medis menunda donormu di kegiatan ini. Tanyakan alasannya langsung ke petugas medis di lokasi." }
            : reg.screening?.status === "REVIEWED" && reg.screening.outcome === "ELIGIBLE"
              ? { box: "bg-teal-50 text-teal-900", title: "Layak donor", text: "Kamu dinyatakan layak donor. Ikuti arahan petugas medis, donor selesai dicatat oleh petugas medis." }
              : { box: "bg-brand-50 text-brand-900", title: "Check-in berhasil", text: "Tiketmu sudah dipakai. Tunggu giliran pemeriksaan oleh petugas medis. Donor selesai dicatat oleh petugas medis." };
        return (
          <section role="status" className={`card space-y-1 p-6 text-center ${view.box}`} aria-label="Status donor">
            <div className="text-xs font-semibold uppercase tracking-wide opacity-70">Status tiket: {TICKET_LABEL.CHECKED_IN}</div>
            <h2 className="text-lg font-extrabold">{view.title}</h2>
            <p className="mx-auto max-w-sm text-sm">{view.text}</p>
          </section>
        );
      })()}

      {reg.ticket && st && qr && (
        <section className="card flex flex-col items-center gap-3 p-6 text-center" aria-label="Tiket QR">
          <h2 className="font-extrabold">Tiket QR</h2>
          <div className="rounded-xl bg-white p-2 ring-1 ring-brand-100" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="Kode QR tiket" />
          <div className="text-sm">Status tiket: <span className="font-bold">{TICKET_LABEL[st.state]}</span></div>
          <p className="max-w-sm text-xs text-muted">{st.reason} Tunjukkan kode ini ke Staff di lokasi. Check-in bukan berarti donor selesai: donor dinyatakan selesai oleh petugas medis.</p>
          <details className="text-xs text-muted">
            <summary className="cursor-pointer font-semibold">Kode manual (jika QR tidak terbaca)</summary>
            <code className="mt-1 block select-all break-all rounded bg-brand-50 px-2 py-1">{reg.ticket.token}</code>
          </details>
        </section>
      )}

      <section className="card space-y-4 p-6">
        <div>
          <h2 className="font-extrabold">Screening kesehatan</h2>
          <p className="text-xs text-muted">
            Status: <span className="font-semibold">{reg.screening ? SCREEN_LABEL[reg.screening.status] : "Belum diisi"}</span>
            {reg.screening?.outcome === "ELIGIBLE" && " • layak donor"}
            {reg.screening?.outcome === "DEFERRED" && " • ditunda (tanyakan ke petugas medis)"}
          </p>
          <p className="mt-1 text-xs text-muted">Jawabanmu dienkripsi. Hanya petugas medis yang bertugas di kegiatan ini yang dapat membacanya. Staff, Admin, dan Developer tidak bisa.</p>
        </div>

        {!profile ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Lengkapi <Link href="/dashboard/profil" className="font-semibold underline">profil pendonor</Link> dulu sebelum mengisi screening.
          </p>
        ) : locked ? (
          <p className="text-sm text-muted">Screening sudah dikunci (setelah check-in atau setelah ditinjau).</p>
        ) : reg.event.status !== "PUBLISHED" || reg.event.endsAt < new Date() ? (
          <p className="text-sm text-muted">Kegiatan ini sudah tidak aktif.</p>
        ) : (
          <form action={submitScreening} className="space-y-4">
            <input type="hidden" name="registrationId" value={reg.id} />
            {reg.screening && <p className="rounded-xl bg-brand-50 px-3 py-2 text-xs">Screening sudah terkirim. Mengirim ulang akan menimpa jawaban sebelumnya (hanya bisa sebelum check-in).</p>}
            {questions.map((q, i) => (
              <fieldset key={q.id} className="space-y-2">
                <legend className="text-sm font-semibold">{i + 1}. {q.text}</legend>
                <div className="flex gap-2">
                  <label><input type="radio" name={`q_${q.id}`} value="yes" required className="sr-only" /><span className="chip">Ya</span></label>
                  <label><input type="radio" name={`q_${q.id}`} value="no" required className="sr-only" /><span className="chip">Tidak</span></label>
                </div>
              </fieldset>
            ))}
            <div>
              <label htmlFor="complaint" className="label">Keluhan kesehatan hari ini (opsional)</label>
              <textarea id="complaint" name="complaint" rows={3} maxLength={500} className="input" />
            </div>
            <button className="btn btn-primary w-full">{reg.screening ? "Kirim Ulang Screening" : "Kirim Screening & Buat Tiket"}</button>
          </form>
        )}
      </section>
    </div>
  );
}
