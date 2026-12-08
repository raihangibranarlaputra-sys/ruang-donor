import type { Metadata } from "next";
import Link from "next/link";
import { Icon, Stat } from "@/components/ui";
import { nf } from "@/lib/format";
import { screeningAggregate, serverStatus, systemCounts } from "@/lib/stats";

export const metadata: Metadata = { title: "Developer Control Panel" };
export const dynamic = "force-dynamic";

export default async function DeveloperHome() {
  // Semua data di halaman ini berupa ANGKA agregat. Tidak ada nama, nomor HP, ID pengguna, atau jawaban screening.
  const [c, s, srv] = await Promise.all([systemCounts(), screeningAggregate(), serverStatus()]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="text-2xl font-extrabold">Developer Control Panel</h1>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Akun">
        <Stat icon={<Icon name="users" />} value={nf(c.users)} label="Akun Pengguna" />
        <Stat icon={<Icon name="user" />} value={nf(c.admins)} label="Akun Admin" />
        <Stat icon={<Icon name="scan" />} value={nf(c.staff)} label="Akun Staff" />
        <Stat icon={<Icon name="heart" />} value={nf(c.medics)} label="Akun Petugas Medis" />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Aktivitas">
        <Stat icon={<Icon name="list" />} value={nf(c.requests)} label="Permintaan Darah" />
        <Stat icon={<Icon name="calendar" />} value={nf(c.events)} label="Kegiatan Donor" />
        <Stat icon={<Icon name="qr" />} value={nf(c.tickets)} label="Tiket" />
        <Stat icon={<Icon name="check" />} value={nf(c.checkedIn)} label="Check-in" />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-1 font-extrabold">Statistik Screening</h2>
          <p className="mb-3 text-xs text-muted">Hanya jumlah. Jawaban dan identitas peserta tidak dapat dilihat dari panel ini.</p>
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-50 text-xs uppercase text-muted"><tr><th className="px-3 py-2">Informasi</th><th className="px-3 py-2 text-right">Jumlah</th></tr></thead>
            <tbody className="divide-y divide-brand-100">
              <tr><td className="px-3 py-2">Total Screening</td><td className="px-3 py-2 text-right font-bold">{nf(s.total)}</td></tr>
              <tr><td className="px-3 py-2">Menunggu Pemeriksaan</td><td className="px-3 py-2 text-right font-bold">{nf(s.waiting)}</td></tr>
              <tr><td className="px-3 py-2">Perlu Pemeriksaan Medis</td><td className="px-3 py-2 text-right font-bold">{nf(s.needsMedical)}</td></tr>
              <tr><td className="px-3 py-2">Sudah Ditinjau</td><td className="px-3 py-2 text-right font-bold">{nf(s.reviewed)}</td></tr>
              <tr><td className="px-3 py-2">Pengguna yang sudah mengisi screening</td><td className="px-3 py-2 text-right font-bold">{nf(s.usersFilled)}</td></tr>
            </tbody>
          </table>
        </section>

        <section className="card p-5">
          <h2 className="mb-3 font-extrabold">Status Server & Database</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">Database</dt>
            <dd className={`font-bold ${srv.dbOk ? "text-emerald-700" : "text-rose-700"}`}>{srv.dbOk ? `Terhubung (${srv.dbMs} ms${srv.dbVersion ? `, PostgreSQL ${srv.dbVersion}` : ""})` : "TIDAK terhubung"}</dd>
            <dt className="text-muted">Server aktif</dt><dd className="font-semibold">{srv.uptimeMin} menit</dd>
            <dt className="text-muted">Mode</dt><dd className="font-semibold">{srv.env} • Node {srv.node}</dd>
            <dt className="text-muted">Alamat dengar</dt><dd className="font-semibold">{srv.host}:{srv.port}</dd>
            <dt className="text-muted">IP laptop (LAN)</dt>
            <dd className="font-semibold">{srv.lan.length ? srv.lan.map((ip) => `http://${ip}:${srv.port}`).join(", ") : "tidak terdeteksi"}</dd>
            <dt className="text-muted">Akses internet</dt>
            <dd className="font-semibold">{srv.publicUrl ? srv.publicUrl : "Tidak dikonfigurasi (hanya jaringan yang sama)"}</dd>
            <dt className="text-muted">Statistik screening</dt>
            <dd className="font-semibold">{srv.restrictedStatsRole ? "lewat role DB terbatas" : "lewat view agregat (role DB terbatas belum dipakai)"}</dd>
          </dl>
          <p className="mt-3 text-xs text-muted">Jika laptop ini mati atau server dihentikan, BloodConnect tidak dapat diakses sampai dijalankan lagi.</p>
        </section>
      </div>

      <section className="card p-5">
        <h2 className="mb-2 font-extrabold">Permintaan Reset Password</h2>
        <p className="text-sm">
          <span className="font-bold">{nf(c.resetPending)}</span> menunggu • total {nf(c.resetTotal)} permintaan.{" "}
          <Link href="/developer/reset-password" className="font-semibold text-brand-600 hover:underline">Kelola permintaan →</Link>
        </p>
      </section>
    </div>
  );
}
