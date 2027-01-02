import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import PetaLokasi from "@/components/PetaLokasi";
import { fmtDate, fmtTimeRange } from "@/lib/format";
import { koordinatValid, type MapPoint } from "@/lib/peta";

export const metadata: Metadata = { title: "Peta Lokasi Donor" };
export const dynamic = "force-dynamic";

export default async function PetaPage() {
  // Hanya lokasi yang koordinatnya sudah diisi yang bisa ditampilkan di peta.
  const [rs, kegiatan] = await Promise.all([
    prisma.hospital.findMany({ where: { latitude: { not: null }, longitude: { not: null } }, orderBy: { name: "asc" } }),
    prisma.donationEvent.findMany({
      where: { status: "PUBLISHED", endsAt: { gte: new Date() }, latitude: { not: null }, longitude: { not: null } },
      orderBy: { startsAt: "asc" },
      take: 50,
    }),
  ]);

  const points: MapPoint[] = [
    ...rs.map((h) => ({
      id: `h-${h.id}`,
      kind: "UDD" as const,
      name: h.name,
      address: [h.address, h.city].filter(Boolean).join(", ") || null,
      info: h.phone ? `Telp. ${h.phone}` : null,
      href: null,
      lat: Number(h.latitude),
      lng: Number(h.longitude),
    })),
    ...kegiatan.map((e) => ({
      id: `e-${e.id}`,
      kind: "EVENT" as const,
      name: e.title,
      address: [e.locationName, e.address].filter(Boolean).join(", ") || null,
      info: `${fmtDate(e.startsAt)}, ${fmtTimeRange(e.startsAt, e.endsAt)}`,
      href: `/kegiatan/${e.slug}`,
      lat: Number(e.latitude),
      lng: Number(e.longitude),
    })),
  ].filter((p) => koordinatValid(p.lat, p.lng));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-5">
        <h1 className="text-3xl font-extrabold text-brand-800">Peta Lokasi Donor</h1>
        <p className="mt-1 text-sm text-muted">
          UDD PMI, rumah sakit, dan kegiatan donor darah di Bandar Lampung. Hanya lokasi yang sudah dilengkapi koordinatnya yang tampil.
        </p>
      </header>
      {points.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">Belum ada lokasi yang dilengkapi koordinatnya.</div>
      ) : (
        <PetaLokasi points={points} />
      )}
    </div>
  );
}
