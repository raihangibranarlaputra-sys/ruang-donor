import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/auth";
import { BLOOD_LABEL } from "@/lib/blood";
import { temaSertifikat } from "@/lib/sertifikat-tema";
import { sertifikatSvg } from "@/lib/sertifikat-svg";
import { renderNama } from "@/lib/sertifikat-nama";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Sertifikat donor (PNG) untuk satu donor yang sudah selesai. Hanya pemilik donor yang bisa mengunduh.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi("USER");
  if ("error" in auth) return auth.error;
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return Response.json({ error: "Donor tidak ditemukan." }, { status: 404 });

  const donation = await prisma.donation.findFirst({
    where: { id, status: "COMPLETED", donor: { userId: auth.user.id } },
    select: {
      id: true, donorId: true, donatedAt: true, units: true,
      donor: { select: { bloodType: true } },
      hospital: { select: { name: true } }, event: { select: { title: true } },
    },
  });
  if (!donation) return Response.json({ error: "Donor tidak ditemukan." }, { status: 404 });

  // Donor ke-berapa: jumlah donor SELESAI milik pendonor ini sampai (dan termasuk) donor pada sertifikat ini.
  const donorKe = await prisma.donation.count({
    where: { donorId: donation.donorId, status: "COMPLETED", donatedAt: { lte: donation.donatedAt } },
  });
  // Template sertifikat mengikuti lencana yang diraih pada donor ke-N.
  const { lencana, bintang } = temaSertifikat(donorKe);

  const logo = await sharp(await readFile(path.join(process.cwd(), "public", "logo.png"))).resize(180, 180, { fit: "inside" }).png().toBuffer();
  const logoUri = `data:image/png;base64,${logo.toString("base64")}`;
  const nomor = `RD-${donation.donatedAt.getFullYear()}-${donation.id.slice(0, 8).toUpperCase()}`;

  const namaGambar = await renderNama(auth.user.name, "#a3121f");
  const svg = sertifikatSvg({
    lencana, bintang, donorKe, logoUri,
    nama: auth.user.name, namaGambar,
    tempat: donation.hospital?.name ?? donation.event?.title ?? "Ruang Donor",
    tanggal: fmtDate(donation.donatedAt),
    golongan: BLOOD_LABEL[donation.donor.bloodType],
    nomor, units: donation.units,
  });

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="sertifikat-donor-${nomor}.png"`,
      "Cache-Control": "private, no-store",
    },
  });
}
