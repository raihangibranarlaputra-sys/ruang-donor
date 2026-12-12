import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/auth";
import { BLOOD_LABEL } from "@/lib/blood";
import { temaSertifikat } from "@/lib/sertifikat-tema";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
/** Potong teks panjang supaya tidak keluar dari sertifikat. */
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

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
  const { tema: t, lencana, bintang } = temaSertifikat(donorKe);

  const logo = await sharp(await readFile(path.join(process.cwd(), "public", "logo.png"))).resize(150, 150, { fit: "inside" }).png().toBuffer();
  const logoUri = `data:image/png;base64,${logo.toString("base64")}`;
  const nama = esc(cut(auth.user.name, 44));
  const namaSize = auth.user.name.length > 28 ? 48 : auth.user.name.length > 20 ? 62 : 76; // nama panjang dikecilkan agar muat
  const tempat = esc(cut(donation.hospital?.name ?? donation.event?.title ?? "Ruang Donor", 60));
  const nomor = `RD-${donation.donatedAt.getFullYear()}-${donation.id.slice(0, 8).toUpperCase()}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1130" viewBox="0 0 1600 1130" font-family="DejaVu Sans, Arial, Helvetica, sans-serif">
  <rect width="1600" height="1130" fill="${t.bg}"/>
  <rect x="40" y="40" width="1520" height="1050" rx="24" fill="${t.card}" stroke="${t.frame}" stroke-width="${t.frameWidth}"/>
  <rect x="64" y="64" width="1472" height="1002" rx="14" fill="none" stroke="${t.frameSoft}" stroke-width="3"/>
  <image href="${logoUri}" x="725" y="110" width="150" height="150"/>
  <text x="800" y="330" text-anchor="middle" font-size="30" letter-spacing="8" fill="${t.accent}" font-weight="700">RUANG DONOR</text>
  <text x="800" y="420" text-anchor="middle" font-size="68" font-weight="800" fill="${t.ink}">SERTIFIKAT DONOR DARAH</text>
  <text x="800" y="500" text-anchor="middle" font-size="28" fill="${t.muted}">Diberikan dengan penuh terima kasih kepada</text>
  <text x="800" y="610" text-anchor="middle" font-size="${namaSize}" font-weight="800" fill="${t.accent}">${nama}</text>
  <line x1="400" y1="640" x2="1200" y2="640" stroke="${t.frameSoft}" stroke-width="3"/>
  <text x="800" y="710" text-anchor="middle" font-size="30" fill="${t.ink}">atas kepeduliannya mendonorkan darah (golongan ${esc(BLOOD_LABEL[donation.donor.bloodType])})</text>
  <text x="800" y="760" text-anchor="middle" font-size="30" fill="${t.ink}">pada ${esc(fmtDate(donation.donatedAt))} di ${tempat}</text>
  <text x="800" y="820" text-anchor="middle" font-size="34" font-weight="800" fill="${t.accent}">Donor ke-${donorKe} · Lencana ${esc(lencana)}</text>
  <text x="800" y="895" text-anchor="middle" font-size="26" font-style="italic" fill="${t.muted}">Satu langkah kecilmu bisa menyelamatkan nyawa.</text>
  <text x="800" y="990" text-anchor="middle" font-size="22" fill="${t.muted}">No. ${esc(nomor)} · ${donation.units} kantong</text>
  <text x="800" y="1035" text-anchor="middle" font-size="30" letter-spacing="6" fill="${t.accent}">${"★".repeat(bintang)}${"☆".repeat(5 - bintang)}</text>
</svg>`;

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="sertifikat-donor-${nomor}.png"`,
      "Cache-Control": "private, no-store",
    },
  });
}
