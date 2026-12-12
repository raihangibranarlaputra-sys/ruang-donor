import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanMetadata, sanitizeMessage, SENSITIVE_ROUTE } from "@/lib/sanitize";

test("sanitizeMessage: email diganti", () => {
  const out = sanitizeMessage("kirim ke andi.pratama@mail.com gagal");
  assert.ok(out.includes("[email]"));
  assert.ok(!out.includes("andi.pratama"));
});

test("sanitizeMessage: alamat database disembunyikan", () => {
  const out = sanitizeMessage("gagal konek postgresql://user:rahasia@localhost:5432/ruang");
  assert.ok(out.includes("[db-url]"));
  assert.ok(!out.includes("rahasia"));
});

test("sanitizeMessage: nomor HP diganti dalam berbagai format", () => {
  for (const hp of ["081234567890", "0812-3456-7890", "+62 812 3456 7890"]) {
    const out = sanitizeMessage(`nomor ${hp} tidak valid`);
    assert.ok(out.includes("[hp]"), hp);
    assert.ok(!/812/.test(out), hp);
  }
});

test("sanitizeMessage: password, token, dan angka panjang disembunyikan", () => {
  const a = sanitizeMessage("password=SuperRahasia123");
  assert.ok(a.includes("[disembunyikan]") && !a.includes("SuperRahasia"));
  assert.ok(sanitizeMessage("sesi abcdefghijklmnopqrstuvwxyz0123456789 habis").includes("[token]"));
  assert.ok(sanitizeMessage("id 1234567 tidak ada").includes("[angka]"));
});

test("sanitizeMessage: teks biasa tetap utuh, spasi dirapikan, dan dibatasi 300 karakter", () => {
  assert.equal(sanitizeMessage("  Kegiatan   tidak ditemukan  "), "Kegiatan tidak ditemukan");
  assert.ok(sanitizeMessage("kata ".repeat(500)).length <= 300);
});

test("cleanMetadata: kunci sensitif dibuang, kunci biasa dipertahankan", () => {
  const out = cleanMetadata({ status: "ACTIVE", count: 3, newPassword: "x", token: "y", answers: { a: 1 }, screeningResult: "z", complaint: "pusing", notes: "n" });
  assert.deepEqual(out, { status: "ACTIVE", count: 3 });
});

test("cleanMetadata: tanpa metadata menghasilkan undefined", () => {
  assert.equal(cleanMetadata(undefined), undefined);
});

test("SENSITIVE_ROUTE: rute data sensitif dikenali", () => {
  for (const r of ["/medis/screening/1", "/dashboard/tiket/2", "/masuk", "/staff/mandiri"]) assert.match(r, SENSITIVE_ROUTE);
  for (const r of ["/kegiatan", "/faq", "/tentang"]) assert.doesNotMatch(r, SENSITIVE_ROUTE);
});
