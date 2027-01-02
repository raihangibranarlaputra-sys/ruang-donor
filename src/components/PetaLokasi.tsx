"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { PETA_LABEL, PETA_WARNA, type MapPoint } from "@/lib/peta";

// Leaflet butuh `window`, jadi peta hanya dimuat di browser.
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-muted">Memuat peta…</div>,
});

type Filter = "ALL" | "UDD" | "EVENT";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "UDD", label: "UDD dan Rumah Sakit" },
  { key: "EVENT", label: "Kegiatan Donor" },
];

export default function PetaLokasi({ points }: { points: MapPoint[] }) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shown = useMemo(() => points.filter((p) => filter === "ALL" || p.kind === filter), [points, filter]);
  const selected = shown.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <aside className="card flex max-h-[70vh] flex-col overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-brand-100 p-3" role="group" aria-label="Filter jenis lokasi">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === f.key ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700 hover:bg-brand-50"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <ul className="flex-1 divide-y divide-brand-50 overflow-y-auto">
          {shown.length === 0 && <li className="p-6 text-center text-sm text-muted">Tidak ada lokasi untuk filter ini.</li>}
          {shown.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setSelectedId(p.id)}
                aria-pressed={p.id === selectedId}
                className={`w-full px-4 py-3 text-left hover:bg-brand-50 ${p.id === selectedId ? "bg-brand-50" : ""}`}
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-muted">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: PETA_WARNA[p.kind] }} />
                  {PETA_LABEL[p.kind]}
                </span>
                <span className="mt-0.5 block font-bold">{p.name}</span>
                {p.address && <span className="block text-sm text-muted">{p.address}</span>}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* isolate: supaya lapisan peta tidak menutupi navbar yang menempel di atas */}
      <div className="relative isolate h-[70vh] overflow-hidden rounded-2xl border border-brand-100">
        <MapView key={filter} points={shown} selected={selected} />
      </div>
    </div>
  );
}
