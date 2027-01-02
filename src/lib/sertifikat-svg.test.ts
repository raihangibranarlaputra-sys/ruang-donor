import { test } from "node:test";
import assert from "node:assert/strict";
import { sertifikatSvg, esc, cut, PALET, type SertifikatData } from "@/lib/sertifikat-svg";
import { renderNama } from "@/lib/sertifikat-nama";
import { temaSertifikat } from "@/lib/sertifikat-tema";

const dasar = (n: number, ubah: Partial<SertifikatData> = {}): SertifikatData => {
  const { lencana, bintang } = temaSertifikat(n);
  return { lencana, bintang, donorKe: n, nama: "Raihan Gibran", tempat: "UDD PMI Bandar Lampung", tanggal: "2 Januari 2027", golongan: "O+", nomor: "RD-2027-ABCD1234", units: 1, logoUri: "data:image/png;base64,AAAA", ...ubah };
};

test("temaSertifikat: batas donor ke-N mengikuti lencana", () => {
  const nama = (n: number) => temaSertifikat(n).lencana;
  assert.deepEqual([1, 2, 3, 4, 5, 9, 10, 24, 25, 99].map(nama), [
    "Donor Pertama", "Donor Pertama", "Donor Rutin", "Donor Rutin", "Donor Setia", "Donor Setia",
    "Pahlawan Donor", "Pahlawan Donor", "Legenda Donor", "Legenda Donor",
  ]);
  assert.equal(temaSertifikat(1).bintang, 1);
  assert.equal(temaSertifikat(25).bintang, 5);
});

test("sertifikatSvg: memuat judul, donor ke-N, lencana, dan nomor", () => {
  const svg = sertifikatSvg(dasar(7));
  assert.match(svg, /^<svg /);
  assert.ok(svg.includes("SERTIFIKAT PENGHARGAAN"));
  assert.ok(svg.includes("AKSI DONOR DARAH"));
  assert.ok(svg.includes("Donor ke-7 · Lencana Donor Setia"));
  assert.ok(svg.includes(">7</text>"), "nomor di medali");
  assert.ok(svg.includes("RD-2027-ABCD1234"));
});

test("PALET: satu palet per lencana dan tampilan tiap tingkat berbeda", () => {
  assert.equal(PALET.length, 5);
  assert.equal(new Set([1, 3, 5, 10, 25].map((n) => sertifikatSvg(dasar(n)))).size, 5);
  assert.ok(sertifikatSvg(dasar(25)).includes("<path d=\"M-30 0"), "mahkota hanya untuk Legenda Donor");
  assert.ok(!sertifikatSvg(dasar(10)).includes("<path d=\"M-30 0"));
});

test("sertifikatSvg: tidak memakai tanda tangan atau nama orang tertentu", () => {
  const svg = sertifikatSvg(dasar(1));
  assert.ok(!/Baskara|Karmila|Kemerdekaan/.test(svg));
});

test("sertifikatSvg: teks pengguna di-escape (tidak bisa menyisipkan markup)", () => {
  const svg = sertifikatSvg(dasar(1, { nama: `</text><script>alert(1)</script>&"'`, tempat: "<b>RS</b>" }));
  assert.ok(!svg.includes("<script"));
  assert.ok(!svg.includes("<b>"));
  assert.ok(svg.includes("&lt;script&gt;"));
});

test("sertifikatSvg: tanpa gambar nama memakai teks cadangan; nama panjang dipotong dan dikecilkan", () => {
  const panjang = "Muhammad Abdurrahman Al-Fatih Nugraha Kusuma Wijaya Saputra";
  const svg = sertifikatSvg(dasar(1, { nama: panjang }));
  assert.ok(svg.includes("…"));
  assert.ok(svg.includes('font-size="52"'));
  assert.ok(sertifikatSvg(dasar(1, { nama: "Budi" })).includes('font-size="92"'));
});

test("sertifikatSvg: gambar nama diperkecil bila terlalu lebar", () => {
  const lebar = sertifikatSvg(dasar(1, { namaGambar: { uri: "data:image/png;base64,BBBB", width: 4000, height: 200 } }));
  assert.ok(lebar.includes('width="1040.0" height="52.0"'));
  const sempit = sertifikatSvg(dasar(1, { namaGambar: { uri: "data:image/png;base64,BBBB", width: 400, height: 150 } }));
  assert.ok(sempit.includes('height="132.0"'));
});

test("sertifikatSvg: nomor donor besar tetap muat di medali", () => {
  assert.ok(sertifikatSvg(dasar(120)).includes('font-size="50"'));
  assert.ok(sertifikatSvg(dasar(1200)).includes('font-size="34"'));
});

test("renderNama: menghasilkan PNG transparan dengan font tulisan tangan", async () => {
  const g = await renderNama("Raihan & <Gibran>", "#a3121f");
  assert.ok(g, "font harus termuat");
  assert.match(g!.uri, /^data:image\/png;base64,/);
  assert.ok(g!.width > 200 && g!.height > 50);
});

test("esc dan cut", () => {
  assert.equal(esc(`<a href="x">&'`), "&lt;a href=&quot;x&quot;&gt;&amp;&apos;");
  assert.equal(cut("abcdef", 4), "abc…");
  assert.equal(cut("abc", 4), "abc");
});
