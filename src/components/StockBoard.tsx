import { prisma } from "@/lib/prisma";
import { BloodBadge, SectionHead } from "@/components/ui";
import { BLOOD_ORDER } from "@/lib/blood";
import { fmtDate } from "@/lib/format";
import { STOCK_LABEL, STOCK_STYLE, stockLevel } from "@/lib/stock";

/** Stok darah per golongan, dibaca dari tabel yang diisi Admin. Tidak ada data pribadi di sini. */
export default async function StockBoard() {
  const rows = await prisma.bloodStock.findMany({ select: { bloodType: true, units: true, updatedAt: true } });
  const byType = new Map(rows.map((r) => [r.bloodType, r]));
  const latest = rows.reduce<Date | null>((a, r) => (!a || r.updatedAt > a ? r.updatedAt : a), null);

  return (
    <section className="card p-5" aria-label="Stok darah">
      <SectionHead title="Stok Darah" />
      <p className="mb-3 text-xs text-muted">
        {latest ? `Diperbarui ${fmtDate(latest)} oleh Admin.` : "Stok belum diisi oleh Admin."} Angka ini jumlah kantong yang tercatat, bukan jaminan ketersediaan.
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BLOOD_ORDER.map((t) => {
          const row = byType.get(t);
          const level = row ? stockLevel(row.units) : null;
          return (
            <li key={t} className="rounded-xl border border-brand-100 p-3 text-center">
              <BloodBadge type={t} size="lg" />
              <div className="mt-2 text-xl font-extrabold">{row ? row.units : "-"}</div>
              <div className="text-[11px] text-muted">kantong</div>
              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${level ? STOCK_STYLE[level] : "bg-zinc-100 text-zinc-600"}`}>
                {level ? STOCK_LABEL[level] : "Belum diisi"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
