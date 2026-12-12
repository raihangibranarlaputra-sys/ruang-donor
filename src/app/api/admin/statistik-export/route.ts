import ExcelJS from "exceljs";
import { requireAdmin } from "@/lib/auth";
import { ambilStatistik } from "@/lib/statistik";
import { BULAN, csvCell, perBulan, perTahun } from "@/lib/statistik-hitung";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Ekspor pertumbuhan pendonor (pendonor baru dan donor selesai) per bulan dan per tahun, khusus Admin.
// Hanya data agregat: tidak ada nama maupun kontak pendonor. CSV berisi tabel per bulan; XLSX memuat per bulan dan per tahun.
export async function GET(req: Request) {
  await requireAdmin();
  const url = new URL(req.url);
  const { donasi, baru, years, year, upTo } = await ambilStatistik(url.searchParams.get("tahun"));
  const format = url.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";

  const barBaru = perBulan(baru, year, upTo), barDonasi = perBulan(donasi, year, upTo);
  const header = ["Bulan", "Pendonor Baru", "Donor Selesai"];
  const rows: (string | number)[][] = BULAN.slice(0, upTo).map((b, i) => [`${b} ${year}`, barBaru[i]!.value, barDonasi[i]!.value]);
  rows.push(["Total", perTahun(baru, year), perTahun(donasi, year)]);

  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "Ruang Donor";
    const addTable = (name: string, title: string, head: string[], data: (string | number)[][]) => {
      const ws = wb.addWorksheet(name);
      ws.addRow([title]).font = { bold: true, size: 13 };
      ws.addRow([]);
      const h = ws.addRow(head);
      h.font = { bold: true };
      h.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDE2E2" } }; });
      for (const r of data) ws.addRow(r);
      ws.getRow(ws.rowCount).font = { bold: true };
      ws.columns.forEach((c, i) => { c.width = i === 0 ? 14 : 16; });
    };
    addTable(`Per Bulan ${year}`, `Pertumbuhan Pendonor per Bulan, ${year} (WIB)`, header, rows);
    const tahunan = [...years].reverse().map((y) => [y, perTahun(baru, y), perTahun(donasi, y)] as (string | number)[]);
    tahunan.push(["Total", tahunan.reduce((s, r) => s + (r[1] as number), 0), tahunan.reduce((s, r) => s + (r[2] as number), 0)]);
    addTable("Per Tahun", "Pertumbuhan Pendonor per Tahun (WIB)", ["Tahun", "Pendonor Baru", "Donor Selesai"], tahunan);
    const buf = await wb.xlsx.writeBuffer();
    return new Response(buf as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="pertumbuhan-pendonor-${year}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csv = "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pertumbuhan-pendonor-${year}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
