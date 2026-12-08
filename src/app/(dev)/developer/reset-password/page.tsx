import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Flash } from "@/components/ui";
import { fmtDate, fmtTime } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/roles";
import ResetCard, { type ResetCardProps } from "./ResetCard";

export const metadata: Metadata = { title: "Reset Password" };
export const dynamic = "force-dynamic";

const STATUS = { PENDING: "Menunggu", COMPLETED: "Selesai", REJECTED: "Ditolak" } as const;
const stamp = (d: Date) => `${fmtDate(d)} ${fmtTime(d)}`;

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const [pending, history] = await Promise.all([
    prisma.passwordResetRequest.findMany({
      // menunggu, ditambah yang baru selesai (<5 menit) agar password sementara tetap tampil di layar pemrosesnya
      where: { OR: [{ status: "PENDING" }, { status: "COMPLETED", handledAt: { gte: new Date(Date.now() - 5 * 60 * 1000) } }] },
      orderBy: { createdAt: "asc" }, take: 100,
      include: { user: { select: { name: true, role: true, status: true, createdAt: true } } },
    }),
    prisma.passwordResetRequest.findMany({
      where: { status: { not: "PENDING" } }, orderBy: { handledAt: "desc" }, take: 20,
      select: { id: true, phone: true, fullName: true, status: true, handledAt: true },
    }),
  ]);

  const cards: ResetCardProps[] = pending.map((r) => ({
    id: r.id, completed: r.status === "COMPLETED", phone: r.phone, fullName: r.fullName, info: r.info, createdAt: stamp(r.createdAt),
    account: r.user ? { name: r.user.name, role: ROLE_LABEL[r.user.role], createdAt: fmtDate(r.user.createdAt) } : null,
    blockedReason: !r.user ? "Tidak ada akun dengan nomor ini. Tolak permintaan ini." : r.user.role === "DEVELOPER" ? "Akun Developer tidak direset lewat panel ini." : r.user.status !== "ACTIVE" ? "Akun dinonaktifkan." : null,
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold">Permintaan Reset Password</h1>
        <p className="text-sm text-muted">
          Verifikasi dulu identitas pemohon (telepon/WhatsApp ke nomor terdaftar, atau bertemu langsung). Hanya Developer yang bisa memproses.
          Password lama tidak pernah terlihat; password sementara hanya tampil sekali.
        </p>
      </header>
      <Flash ok={ok} error={error} />

      <section>
        <h2 className="mb-3 text-lg font-extrabold">Menunggu ({cards.filter((c) => !c.completed).length})</h2>
        {cards.every((c) => c.completed) && <div className="card p-8 text-center text-sm text-muted">Tidak ada permintaan yang menunggu.</div>}
        <ul className="space-y-3">{cards.map((c) => <ResetCard key={c.id} {...c} />)}</ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">Riwayat terakhir</h2>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-brand-50 text-xs uppercase text-muted"><tr><th className="px-4 py-3">Pemohon</th><th className="px-4 py-3">Nomor HP</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Diproses</th></tr></thead>
            <tbody className="divide-y divide-brand-100">
              {history.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">Belum ada riwayat.</td></tr>}
              {history.map((h) => (
                <tr key={h.id}><td className="px-4 py-3">{h.fullName}</td><td className="px-4 py-3">{h.phone}</td><td className="px-4 py-3">{STATUS[h.status]}</td><td className="px-4 py-3">{h.handledAt ? stamp(h.handledAt) : "—"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
