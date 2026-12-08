import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { fmtDate, fmtTime } from "@/lib/format";

export const metadata: Metadata = { title: "Error Log" };
export const dynamic = "force-dynamic";

export default async function ErrorLogPage() {
  const rows = await prisma.errorLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 text-2xl font-extrabold">Error Log</h1>
      <p className="mb-4 text-sm text-muted">100 error terakhir, sudah disanitasi: email, nomor HP, token, dan URL database dibuang. Rute yang menyentuh data sensitif hanya mencatat jenis error.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted"><tr><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Rute</th><th className="px-4 py-3">Pesan</th><th className="px-4 py-3">Digest</th></tr></thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">Belum ada error tercatat.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3">{fmtDate(r.createdAt)} {fmtTime(r.createdAt)}</td>
                <td className="px-4 py-3 text-xs">{r.method} {r.route}</td>
                <td className="px-4 py-3">{r.message}</td>
                <td className="px-4 py-3 text-xs text-muted">{r.digest ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
