import { test } from "node:test";
import assert from "node:assert/strict";
import { BULAN, csvCell, daftarTahun, perBulan, perTahun, persen, sekarangWib, type Row } from "@/lib/statistik-hitung";

const rows: Row[] = [
  { y: 2025, m: 1, n: 2 },
  { y: 2025, m: 3, n: 5 },
  { y: 2026, m: 12, n: 4 },
];

test("BULAN: 12 singkatan bulan", () => {
  assert.equal(BULAN.length, 12);
  assert.equal(BULAN[0], "Jan");
  assert.equal(BULAN[11], "Des");
});

test("perBulan: bulan tanpa data bernilai 0", () => {
  const r = perBulan(rows, 2025);
  assert.equal(r.length, 12);
  assert.deepEqual(r[0], { label: "Jan", value: 2 });
  assert.deepEqual(r[1], { label: "Feb", value: 0 });
  assert.deepEqual(r[2], { label: "Mar", value: 5 });
});

test("perBulan: hanya tahun yang diminta, dan upTo menyembunyikan bulan yang belum terjadi", () => {
  assert.equal(perBulan(rows, 2026).reduce((s, x) => s + x.value, 0), 4);
  assert.equal(perBulan(rows, 2025, 2).length, 2);
  assert.equal(perBulan(rows, 2025, 2).at(-1)?.label, "Feb");
  assert.equal(perBulan([], 2025).every((x) => x.value === 0), true);
});

test("perTahun: menjumlahkan seluruh bulan pada tahun itu", () => {
  assert.equal(perTahun(rows, 2025), 7);
  assert.equal(perTahun(rows, 2026), 4);
  assert.equal(perTahun(rows, 2024), 0);
});

test("daftarTahun: dari tahun sekarang mundur ke tahun data paling awal", () => {
  assert.deepEqual(daftarTahun(2026, 2024, 2025), [2026, 2025, 2024]);
  assert.deepEqual(daftarTahun(2026), [2026]);
  assert.deepEqual(daftarTahun(2026, 2027), [2026]); // data dari masa depan tidak memperpanjang daftar
});

test("persen: selisih terhadap tahun lalu", () => {
  assert.equal(persen(15, 10), "+50%");
  assert.equal(persen(5, 10), "−50%");
  assert.equal(persen(10, 10), "+0%");
  assert.equal(persen(1, 3), "−67%");
});

test("persen: kosong bila tahun lalu 0 (tidak ada pembanding)", () => {
  assert.equal(persen(3, 0), "");
  assert.equal(persen(0, 0), "");
});

test("sekarangWib: pergantian bulan dan tahun mengikuti WIB, bukan UTC", () => {
  assert.deepEqual(sekarangWib(new Date("2026-12-31T16:59:59Z")), [2026, 12]);
  assert.deepEqual(sekarangWib(new Date("2026-12-31T17:00:00Z")), [2027, 1]); // 00:00 WIB 1 Jan
  assert.deepEqual(sekarangWib(new Date("2026-06-15T05:00:00Z")), [2026, 6]);
});

test("csvCell: dibungkus tanda kutip dan tanda kutip di dalamnya digandakan", () => {
  assert.equal(csvCell("Jan 2026"), '"Jan 2026"');
  assert.equal(csvCell(12), '"12"');
  assert.equal(csvCell('a"b'), '"a""b"');
});

test("csvCell: awalan rumus Excel dinetralkan", () => {
  assert.equal(csvCell("=1+1"), `"'=1+1"`);
  assert.equal(csvCell("+62812"), `"'+62812"`);
  assert.equal(csvCell("-5"), `"'-5"`);
  assert.equal(csvCell("@SUM(A1)"), `"'@SUM(A1)"`);
});
