import { test } from "node:test";
import assert from "node:assert/strict";
import { dayOf, fmtTime, fmtTimeRange, initials, nf, timeAgo } from "@/lib/format";

test("initials: dua huruf pertama dari dua kata pertama, huruf besar", () => {
  assert.equal(initials("Raihan Gibran"), "RG");
  assert.equal(initials("  andi   pratama  putra "), "AP");
  assert.equal(initials("Nabila"), "N");
  assert.equal(initials(""), "");
});

test("nf: pemisah ribuan format Indonesia", () => {
  assert.equal(nf(1234567), "1.234.567");
  assert.equal(nf(0), "0");
});

test("timeAgo: satuan waktu relatif", () => {
  const now = Date.parse("2026-12-12T12:00:00Z");
  const ago = (ms: number) => timeAgo(new Date(now - ms), now);
  assert.equal(ago(30_000), "baru saja");
  assert.equal(ago(5 * 60_000), "5 menit yang lalu");
  assert.equal(ago(3 * 3600_000), "3 jam yang lalu");
  assert.equal(ago(2 * 86400_000), "2 hari yang lalu");
});

test("timeAgo: waktu di masa depan dianggap baru saja", () => {
  const now = Date.parse("2026-12-12T12:00:00Z");
  assert.equal(timeAgo(new Date(now + 60_000), now), "baru saja");
});

test("jam dan tanggal ditampilkan dalam WIB", () => {
  assert.equal(fmtTime("2026-12-12T03:05:00Z"), "10:05");
  assert.equal(fmtTimeRange("2026-12-12T02:00:00Z", "2026-12-12T06:00:00Z"), "09:00 - 13:00 WIB");
  assert.equal(dayOf("2026-12-11T20:00:00Z"), "12"); // sudah 12 Des di WIB
});
