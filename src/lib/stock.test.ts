import { test } from "node:test";
import assert from "node:assert/strict";
import { STOCK_LABEL, STOCK_LOW, STOCK_MAX, STOCK_STYLE, stockLevel } from "@/lib/stock";

test("stockLevel: 0 atau kurang berarti kosong", () => {
  assert.equal(stockLevel(0), "EMPTY");
  assert.equal(stockLevel(-3), "EMPTY");
});

test("stockLevel: di bawah batas menipis dianggap LOW", () => {
  assert.equal(stockLevel(1), "LOW");
  assert.equal(stockLevel(STOCK_LOW - 1), "LOW");
});

test("stockLevel: tepat di batas atau lebih dianggap tersedia", () => {
  assert.equal(stockLevel(STOCK_LOW), "OK");
  assert.equal(stockLevel(100), "OK");
});

test("setiap tingkat stok punya label dan gaya", () => {
  for (const level of ["EMPTY", "LOW", "OK"] as const) {
    assert.ok(STOCK_LABEL[level].length > 0);
    assert.ok(STOCK_STYLE[level].length > 0);
  }
});

test("batas atas stok masuk akal", () => {
  assert.ok(STOCK_MAX > STOCK_LOW);
});
