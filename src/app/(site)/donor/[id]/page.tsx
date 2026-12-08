import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Avatar, BloodBadge, Icon } from "@/components/ui";
import { DONOR_INTERVAL_DAYS } from "@/lib/blood";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Profil Pendonor" };
export const dynamic = "force-dynamic";

const waNumber = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.startsWith("0") ? `62${d.slice(1)}` : d;
};

export default async function DonorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [donor, viewer] = await Promise.all([
    prisma.donorProfile.findUnique({
      where: { id },
      include: { user: { select: { name: true, phone: true, avatarUrl: true, status: true } }, _count: { select: { donations: { where: { status: "COMPLETED" } } } } },
    }),
    getCurrentUser(),
  ]);
  if (!donor || donor.user.status !== "ACTIVE") notFound();

  const daysSince = donor.lastDonationDate ? Math.floor((Date.now() - donor.lastDonationDate.getTime()) / 86400000) : null;
  const eligible = daysSince === null || daysSince >= DONOR_INTERVAL_DAYS;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/cari-donor" className="text-sm font-semibold text-brand-600 hover:underline">← Kembali ke pencarian</Link>
      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={donor.user.name} url={viewer ? donor.user.avatarUrl : null} size={72} />
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold">{donor.user.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
              <BloodBadge type={donor.bloodType} size="lg" />
              {donor.isVerified && <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Terverifikasi</span>}
              <span className="flex items-center gap-1"><Icon name="pin" className="h-4 w-4" /> {donor.district ? `${donor.district}, ` : ""}{donor.city}</span>
            </div>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-brand-50 p-3"><dt className="text-xs text-muted">Total donor</dt><dd className="text-xl font-extrabold">{donor._count.donations}</dd></div>
          <div className="rounded-xl bg-brand-50 p-3"><dt className="text-xs text-muted">Donor terakhir</dt><dd className="text-sm font-bold">{donor.lastDonationDate ? fmtDate(donor.lastDonationDate) : "Belum ada"}</dd></div>
          <div className="rounded-xl bg-brand-50 p-3"><dt className="text-xs text-muted">Status</dt><dd className={`text-sm font-bold ${donor.isAvailable && eligible ? "text-emerald-700" : "text-amber-700"}`}>{donor.isAvailable && eligible ? "Siap donor" : "Belum siap"}</dd></div>
        </dl>

        <div className="mt-6 rounded-xl border border-brand-100 p-4">
          <h2 className="font-extrabold">Hubungi pendonor</h2>
          {viewer ? (
            donor.user.phone && donor.isAvailable ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`https://wa.me/${waNumber(donor.user.phone)}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">WhatsApp</a>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">Pendonor ini sedang tidak tersedia untuk dihubungi.</p>
            )
          ) : (
            <p className="mt-2 text-sm text-muted">
              Demi privasi pendonor, kontak hanya terlihat untuk pengguna yang sudah masuk.{" "}
              <Link href={`/masuk?next=/donor/${id}`} className="font-semibold text-brand-600 hover:underline">Masuk</Link> atau{" "}
              <Link href={`/daftar?next=/donor/${id}`} className="font-semibold text-brand-600 hover:underline">daftar</Link>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
