import ExcelJS from "exceljs";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_LABEL, BLOOD_ORDER } from "@/lib/blood";
import { BULAN, ambilLaporan, tahunSekarang, tahunTersedia } from "@/lib/laporan";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Sel yang diawali = + - @ bisa dibaca Excel sebagai rumus; beri awalan ' agar aman.
function cell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// Ekspor laporan donor selesai per bulan x golongan darah (CSV atau XLSX), khusus Admin.
// Hanya data agregat: tidak ada nama maupun kontak pendonor.
export async function GET(req: Request) {
  await requireAdmin();
  const url = new URL(req.url);
  const years = await tahunTersedia();
  const picked = Number(url.searchParams.get("tahun"));
  const year = years.includes(picked) ? picked : tahunSekarang();
  const format = url.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
  const lap = await ambilLaporan(year);

  const header = ["Bulan", ...BLOOD_ORDER.map((b) => BLOOD_LABEL[b]), "Total"];
  const rows: (string | number)[][] = BULAN.map((b, i) => [b, ...BLOOD_ORDER.map((g) => lap.matriks[i]![g]), lap.perBulan[i]!]);
  rows.push(["Total", ...BLOOD_ORDER.map((g) => lap.perGolongan[g]), lap.total]);

  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "Ruang Donor";
    const ws = wb.addWorksheet(`Donor ${year}`);
    ws.addRow([`Laporan Donor Darah Selesai ${year} (per bulan dan golongan darah)`]).font = { bold: true, size: 13 };
    ws.addRow([]);
    const h = ws.addRow(header);
    h.font = { bold: true };
    h.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDE2E2" } }; });
    for (const r of rows) ws.addRow(r);
    ws.getRow(ws.rowCount).font = { bold: true };
    ws.columns.forEach((c) => { c.width = 11; });
    ws.addRow([]);
    ws.addRow([`Total kantong darah: ${lap.kantong}`]);
    const buf = await wb.xlsx.writeBuffer();
    return new Response(buf as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="laporan-donor-${year}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-donor-${year}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
