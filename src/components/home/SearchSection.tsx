import { BloodChips } from "@/components/DonorSearchFields";
import { Icon } from "@/components/ui";
import { MiniDrop } from "@/components/illustrations";
import { CITIES, DISTRICTS } from "@/lib/blood";

export default function SearchSection() {
  return (
    <section id="cari" className="container-page mt-16">
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <MiniDrop tone="pink" className="pointer-events-none absolute -right-3 -top-4 h-28 w-20 rotate-12 opacity-60" />
        <div className="relative flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2.5 text-xl font-extrabold text-ink sm:text-2xl">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon name="drop" className="h-5 w-5" /></span>
              Cari Pendonor Darah
            </h2>
            <p className="mt-1.5 text-sm text-muted">Temukan pendonor berdasarkan golongan darah dan lokasi terdekat.</p>
          </div>
        </div>
        <form action="/cari-donor" className="relative mt-6 space-y-5">
          <div>
            <div className="label">Golongan Darah</div>
            <BloodChips />
          </div>
          <div className="grid gap-4 md:grid-cols-[220px_1fr_auto]">
            <input type="hidden" name="city" value={CITIES[0]} />
            <div>
              <label htmlFor="district" className="label">Kecamatan</label>
              <select id="district" name="district" defaultValue="" className="input">
                <option value="">Semua kecamatan</option>
                {Object.keys(DISTRICTS).map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="q" className="label">Nama pendonor</label>
              <input id="q" name="q" className="input" placeholder="Cari nama pendonor..." />
            </div>
            <div className="flex items-end">
              <button className="btn btn-primary w-full md:w-auto md:px-8"><Icon name="search" className="h-4 w-4" /> Cari</button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
