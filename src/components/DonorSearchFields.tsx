"use client";

import { useState } from "react";
import { BLOOD_LABEL, BLOOD_ORDER } from "@/lib/blood";

/** Chip golongan darah (radio). Nilai "" = Semua. Dipakai di beranda dan halaman Cari Donor. */
export function BloodChips({ defaultValue = "", name = "bloodType" }: { defaultValue?: string; name?: string }) {
  const items = [{ value: "", label: "Semua" }, ...BLOOD_ORDER.map((t) => ({ value: t, label: BLOOD_LABEL[t] }))];
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">Golongan darah</legend>
      {items.map((i) => (
        <span key={i.value || "all"}>
          <input type="radio" name={name} value={i.value} id={`${name}-${i.value || "all"}`} defaultChecked={i.value === defaultValue} className="sr-only" />
          <label htmlFor={`${name}-${i.value || "all"}`} className="chip">{i.label}</label>
        </span>
      ))}
    </fieldset>
  );
}

export function RangeKm({ defaultValue = 25, name = "maxKm" }: { defaultValue?: number; name?: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <label htmlFor={name} className="font-semibold">Jarak Maksimal</label>
        <output htmlFor={name} className="font-semibold text-brand-700">{v} km</output>
      </div>
      <input id={name} name={name} type="range" min={1} max={50} value={v} onChange={(e) => setV(Number(e.target.value))} className="w-full accent-brand-600" />
    </div>
  );
}
