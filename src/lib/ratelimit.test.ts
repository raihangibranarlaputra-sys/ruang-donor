import { test } from "node:test";
import assert from "node:assert/strict";
import { clearHits, hit } from "@/lib/ratelimit";

const key = () => `uji-${Math.random().toString(36).slice(2)}`;

test("hit: percobaan sampai batas diizinkan, setelahnya ditolak", () => {
  const k = key();
  for (let i = 0; i < 3; i++) assert.equal(hit(k, 3, 60_000).ok, true, `percobaan ${i + 1}`);
  const r = hit(k, 3, 60_000);
  assert.equal(r.ok, false);
  assert.ok(r.retryAfter > 0 && r.retryAfter <= 60);
});

test("hit: kunci berbeda tidak saling memengaruhi", () => {
  const a = key(), b = key();
  hit(a, 1, 60_000);
  assert.equal(hit(a, 1, 60_000).ok, false);
  assert.equal(hit(b, 1, 60_000).ok, true);
});

test("clearHits: menghapus hitungan sehingga bisa mencoba lagi", () => {
  const k = key();
  hit(k, 1, 60_000);
  assert.equal(hit(k, 1, 60_000).ok, false);
  clearHits(k);
  assert.equal(hit(k, 1, 60_000).ok, true);
});

test("hit: hitungan mulai dari awal setelah jendela waktu habis", async () => {
  const k = key();
  hit(k, 1, 5);
  assert.equal(hit(k, 1, 5).ok, false);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(hit(k, 1, 5).ok, true);
});
