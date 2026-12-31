/** Satu titik di peta: UDD atau rumah sakit (tabel hospitals) dan kegiatan donor (tabel donation_events). */
export type MapPoint = {
  id: string;
  kind: "UDD" | "EVENT";
  name: string;
  address: string | null;
  info: string | null;
  href: string | null;
  lat: number;
  lng: number;
};

export const PETA_WARNA = { UDD: "#8f0f25", EVENT: "#0369a1" } as const;
export const PETA_LABEL = { UDD: "UDD / Rumah Sakit", EVENT: "Kegiatan Donor" } as const;

/** Koordinat dianggap valid bila berupa angka dalam rentang lintang dan bujur bumi. */
export const koordinatValid = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
