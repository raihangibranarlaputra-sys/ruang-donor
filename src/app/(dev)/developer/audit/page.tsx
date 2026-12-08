import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { fmtDate, fmtTime } from "@/lib/format";
import { cleanMetadata } from "@/lib/sanitize";
import { ROLE_LABEL } from "@/lib/roles";

export const metadata: Metadata = { title: "Audit Log" };
export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" }, take: 200,
    select: { id: true, action: true, entity: true, entityId: true, metadata: true, createdAt: true, actor: { select: { name: true, role: true } } },
  });
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 text-2xl font-extrabold">Audit Log</h1>
      <p className="mb-4 text-sm text-muted">200 aktivitas sistem terakhir. Password, token, dan isi screening tidak pernah dicatat di sini.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted"><tr><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Pelaku</th><th className="px-4 py-3">Aksi</th><th className="px-4 py-3">Objek</th><th className="px-4 py-3">Rincian</th></tr></thead>
          <tbody className="divide-y divide-brand-100">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Belum ada aktivitas.</td></tr>}
            {rows.map((r) => {
              const meta = cleanMetadata((r.metadata ?? undefined) as Record<string, unknown> | undefined);
              return (
                <tr key={r.id}>
                  <td className="whitespace-nowrap px-4 py-3">{fmtDate(r.createdAt)} {fmtTime(r.createdAt)}</td>
                  <td className="px-4 py-3">{r.actor ? `${r.actor.name} (${ROLE_LABEL[r.actor.role]})` : "—"}</td>
                  <td className="px-4 py-3 font-semibold">{r.action}</td>
                  {/* Objek screening: nama tabel saja, tanpa ID, supaya tidak bisa dikaitkan ke individu */}
                  <td className="px-4 py-3 text-xs text-muted">{r.entity}{r.entityId && !/screening/.test(r.entity) ? ` · ${r.entityId.slice(0, 8)}` : ""}</td>
                  <td className="px-4 py-3 text-xs text-muted">{meta && Object.keys(meta).length ? JSON.stringify(meta) : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
