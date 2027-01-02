import { test } from "node:test";
import assert from "node:assert/strict";
import { sertifikatSvg, esc, cut, type SertifikatData } from "@/lib/sertifikat-svg";
import { temaSertifikat } from "@/lib/sertifikat-tema";

const dasar = (n: number, ubah: Partial<SertifikatData> = {}): SertifikatData => {
  const { tema, lencana, bintang } = temaSertifikat(n);
  return { tema, lencana, bintang, donorKe: n, nama: "Raihan Gibran", tempat: "UDD PMI Bandar Lampung", tanggal: "2 Januari 2027", golongan: "O+", nomor: "RD-2027-ABCD1234", units: 1, logoUri: "data:image/png;base64,AAAA", ...ubah };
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

test("sertifikatSvg: memuat nomor donor, lencana, dan corak Nusantara", () => {
  const svg = sertifikatSvg(dasar(7));
  assert.match(svg, /^<svg /);
  assert.ok(svg.includes(">7</text>"));
  assert.ok(svg.includes("DONOR KE"));
  assert.ok(svg.includes("Lencana Donor Setia"));
  assert.ok(svg.includes('id="kawung"'), "pola kawung");
  assert.ok(svg.includes("RD-2027-ABCD1234"));
});

test("sertifikatSvg: tiap tingkat lencana tampil berbeda", () => {
  const hasil = new Set([1, 3, 5, 10, 25].map((n) => sertifikatSvg(dasar(n))));
  assert.equal(hasil.size, 5);
  assert.ok(!sertifikatSvg(dasar(3)).includes('stroke-width="1.5" opacity="0.7"'), "bingkai ganda hanya tingkat 4 ke atas");
  assert.ok(sertifikatSvg(dasar(10)).includes('stroke-width="1.5" opacity="0.7"'));
});

test("sertifikatSvg: teks pengguna di-escape (tidak bisa menyisipkan markup)", () => {
  const svg = sertifikatSvg(dasar(1, { nama: `</text><script>alert(1)</script>&"'`, tempat: "<b>RS</b>" }));
  assert.ok(!svg.includes("<script"));
  assert.ok(!svg.includes("<b>"));
  assert.ok(svg.includes("&lt;script&gt;"));
});

test("sertifikatSvg: nama panjang dipotong dan dikecilkan", () => {
  const panjang = "Muhammad Abdurrahman Al-Fatih Nugraha Kusuma Wijaya Saputra";
  const svg = sertifikatSvg(dasar(1, { nama: panjang }));
  assert.ok(svg.includes("…"));
  assert.ok(svg.includes('font-size="38"'));
  assert.ok(sertifikatSvg(dasar(1, { nama: "Budi" })).includes('font-size="72"'));
});

test("sertifikatSvg: nomor donor besar tetap muat di cap", () => {
  assert.ok(sertifikatSvg(dasar(120)).includes('font-size="46"'));
  assert.ok(sertifikatSvg(dasar(1200)).includes('font-size="36"'));
});

test("esc dan cut", () => {
  assert.equal(esc(`<a href="x">&'`), "&lt;a href=&quot;x&quot;&gt;&amp;&apos;");
  assert.equal(cut("abcdef", 4), "abc…");
  assert.equal(cut("abc", 4), "abc");
});
