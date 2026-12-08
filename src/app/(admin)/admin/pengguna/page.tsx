import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { setUserStatus, verifyDonor } from "@/app/actions";
import { Avatar, BloodBadge, Flash } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/roles";

export const metadata: Metadata = { title: "Kelola Pengguna & Donor" };
export const dynamic = "force-dynamic";

export default async function AdminPengguna({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const admin = await requireAdmin();
  const { ok, error } = await searchParams;
  const users = await prisma.user.findMany({
    where: { role: { not: "DEVELOPER" } }, // akun Developer tidak dikelola dari panel Admin
    orderBy: { createdAt: "desc" }, take: 200,
    select: { id: true, name: true, avatarUrl: true, email: true, phone: true, role: true, status: true, createdAt: true, donorProfile: { select: { id: true, bloodType: true, isVerified: true, district: true } } },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-4 text-2xl font-extrabold">Kelola Pengguna & Donor</h1>
      <Flash ok={ok} error={error} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Pengguna</th><th className="px-4 py-3">Peran</th><th className="px-4 py-3">Pendonor</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar name={u.name} url={u.avatarUrl} size={36} /><div><div className="font-bold">{u.name}</div><div className="text-xs text-muted">{[u.phone, u.email].filter(Boolean).join(" • ") || "—"} • daftar {fmtDate(u.createdAt)}</div></div></div></td>
                <td className="px-4 py-3">{ROLE_LABEL[u.role]}</td>
                <td className="px-4 py-3">
                  {u.donorProfile ? (
                    <div className="flex items-center gap-2">
                      <BloodBadge type={u.donorProfile.bloodType} />
                      <span className="text-xs text-muted">{u.donorProfile.district}</span>
                      <form action={verifyDonor}>
                        <input type="hidden" name="id" value={u.donorProfile.id} />
                        <input type="hidden" name="verified" value={u.donorProfile.isVerified ? "0" : "1"} />
                        <button className="text-xs font-semibold text-brand-600 hover:underline">{u.donorProfile.isVerified ? "✓ Terverifikasi (cabut)" : "Verifikasi"}</button>
                      </form>
                    </div>
                  ) : <span className="text-muted">—</span>}
                </td>
                <td className="px-4 py-3">{u.status === "ACTIVE" ? "Aktif" : <span className="font-semibold text-rose-700">Dinonaktifkan</span>}</td>
                <td className="px-4 py-3">
                  {u.id !== admin.id && ["USER", "STAFF", "MEDIC"].includes(u.role) && (
                    <form action={setUserStatus}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="status" value={u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
                      <button className="btn btn-outline !px-3 !py-1.5">{u.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
