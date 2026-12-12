import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidPhone, normalizePhone, toWaNumber } from "@/lib/phone";

test("normalizePhone: spasi, tanda hubung, dan kurung dibuang", () => {
  assert.equal(normalizePhone("0812-3456-7890"), "081234567890");
  assert.equal(normalizePhone("(0812) 3456 7890"), "081234567890");
});

test("normalizePhone: awalan +62 dan 62 diubah jadi 0", () => {
  assert.equal(normalizePhone("+62 812 3456 7890"), "081234567890");
  assert.equal(normalizePhone("+6281234567890"), "081234567890");
  assert.equal(normalizePhone("6281234567890"), "081234567890");
});

test("normalizePhone: nomor yang sudah rapi tidak berubah", () => {
  assert.equal(normalizePhone("081234567890"), "081234567890");
});

test("isValidPhone: menerima nomor 08xx sepanjang 10-14 digit", () => {
  assert.equal(isValidPhone("0812345678"), true); // 10 digit
  assert.equal(isValidPhone("081234567890"), true); // 12 digit
  assert.equal(isValidPhone("08123456789012"), true); // 14 digit
});

test("isValidPhone: menolak yang terlalu pendek, terlalu panjang, atau bukan 08", () => {
  assert.equal(isValidPhone("081234567"), false); // 9 digit
  assert.equal(isValidPhone("081234567890123"), false); // 15 digit
  assert.equal(isValidPhone("07123456789"), false);
  assert.equal(isValidPhone("08123abc890"), false);
  assert.equal(isValidPhone(""), false);
});

test("isValidPhone: nomor harus sudah dinormalkan (+62 ditolak)", () => {
  assert.equal(isValidPhone("+6281234567890"), false);
  assert.equal(isValidPhone(normalizePhone("+6281234567890")), true);
});

test("toWaNumber: 08xx menjadi 628xx untuk tautan wa.me", () => {
  assert.equal(toWaNumber("081234567890"), "6281234567890");
});
