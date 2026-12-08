import { NextResponse } from "next/server";
import { searchDonors } from "@/lib/donors";
import { isBloodType, isDistrict } from "@/lib/blood";

/**
 * GET /api/donors?bloodType=O_POS&city=Bandar%20Lampung&maxKm=10&q=andi
 * Mengembalikan pendonor dari PostgreSQL. Email/telepon TIDAK pernah dikembalikan di endpoint publik ini.
 */
/** Angka koordinat dari query; teks kosong/bukan angka dianggap tidak ada (bukan NaN). */
const num = (v: string | null) => (v !== null && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined);

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const bt = p.get("bloodType");
  if (bt && !isBloodType(bt)) return NextResponse.json({ error: "bloodType tidak valid" }, { status: 400 });

  const donors = await searchDonors({
    bloodType: bt && isBloodType(bt) ? bt : undefined,
    city: p.get("city") ?? "Bandar Lampung",
    q: p.get("q") ?? undefined,
    district: isDistrict(p.get("district")) ? p.get("district")! : undefined,
    maxKm: Number(p.get("maxKm")) || undefined,
    lat: num(p.get("lat")),
    lng: num(p.get("lng")),
  });
  return NextResponse.json({ total: donors.length, donors });
}
