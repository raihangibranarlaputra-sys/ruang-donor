import type { BloodType, RequestStatus, UrgencyLevel } from "@prisma/client";

export const BLOOD_LABEL: Record<BloodType, string> = {
  A_POS: "A+", A_NEG: "A-", B_POS: "B+", B_NEG: "B-",
  AB_POS: "AB+", AB_NEG: "AB-", O_POS: "O+", O_NEG: "O-",
};
// urutan sama seperti filter di desain
export const BLOOD_ORDER: BloodType[] = ["A_POS", "A_NEG", "B_POS", "B_NEG", "O_POS", "O_NEG", "AB_POS", "AB_NEG"];

// Object.hasOwn (bukan operator `in`): nama bawaan objek seperti "toString" / "constructor" tidak boleh lolos.
export const isBloodType = (v: unknown): v is BloodType => typeof v === "string" && Object.hasOwn(BLOOD_LABEL, v);

// "READY" dan "COLLECTED" ditulis eksplisit supaya berkas ini tetap lolos typecheck sebelum dan sesudah enum Prisma bertambah.
export const STATUS_LABEL: Record<RequestStatus | "READY" | "COLLECTED", string> = {
  PENDING: "Pending", APPROVED: "Disetujui", FULFILLED: "Kantong terpenuhi", READY: "Darah siap diambil", COLLECTED: "Darah sudah diambil", REJECTED: "Ditolak", CANCELLED: "Dibatalkan",
};
export const STATUS_STYLE: Record<RequestStatus | "READY" | "COLLECTED", string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-sky-100 text-sky-800",
  FULFILLED: "bg-emerald-100 text-emerald-800",
  READY: "bg-teal-100 text-teal-800",
  COLLECTED: "bg-indigo-100 text-indigo-800",
  REJECTED: "bg-rose-100 text-rose-800",
  CANCELLED: "bg-zinc-100 text-zinc-600",
};
export const URGENCY_LABEL: Record<UrgencyLevel, string> = { NORMAL: "Normal", URGENT: "Mendesak", CRITICAL: "Darurat" };

export const CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  "Bandar Lampung": { lat: -5.42, lng: 105.26 },
};
export const CITIES = Object.keys(CITY_CENTERS);
export const isCity = (v: unknown): v is string => typeof v === "string" && Object.hasOwn(CITY_CENTERS, v);

/** Donor boleh donor lagi setelah 90 hari (kebijakan umum PMI: minimal 2-3 bulan). */
export const DONOR_INTERVAL_DAYS = 90;

/** Kecamatan di Bandar Lampung + titik tengah PERKIRAAN (bukan alamat rumah, sehingga privasi pendonor terjaga). */
export const DISTRICTS: Record<string, { lat: number; lng: number }> = {
  "Bumi Waras": { lat: -5.4550, lng: 105.2800 },
  "Enggal": { lat: -5.4300, lng: 105.2650 },
  "Kedamaian": { lat: -5.3950, lng: 105.2850 },
  "Kedaton": { lat: -5.3890, lng: 105.2490 },
  "Kemiling": { lat: -5.3900, lng: 105.2100 },
  "Labuhan Ratu": { lat: -5.3750, lng: 105.2650 },
  "Langkapura": { lat: -5.3800, lng: 105.2250 },
  "Panjang": { lat: -5.4750, lng: 105.3150 },
  "Rajabasa": { lat: -5.3647, lng: 105.2427 },
  "Sukabumi": { lat: -5.4050, lng: 105.3100 },
  "Sukarame": { lat: -5.3560, lng: 105.3010 },
  "Tanjung Karang Barat": { lat: -5.4150, lng: 105.2300 },
  "Tanjung Karang Pusat": { lat: -5.4250, lng: 105.2600 },
  "Tanjung Karang Timur": { lat: -5.4100, lng: 105.2750 },
  "Tanjung Senang": { lat: -5.3550, lng: 105.2800 },
  "Teluk Betung Barat": { lat: -5.4550, lng: 105.2300 },
  "Teluk Betung Selatan": { lat: -5.4500, lng: 105.2650 },
  "Teluk Betung Timur": { lat: -5.4450, lng: 105.2900 },
  "Teluk Betung Utara": { lat: -5.4380, lng: 105.2530 },
  "Way Halim": { lat: -5.3980, lng: 105.2970 },
};

export const isDistrict = (v: unknown): v is string => typeof v === "string" && Object.hasOwn(DISTRICTS, v);
