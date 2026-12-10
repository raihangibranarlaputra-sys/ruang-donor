import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_LABEL, STATUS_LABEL, URGENCY_LABEL } from "@/lib/blood";

export const dynamic = "force-dynamic";

// Sel yang diawali = + - @ bisa dibaca Excel sebagai rumus; beri awalan ' agar aman.
function cell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// Ekspor laporan permintaan darah (CSV) khusus Admin.
// Sengaja tidak menyertakan nama pasien maupun nomor HP, hanya data agregat per permintaan.
export async function GET() {
  await requireAdmin();

  const rows = await prisma.bloodRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      hospital: { select: { name: true } },
      _count: { select: { selfDonations: true } },
    },
  });

  const header = ["Tanggal", "Golongan Darah", "Lokasi", "Urgensi", "Kantong Dibutuhkan", "Kantong Terpenuhi", "Jadwal Donor", "Sampel", "Status"];
  const lines = rows.map((r) =>
    [
      r.createdAt.toISOString().slice(0, 10),
      BLOOD_LABEL[r.bloodType],
      r.hospital.name,
      URGENCY_LABEL[r.urgency],
      r.unitsNeeded,
      r.unitsFilled,
      r._count.selfDonations,
      r.sampleReceivedAt ? "Diterima" : "Belum",
      STATUS_LABEL[r.status],
    ].map(cell).join(","),
  );

  const csv = "\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n");
  const today = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="permintaan-darah-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
