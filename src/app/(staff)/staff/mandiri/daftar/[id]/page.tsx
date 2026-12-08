import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { BLOOD_LABEL } from "@/lib/blood";
import { registerSelfDonation } from "@/app/_actions/mandiri";
import { checkinState, fmtDay } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Pendaftaran Donor Mandiri" };
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const QUESTIONS = [
  { name: "ate", label: "Pendonor sudah makan hari ini" },
  { name: "slept", label: "Pendonor tidur cukup (sekitar 5 jam atau lebih)" },
  { name: "healthy", label: "Pendonor merasa sehat hari ini" },
  { name: "identity", label: "Identitas pendonor cocok dengan nama di bawah" },
] as const;

export default async function DaftarMandiri({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff();
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!UUID.test(id)) notFound();
  const sd = await prisma.selfDonation.findUnique({
    where: { id },
    select: {
      id: true, status: true, plannedFor: true, queueNumber: true,
      hospital: { select: { name: true } },
      user: { select: { name: true, donorProfile: { select: { bloodType: true, lastDonationDate: true } } } },
    },
  });
  if (!sd) notFound();
  if (sd.status === "CHECKED_IN") redirect(`/staff/mandiri/struk/${sd.id}`);
  const st = checkinState(sd, sd.user.donorProfile?.lastDonationDate ?? null);
  const bt = sd.user.donorProfile?.bloodType;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/staff/mandiri" className="text-sm font-semibold text-brand-600 hover:underline">← Kembali ke pemindai</Link>
      <header>
        <h1 className="text-2xl font-extrabold">Pendaftaran Donor Mandiri</h1>
        <p className="text-sm text-muted">{sd.hospital.name} • Jadwal {fmtDay(sd.plannedFor)}</p>
      </header>
      <Flash ok={ok} error={error} />
      <div className="card space-y-1 p-5">
        <div className="text-lg font-bold">{sd.user.name}</div>
        <div className="text-sm text-muted">Golongan darah: {bt ? BLOOD_LABEL[bt] : "—"}</div>
      </div>
      {st.state !== "REGISTERED" ? (
        <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{st.reason}</div>
      ) : (
        <form action={registerSelfDonation} className="card space-y-3 p-5">
          <input type="hidden" name="id" value={sd.id} />
          <p className="text-sm font-semibold">Tanyakan ke pendonor, lalu centang bila jawabannya ya:</p>
          {QUESTIONS.map((q) => (
            <label key={q.name} className="flex items-start gap-2 text-sm">
              <input type="checkbox" name={q.name} required className="mt-0.5 h-4 w-4" />
              <span>{q.label}</span>
            </label>
          ))}
          <p className="text-xs text-muted">Jawaban tidak disimpan. Kalau ada yang tidak, jangan didaftarkan; sarankan pendonor menunda donor.</p>
          <button type="submit" className="btn btn-primary">Daftarkan dan buat nomor antrian</button>
        </form>
      )}
    </div>
  );
}
