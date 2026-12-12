import { BADGES } from "@/lib/badges";

// Tema (warna + hiasan) sertifikat per lencana. Dipilih dari "donor ke-N" pada sertifikat tersebut.
export type SertifikatTema = {
  bg: string;        // latar luar
  card: string;      // latar kartu
  frame: string;     // bingkai tebal
  frameSoft: string; // bingkai tipis dan garis di bawah nama
  accent: string;    // judul kecil, nama, lencana, bintang
  ink: string;       // teks utama
  muted: string;     // teks pendukung
  frameWidth: number;
};

type NamaLencana = (typeof BADGES)[number]["name"];

const TEMA: Record<NamaLencana, SertifikatTema> = {
  "Donor Pertama": { bg: "#fbeff1", card: "#ffffff", frame: "#8f0f25", frameSoft: "#ecc0c9", accent: "#8f0f25", ink: "#17233c", muted: "#5f6b82", frameWidth: 8 },
  "Donor Rutin": { bg: "#eef4fb", card: "#ffffff", frame: "#1d4f91", frameSoft: "#bcd0ea", accent: "#1d4f91", ink: "#17233c", muted: "#5f6b82", frameWidth: 8 },
  "Donor Setia": { bg: "#eef7f1", card: "#ffffff", frame: "#1f7a4d", frameSoft: "#b9dcc9", accent: "#1f7a4d", ink: "#17233c", muted: "#5f6b82", frameWidth: 10 },
  "Pahlawan Donor": { bg: "#fdf6e3", card: "#fffdf6", frame: "#a8741a", frameSoft: "#ecd9a6", accent: "#a8741a", ink: "#2b2210", muted: "#7a6a45", frameWidth: 12 },
  "Legenda Donor": { bg: "#14141f", card: "#1f1f2e", frame: "#d4a017", frameSoft: "#7a6120", accent: "#f0c24b", ink: "#ffffff", muted: "#b9b9c9", frameWidth: 14 },
};

/** Pilih tema dari lencana tertinggi yang sudah diraih pada donor ke-N. */
export function temaSertifikat(donorKe: number) {
  let idx = 0;
  BADGES.forEach((b, i) => { if (donorKe >= b.min) idx = i; });
  return { tema: TEMA[BADGES[idx].name], lencana: BADGES[idx].name, bintang: idx + 1 };
}
