import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireMedic } from "@/lib/auth";
import { completeDonation, reviewScreening } from "@/app/_actions/medis";
import { Flash, BloodBadge } from "@/components/ui";
import { audit } from "@/lib/audit";
import { DONOR_INTERVAL_DAYS } from "@/lib/blood";
import { decryptText } from "@/lib/crypto";
import { fmtDate, fmtTime } from "@/lib/format";
import { QUESTIONS, type ScreeningPayload } from "@/lib/screening";

export const metadata: Metadata = { title: "Tinjauan Screening" };
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MedisScreeningPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string; ubah?: string }> }) {
  const medic = await requireMedic();
  const { id } = await params;
  const { ok, error, ubah } = await searchParams;
  if (!UUID.test(id)) notFound();

  const sub = await prisma.screeningSubmission.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, donorProfile: { select: { bloodType: true, gender: true, birthDate: true, weightKg: true, lastDonationDate: true } } } },
      registration: { select: { ticket: { select: { checkedInAt: true } }, donation: { select: { donatedAt: true } } } },
    },
  });
  if (!sub) notFound();
  // Izin: ditugaskan di kegiatan ini DAN peserta sudah check-in (data hanya dibuka bila dibutuhkan untuk pemeriksaan).
  const assigned = await prisma.eventAssignment.findUnique({ where: { eventId_userId: { eventId: sub.eventId, userId: medic.id } }, select: { id: true } });
  if (!assigned || !sub.registration.ticket?.checkedInAt) notFound();

  let payload: ScreeningPayload | null = null;
  let note: string | null = null;
  try {
    payload = JSON.parse(decryptText(sub.answersEnc, sub.registrationId)) as ScreeningPayload;
    if (sub.reviewNoteEnc) note = decryptText(sub.reviewNoteEnc, sub.registrationId);
  } catch {
    payload = null;
  }
  // Jejak akuntabilitas: siapa membuka screening (tanpa isi). Tidak memuat nama peserta.
  await audit(medic.id, "SCREENING_VIEWED", "screening_submissions", sub.id);

  const p = sub.user.donorProfile;
  const age = p?.birthDate ? Math.floor((Date.now() - p.birthDate.getTime()) / (365.25 * 86400000)) : null;
  const daysSince = p?.lastDonationDate ? Math.floor((Date.now() - p.lastDonationDate.getTime()) / 86400000) : null;
  const done = !!sub.registration.donation;
  // Hasil "ditunda" ditampilkan sebagai kartu hasil, bukan form, kecuali petugas menekan "Ubah hasil".
  const deferredLocked = !done && sub.status === "REVIEWED" && sub.outcome === "DEFERRED" && ubah !== "1";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/medis/kegiatan/${sub.eventId}`} className="text-sm font-semibold text-brand-600 hover:underline">← Daftar peserta</Link>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{sub.user.name}</h1>
        {p && <BloodBadge type={p.bloodType} size="lg" />}
      </header>
      <Flash ok={ok} error={error} />

      <section className="card grid gap-2 p-5 text-sm sm:grid-cols-2">
        <div>Usia: <span className="font-semibold">{age ?? "—"}</span></div>
        <div>Jenis kelamin: <span className="font-semibold">{p?.gender === "MALE" ? "Laki-laki" : p?.gender === "FEMALE" ? "Perempuan" : "—"}</span></div>
        <div>Berat badan: <span className="font-semibold">{p?.weightKg ? `${p.weightKg} kg` : "—"}</span></div>
        <div>
          Donor terakhir: <span className="font-semibold">{p?.lastDonationDate ? fmtDate(p.lastDonationDate) : "belum ada"}</span>
          {daysSince !== null && daysSince < DONOR_INTERVAL_DAYS && <span className="ml-1 font-bold text-rose-700">(baru {daysSince} hari; jeda minimal {DONOR_INTERVAL_DAYS} hari)</span>}
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-extrabold">Jawaban screening</h2>
        {!payload ? (
          <p className="text-sm text-rose-700">Jawaban tidak dapat dibuka (kunci enkripsi berbeda atau data rusak). Hubungi Developer.</p>
        ) : (
          <ol className="space-y-2 text-sm">
            {QUESTIONS.filter((q) => q.id in payload!.answers).map((q) => {
              const a = payload!.answers[q.id]!;
              const risky = a === q.riskWhen;
              return (
                <li key={q.id} className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2 ${risky ? "bg-rose-50" : "bg-brand-50/50"}`}>
                  <span>{q.text}</span>
                  <span className={`shrink-0 font-bold ${risky ? "text-rose-700" : ""}`}>{a === "yes" ? "Ya" : "Tidak"}</span>
                </li>
              );
            })}
          </ol>
        )}
        {payload?.complaint && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm"><div className="text-xs font-bold uppercase text-rose-700">Keluhan</div>{payload.complaint}</div>
        )}
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-extrabold">Hasil tinjauan</h2>
        {done ? (
          <p className="text-sm font-semibold text-emerald-700">Donor selesai pada {fmtDate(sub.registration.donation!.donatedAt)}. Tinjauan tidak bisa diubah lagi.</p>
        ) : deferredLocked ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-rose-700">Hasil: Ditunda. Peserta ini tidak donor pada kegiatan ini.</p>
            {sub.reviewedAt && <p className="text-xs text-muted">Ditinjau pada {fmtDate(sub.reviewedAt)} {fmtTime(sub.reviewedAt)}</p>}
            {note && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm">
                <div className="text-xs font-bold uppercase text-rose-700">Catatan petugas</div>
                {note}
              </div>
            )}
            <Link href={`/medis/screening/${sub.id}?ubah=1`} className="btn btn-outline">Ubah hasil</Link>
          </div>
        ) : (
          <form action={reviewScreening} className="space-y-3">
            <input type="hidden" name="id" value={sub.id} />
            <div className="flex flex-wrap gap-2">
              <label><input type="radio" name="outcome" value="ELIGIBLE" required defaultChecked={sub.outcome === "ELIGIBLE"} className="sr-only" /><span className="chip">Layak donor</span></label>
              <label><input type="radio" name="outcome" value="DEFERRED" required defaultChecked={sub.outcome === "DEFERRED"} className="sr-only" /><span className="chip">Ditunda</span></label>
            </div>
            <div>
              <label htmlFor="note" className="label">Catatan petugas (opsional, dienkripsi)</label>
              <textarea id="note" name="note" rows={2} maxLength={300} defaultValue={note ?? ""} className="input" />
            </div>
            <button className="btn btn-primary">Simpan Hasil Tinjauan</button>
          </form>
        )}
      </section>

      {!done && sub.status === "REVIEWED" && sub.outcome === "ELIGIBLE" && (
        <section className="card space-y-2 border-emerald-200 p-5">
          <h2 className="font-extrabold">Donor selesai</h2>
          <p className="text-sm text-muted">Tekan setelah kantong darah benar-benar diambil. Ini menambah riwayat donor, jumlah donasi, leaderboard, dan badge pendonor.</p>
          <form action={completeDonation}>
            <input type="hidden" name="id" value={sub.id} />
            <button className="btn btn-primary">Tandai donor selesai</button>
          </form>
        </section>
      )}
    </div>
  );
}
