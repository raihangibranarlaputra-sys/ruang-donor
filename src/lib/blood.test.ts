import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOOD_LABEL, BLOOD_ORDER, DISTRICTS, DONOR_INTERVAL_DAYS, isBloodType, isCity, isDistrict } from "@/lib/blood";

test("isBloodType: menerima 8 golongan darah", () => {
  for (const t of Object.keys(BLOOD_LABEL)) assert.equal(isBloodType(t), true);
});

test("isBloodType: menolak nilai lain, termasuk nama bawaan objek", () => {
  for (const v of ["toString", "constructor", "__proto__", "hasOwnProperty", "", "A+", "a_pos", null, undefined, 5, {}]) {
    assert.equal(isBloodType(v), false, String(v));
  }
});

test("BLOOD_ORDER memuat semua golongan darah tepat satu kali", () => {
  assert.equal(BLOOD_ORDER.length, 8);
  assert.equal(new Set(BLOOD_ORDER).size, 8);
  assert.deepEqual([...BLOOD_ORDER].sort(), Object.keys(BLOOD_LABEL).sort());
});

test("label golongan darah unik dan memakai tanda + atau -", () => {
  const labels = Object.values(BLOOD_LABEL);
  assert.equal(new Set(labels).size, labels.length);
  for (const l of labels) assert.match(l, /^(A|B|AB|O)[+-]$/);
});

test("isCity dan isDistrict: hanya nama yang terdaftar", () => {
  assert.equal(isCity("Bandar Lampung"), true);
  assert.equal(isCity("constructor"), false);
  assert.equal(isDistrict("Rajabasa"), true);
  assert.equal(isDistrict("toString"), false);
  assert.equal(isDistrict("Jakarta"), false);
});

test("titik tengah kecamatan berada di sekitar Bandar Lampung", () => {
  for (const [name, c] of Object.entries(DISTRICTS)) {
    assert.ok(c.lat < -5.2 && c.lat > -5.6, `lat ${name}`);
    assert.ok(c.lng > 105.0 && c.lng < 105.5, `lng ${name}`);
  }
});

test("jeda donor 90 hari", () => {
  assert.equal(DONOR_INTERVAL_DAYS, 90);
});
