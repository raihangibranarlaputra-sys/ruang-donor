import { test } from "node:test";
import assert from "node:assert/strict";
import { newTicketToken, parseTicketToken, qrPayload, ticketState } from "@/lib/tickets";

test("newTicketToken: panjang tetap, karakter aman, dan tidak berulang", () => {
  const a = newTicketToken(), b = newTicketToken();
  assert.match(a, /^[A-Za-z0-9_-]{32}$/);
  assert.notEqual(a, b);
});

test("parseTicketToken: menerima isi QR dengan atau tanpa awalan BC1:", () => {
  const t = newTicketToken();
  assert.equal(parseTicketToken(qrPayload(t)), t);
  assert.equal(parseTicketToken(t), t);
  assert.equal(parseTicketToken(`bc1:${t}`), t);
  assert.equal(parseTicketToken(`  ${t}\n`), t);
});

test("parseTicketToken: menolak bentuk yang salah", () => {
  assert.equal(parseTicketToken(""), null);
  assert.equal(parseTicketToken("pendek"), null);
  assert.equal(parseTicketToken("a".repeat(65)), null);
  assert.equal(parseTicketToken("a".repeat(19)), null);
  assert.equal(parseTicketToken("<script>alert(1)</script>".padEnd(30, "x")), null);
  assert.equal(parseTicketToken(`BM1:${newTicketToken()}`), null); // QR donor mandiri bukan tiket kegiatan
});

// Kegiatan 12 Des 2026, 09:00-13:00 WIB (02:00-06:00 UTC)
const event = { status: "PUBLISHED", startsAt: new Date("2026-12-12T02:00:00Z"), endsAt: new Date("2026-12-12T06:00:00Z") };
const reg = { status: "REGISTERED" };
const fresh = { checkedInAt: null };

test("ticketState: valid pada hari kegiatan", () => {
  assert.equal(ticketState(fresh, reg, event, new Date("2026-12-12T03:00:00Z")).state, "REGISTERED");
});

test("ticketState: sudah valid sejak tengah malam WIB di hari kegiatan", () => {
  assert.equal(ticketState(fresh, reg, event, new Date("2026-12-11T17:00:00Z")).state, "REGISTERED"); // 00:00 WIB 12 Des
});

test("ticketState: sehari sebelumnya belum berlaku (WIB)", () => {
  const r = ticketState(fresh, reg, event, new Date("2026-12-11T16:59:00Z")); // 23:59 WIB 11 Des
  assert.equal(r.state, "INVALID");
  assert.match(r.reason, /Belum hari/);
});

test("ticketState: kedaluwarsa setelah kegiatan berakhir", () => {
  assert.equal(ticketState(fresh, reg, event, new Date("2026-12-12T06:00:01Z")).state, "EXPIRED");
});

test("ticketState: tiket yang sudah dipindai tidak bisa dipakai lagi", () => {
  assert.equal(ticketState({ checkedInAt: new Date("2026-12-12T03:00:00Z") }, reg, event, new Date("2026-12-12T04:00:00Z")).state, "CHECKED_IN");
});

test("ticketState: pendaftaran atau kegiatan dibatalkan = tidak valid, walau sudah check-in", () => {
  const now = new Date("2026-12-12T03:00:00Z");
  assert.equal(ticketState(fresh, { status: "CANCELLED" }, event, now).state, "INVALID");
  assert.equal(ticketState({ checkedInAt: now }, { status: "CANCELLED" }, event, now).state, "INVALID");
  assert.equal(ticketState(fresh, reg, { ...event, status: "CANCELLED" }, now).state, "INVALID");
});
