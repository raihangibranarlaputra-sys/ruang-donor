/** Batas stok: di bawah angka ini dianggap menipis. */
export const STOCK_LOW = 5;
/** Batas atas jumlah kantong yang boleh diisi Admin (mencegah salah ketik). */
export const STOCK_MAX = 9999;

export type StockLevel = "EMPTY" | "LOW" | "OK";

export const stockLevel = (units: number): StockLevel => (units <= 0 ? "EMPTY" : units < STOCK_LOW ? "LOW" : "OK");

export const STOCK_LABEL: Record<StockLevel, string> = { EMPTY: "Kosong", LOW: "Menipis", OK: "Tersedia" };
export const STOCK_STYLE: Record<StockLevel, string> = {
  EMPTY: "bg-rose-100 text-rose-800",
  LOW: "bg-amber-100 text-amber-900",
  OK: "bg-emerald-100 text-emerald-800",
};
