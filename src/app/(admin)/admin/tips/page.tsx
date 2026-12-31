import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createHealthTip, deleteHealthTip, setHealthTipActive } from "@/app/actions";
import { Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Tips Kesehatan" };
export const dynamic = "force-dynamic";

export default async function AdminTips({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const tips = await prisma.healthTip.findMany({ orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold">Tips Kesehatan</h1>
        <p className="text-sm text-muted">Dashboard pendonor menampilkan maksimal 5 tips aktif terbaru.</p>
      </header>
      <Flash ok={ok} error={error} />

      <form action={createHealthTip} className="card space-y-3 p-5">
        <div>
          <label className="label" htmlFor="title">Judul</label>
          <input id="title" name="title" required minLength={5} maxLength={200} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="body">Isi</label>
          <textarea id="body" name="body" required minLength={10} maxLength={2000} rows={3} className="input" />
        </div>
        <button className="btn btn-primary">Tambah Tips</button>
      </form>

      <ul className="space-y-3">
        {tips.length === 0 && <li className="card p-8 text-center text-sm text-muted">Belum ada tips.</li>}
        {tips.map((t) => (
          <li key={t.id} className="card flex flex-wrap items-start gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="font-bold">{t.title}</div>
              <p className="mt-1 text-sm text-muted">{t.body}</p>
              <div className="mt-1 text-xs text-muted">{fmtDate(t.createdAt)} • {t.isActive ? "Aktif" : "Nonaktif"}</div>
            </div>
            <form action={setHealthTipActive}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="active" value={t.isActive ? "0" : "1"} />
              <button className="btn btn-outline !px-3 !py-1.5">{t.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
            </form>
            <details>
              <summary className="btn btn-outline !px-3 !py-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">Hapus</summary>
              <form action={deleteHealthTip} className="mt-2">
                <input type="hidden" name="id" value={t.id} />
                <button className="btn btn-primary !px-3 !py-1.5">Ya, hapus</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
