import { NextResponse } from "next/server";
import { searchDonors } from "@/lib/donors";
import { DISTRICTS, isBloodType } from "@/lib/blood";

/**
 * GET /api/donors?bloodType=O_POS&city=Bandar%20Lampung&maxKm=10&q=andi
 * Mengembalikan pendonor dari PostgreSQL. Email/telepon TIDAK pernah dikembalikan di endpoint publik ini.
 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const bt = p.get("bloodType");
  if (bt && !isBloodType(bt)) return NextResponse.json({ error: "bloodType tidak valid" }, { status: 400 });

  const donors = await searchDonors({
    bloodType: bt && isBloodType(bt) ? bt : undefined,
    city: p.get("city") ?? "Bandar Lampung",
    q: p.get("q") ?? undefined,
    district: p.get("district") && p.get("district")! in DISTRICTS ? p.get("district")! : undefined,
    maxKm: Number(p.get("maxKm")) || undefined,
    lat: p.has("lat") ? Number(p.get("lat")) : undefined,
    lng: p.has("lng") ? Number(p.get("lng")) : undefined,
  });
  return NextResponse.json({ total: donors.length, donors });
}
