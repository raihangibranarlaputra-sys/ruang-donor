import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { saveBloodStock } from "@/app/_actions/stok";
import { BloodBadge, Flash } from "@/components/ui";
import { BLOOD_ORDER } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { STOCK_LABEL, STOCK_LOW, STOCK_MAX, STOCK_STYLE, stockLevel } from "@/lib/stock";

export const metadata: Metadata = { title: "Stok Darah" };
export const dynamic = "force-dynamic";

export default async function AdminStokPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const rows = await prisma.bloodStock.findMany({ include: { updatedBy: { select: { name: true } } } });
  const byType = new Map(rows.map((r) => [r.bloodType, r]));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold">Stok Darah</h1>
        <p className="text-sm text-muted">
          Isi jumlah kantong darah yang tersedia per golongan. Angka ini tampil di halaman Permintaan Darah. Stok di bawah {STOCK_LOW} kantong ditandai menipis.
          Golongan yang belum diisi tampil sebagai &quot;Belum diisi&quot;, bukan 0.
        </p>
      </header>
      <Flash ok={ok} error={error} />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BLOOD_ORDER.map((t) => {
          const row = byType.get(t);
          const level = row ? stockLevel(row.units) : null;
          return (
            <li key={t} className="card space-y-3 p-4">
              <div className="flex items-center justify-between">
                <BloodBadge type={t} size="lg" />
                {level ? (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STOCK_STYLE[level]}`}>{STOCK_LABEL[level]}</span>
                ) : (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-600">Belum diisi</span>
                )}
              </div>
              <form action={saveBloodStock} className="space-y-2">
                <input type="hidden" name="bloodType" value={t} />
                <label className="label" htmlFor={`stok-${t}`}>Jumlah kantong</label>
                <input
                  id={`stok-${t}`} name="units" type="number" inputMode="numeric" required min={0} max={STOCK_MAX} step={1}
                  defaultValue={row?.units ?? ""} className="input"
                />
                <button className="btn btn-primary w-full text-sm">Simpan</button>
              </form>
              <p className="text-[11px] text-muted">
                {row ? `Diubah ${fmtDate(row.updatedAt)}${row.updatedBy ? ` oleh ${row.updatedBy.name}` : ""}` : "Belum pernah diisi"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
