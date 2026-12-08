import type { Metadata } from "next";
import Scanner from "@/components/Scanner";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { parseDay, todayWib } from "@/lib/self-donation";

export const metadata: Metadata = { title: "Donor Mandiri (Staff)" };
export const dynamic = "force-dynamic";

export default async function StaffMandiri({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(); // semua Staff aktif boleh melayani donor mandiri
  const { ok, error } = await searchParams;
  const today = parseDay(todayWib())!;
  // Hanya angka: tidak ada data pribadi di sini.
  const [waiting, registered] = await Promise.all([
    prisma.selfDonation.count({ where: { status: "SCHEDULED", plannedFor: today } }),
    prisma.selfDonation.count({ where: { queueDate: today, status: { in: ["CHECKED_IN", "COMPLETED", "DEFERRED"] } } }),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <header>
        <h1 className="text-2xl font-extrabold">Donor Mandiri</h1>
        <p className="text-sm text-muted">
          Pindai QR pendonor yang datang, daftarkan, lalu berikan struk nomor antrian. Hari ini: jadwal belum datang <b>{waiting}</b> • sudah didaftarkan <b>{registered}</b>.
        </p>
      </header>
      <Flash ok={ok} error={error} />
      <Scanner endpoint="/api/staff/mandiri/scan" />
    </div>
  );
}
