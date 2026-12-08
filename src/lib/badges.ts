// Badge dihitung dari jumlah donor yang SELESAI dan terverifikasi petugas medis (tabel donations, status COMPLETED).
export const BADGES = [
  { min: 1, name: "Donor Pertama", desc: "Menyelesaikan donor darah pertama" },
  { min: 3, name: "Donor Rutin", desc: "3 kali donor selesai" },
  { min: 5, name: "Donor Setia", desc: "5 kali donor selesai" },
  { min: 10, name: "Pahlawan Donor", desc: "10 kali donor selesai" },
  { min: 25, name: "Legenda Donor", desc: "25 kali donor selesai" },
] as const;

export function badgeProgress(count: number) {
  const earned = BADGES.filter((b) => count >= b.min);
  const next = BADGES.find((b) => count < b.min) ?? null;
  return { earned, next, toNext: next ? next.min - count : 0 };
}
