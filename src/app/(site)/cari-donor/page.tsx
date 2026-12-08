import type { Metadata } from "next";
import Link from "next/link";
import { searchDonors } from "@/lib/donors";
import { getCurrentUser } from "@/lib/auth";
import { BloodChips, RangeKm } from "@/components/DonorSearchFields";
import { Avatar, BloodBadge, BloodDrop, Icon } from "@/components/ui";
import { CITIES, DISTRICTS, isBloodType, isDistrict } from "@/lib/blood";

export const metadata: Metadata = { title: "Cari Donor" };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CariDonorPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const bt = one(sp.bloodType);
  const city = CITIES.includes(one(sp.city)) ? one(sp.city) : CITIES[0]!;
  const district = isDistrict(one(sp.district)) ? one(sp.district) : "";
  const q = one(sp.q);
  const maxKm = Math.min(Math.max(Number(one(sp.maxKm)) || 25, 1), 50);
  const sort = one(sp.sort) === "nama" ? "nama" : "terdekat";

  const viewer = await getCurrentUser();
  const donors = await searchDonors({ bloodType: isBloodType(bt) ? bt : undefined, city, district: district || undefined, q, maxKm, sort });

  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 py-8 lg:grid-cols-[280px_1fr]">
      <form method="get" className="card h-fit space-y-5 p-5" aria-label="Filter pencarian">
        <h2 className="text-lg font-extrabold">Filter Pencarian</h2>
        <div>
          <div className="label flex items-center gap-1.5"><Icon name="drop" className="h-4 w-4 text-brand-600" /> Golongan Darah</div>
          <BloodChips defaultValue={isBloodType(bt) ? bt : ""} />
        </div>
        <div>
          <input type="hidden" name="city" value={city} />
          <label htmlFor="district" className="label flex items-center gap-1.5"><Icon name="pin" className="h-4 w-4 text-brand-600" /> Kecamatan</label>
          <select id="district" name="district" defaultValue={district} className="input">
            <option value="">Semua kecamatan</option>
            {Object.keys(DISTRICTS).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="q" className="label">Nama pendonor</label>
          <input id="q" name="q" defaultValue={q} className="input" placeholder="mis. Andi" />
        </div>
        <RangeKm defaultValue={maxKm} />
        <input type="hidden" name="sort" value={sort} />
        <button className="btn btn-primary w-full">Terapkan Filter</button>
      </form>

      <section>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-100 to-brand-50 p-6">
          <div className="flex items-center gap-4">
            <BloodDrop className="h-14 w-14" />
            <div>
              <h1 className="text-2xl font-extrabold text-brand-800">Cari Pendonor</h1>
              <p className="text-sm text-muted">Temukan pendonor terdekat dengan mudah.</p>
            </div>
          </div>
        </div>

        <div className="mb-3 mt-6 flex items-center justify-between gap-3">
          <h2 className="font-extrabold" aria-live="polite">Hasil Pencarian ({donors.length} pendonor)</h2>
          <div className="flex gap-1 text-sm" role="group" aria-label="Urutkan">
            {(["terdekat", "nama"] as const).map((s) => (
              <Link
                key={s}
                href={{ pathname: "/cari-donor", query: { ...(isBloodType(bt) && { bloodType: bt }), city, ...(district && { district }), q, maxKm, sort: s } }}
                className={`rounded-full px-3 py-1 font-semibold ${sort === s ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-100"}`}
              >
                {s === "terdekat" ? "Terdekat" : "Nama"}
              </Link>
            ))}
          </div>
        </div>

        {donors.length === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">
            Tidak ada pendonor yang cocok. Coba perbesar jarak atau pilih golongan darah “Semua”.
          </div>
        ) : (
          <ul className="space-y-3">
            {donors.map((d) => (
              <li key={d.id} className="card flex flex-wrap items-center gap-4 p-4">
                <Avatar name={d.name} url={viewer ? d.avatarUrl : null} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold">{d.name}</span>
                    {d.isVerified && <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">Terverifikasi</span>}
                    <BloodBadge type={d.bloodType} />
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                    <Icon name="pin" className="h-4 w-4" />
                    {d.district ?? city}{d.distanceKm !== null && ` • ${d.distanceKm} km`}
                  </p>
                </div>
                <span className={`flex items-center gap-1.5 text-sm font-medium ${d.isAvailable ? "text-emerald-700" : "text-muted"}`}>
                  <span className={`h-2 w-2 rounded-full ${d.isAvailable ? "bg-emerald-500" : "bg-zinc-300"}`} />
                  {d.isAvailable ? "Siap dihubungi" : "Belum siap"}
                </span>
                <Link href={`/donor/${d.id}`} className="btn btn-primary">Lihat Profil <Icon name="arrow" className="h-4 w-4" /></Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
