import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { setUserStatus, verifyDonor } from "@/app/actions";
import { Avatar, BloodBadge, Flash, Icon } from "@/components/ui";
import { fmtDate, nf } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { ROLE_LABEL } from "@/lib/roles";

export const metadata: Metadata = { title: "Kelola Pengguna & Donor" };
export const dynamic = "force-dynamic";

const PER_PAGE = 25;
const ROLES = ["USER", "STAFF", "MEDIC", "ADMIN"] as const; // akun Developer tidak dikelola dari panel Admin
type Sp = { ok?: string; error?: string; q?: string | string[]; peran?: string; status?: string; hal?: string };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
// % _ \ dianggap huruf biasa, bukan karakter pengganti LIKE
const esc = (w: string) => w.replace(/[\\%_]/g, "\\$&");

export default async function AdminPengguna({ searchParams }: { searchParams: Promise<Sp> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const { ok, error } = sp;
  const q = first(sp.q)?.trim().replace(/\s+/g, " ").slice(0, 80) ?? "";
  const peran = ROLES.find((r) => r === sp.peran);
  const status = sp.status === "ACTIVE" || sp.status === "SUSPENDED" ? sp.status : undefined;

  // Tiap kata harus cocok (urutan bebas) di nama, email, atau nomor HP. Nomor juga dicocokkan dalam bentuk 08xx (mis. +62 812...).
  // Kalau seluruh isian berupa nomor (mis. "+62 811-0000-0101"), perlakukan sebagai satu kata agar spasi dan tanda hubung tidak memecahnya.
  const isPhoneQuery = /^\+?[0-9][0-9\s-]{3,}$/.test(q);
  const words = q ? (isPhoneQuery ? [q] : q.split(" ").slice(0, 5)) : [];
  const where: Prisma.UserWhereInput = {
    role: peran ? peran : { not: "DEVELOPER" },
    ...(status ? { status } : {}),
    ...(words.length
      ? {
          AND: words.map((w) => {
            const ph = normalizePhone(w);
            return {
              OR: [
                { name: { contains: esc(w), mode: "insensitive" as const } },
                { email: { contains: esc(w), mode: "insensitive" as const } },
                { phone: { contains: esc(w) } },
                ...(/^\+?[0-9]{4,}$/.test(w.replace(/[\s-]/g, "")) ? [{ phone: { contains: esc(ph) } }] : []),
              ],
            };
          }),
        }
      : {}),
  };
  const total = await prisma.user.count({ where });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(sp.hal)) || 1));
  const users = await prisma.user.findMany({
    where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (page - 1) * PER_PAGE, take: PER_PAGE,
    select: { id: true, name: true, avatarUrl: true, email: true, phone: true, role: true, status: true, createdAt: true, donorProfile: { select: { id: true, bloodType: true, isVerified: true, district: true } } },
  });
  const href = (over: Partial<Record<"q" | "peran" | "status" | "hal", string | undefined>>) => {
    const m = { q: q || undefined, peran, status, hal: undefined as string | undefined, ...over };
    const qs = new URLSearchParams(Object.entries(m).filter(([, v]) => v) as [string, string][]).toString();
    return qs ? `/admin/pengguna?${qs}` : "/admin/pengguna";
  };
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-semibold ${on ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-4 text-2xl font-extrabold">Kelola Pengguna & Donor</h1>
      <Flash ok={ok} error={error} />

      <form action="/admin/pengguna" method="get" role="search" className="mb-3 flex flex-col gap-2 sm:flex-row">
        {peran && <input type="hidden" name="peran" value={peran} />}
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">Cari pengguna</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Cari nama, email, atau nomor HP..." className="input flex-1" />
        <button className="btn btn-primary"><Icon name="search" className="h-4 w-4" /> Cari</button>
        {(q || peran || status) && <Link href="/admin/pengguna" className="btn btn-outline">Reset</Link>}
      </form>
      <div className="mb-3 flex flex-wrap items-center gap-2" aria-label="Filter">
        <Link href={href({ peran: undefined })} className={chip(!peran)}>Semua peran</Link>
        {ROLES.map((r) => <Link key={r} href={href({ peran: r })} className={chip(peran === r)}>{ROLE_LABEL[r]}</Link>)}
        <span className="mx-1 text-muted" aria-hidden>|</span>
        <Link href={href({ status: undefined })} className={chip(!status)}>Semua status</Link>
        <Link href={href({ status: "ACTIVE" })} className={chip(status === "ACTIVE")}>Aktif</Link>
        <Link href={href({ status: "SUSPENDED" })} className={chip(status === "SUSPENDED")}>Dinonaktifkan</Link>
      </div>
      <p className="mb-3 text-xs text-muted">
        {total === 0 ? "Tidak ada pengguna yang cocok." : `Menampilkan ${nf((page - 1) * PER_PAGE + 1)}–${nf((page - 1) * PER_PAGE + users.length)} dari ${nf(total)} pengguna`}
      </p>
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
      {pages > 1 && (
        <nav aria-label="Halaman" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href({ hal: String(page - 1) })} className="btn btn-outline !px-3 !py-1.5">← Sebelumnya</Link> : <span />}
          <span className="text-xs text-muted">Halaman {page} dari {pages}</span>
          {page < pages ? <Link href={href({ hal: String(page + 1) })} className="btn btn-outline !px-3 !py-1.5">Berikutnya →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
