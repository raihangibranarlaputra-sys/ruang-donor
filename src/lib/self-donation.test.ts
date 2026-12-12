import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, checkinState, dayString, MIN_INTERVAL_DAYS, nextEligibleDay, parseDay, parseMandiriToken, mandiriQrPayload, newMandiriToken, todayWib } from "@/lib/self-donation";

test("parseDay: hanya tanggal yang benar-benar ada di kalender", () => {
  assert.equal(parseDay("2026-12-12")?.toISOString(), "2026-12-12T00:00:00.000Z");
  assert.equal(parseDay("2028-02-29") !== null, true); // tahun kabisat
  for (const v of ["2026-02-30", "2027-02-29", "2026-13-01", "2026-00-10", "12-12-2026", "2026-1-1", "", "besok"]) {
    assert.equal(parseDay(v), null, v);
  }
});

test("addDays dan dayString", () => {
  assert.equal(dayString(addDays(parseDay("2026-12-30")!, 3)), "2027-01-02");
  assert.equal(dayString(addDays(parseDay("2026-03-01")!, -1)), "2026-02-28");
});

test("todayWib: tanggal hari ini menurut WIB, bukan UTC", () => {
  assert.equal(todayWib(new Date("2026-12-11T16:59:00Z")), "2026-12-11"); // 23:59 WIB
  assert.equal(todayWib(new Date("2026-12-11T17:00:00Z")), "2026-12-12"); // 00:00 WIB
});

test("nextEligibleDay: belum pernah donor = null, selain itu 90 hari kemudian", () => {
  assert.equal(nextEligibleDay(null), null);
  assert.equal(MIN_INTERVAL_DAYS, 90);
  assert.equal(dayString(nextEligibleDay(parseDay("2026-01-01")!)!), "2026-04-01");
});

test("token QR donor mandiri: awalan BM1 dan tidak tertukar dengan tiket kegiatan", () => {
  const t = newMandiriToken();
  assert.equal(parseMandiriToken(mandiriQrPayload(t)), t);
  assert.equal(parseMandiriToken(t), t);
  assert.equal(parseMandiriToken(`BC1:${t}`), null);
  assert.equal(parseMandiriToken("pendek"), null);
});

// Sekarang: 12 Des 2026 10:00 WIB
const now = new Date("2026-12-12T03:00:00Z");
const today = parseDay("2026-12-12")!;
const sd = (over: Partial<{ status: string; plannedFor: Date; queueNumber: number | null }> = {}) => ({ status: "SCHEDULED", plannedFor: today, queueNumber: null, ...over });

test("checkinState: jadwal hari ini dan belum pernah donor = valid", () => {
  assert.equal(checkinState(sd(), null, now).state, "REGISTERED");
});

test("checkinState: status jadwal yang sudah tidak bisa dipakai", () => {
  for (const status of ["CANCELLED", "COMPLETED", "DEFERRED"]) assert.equal(checkinState(sd({ status }), null, now).state, "INVALID", status);
});

test("checkinState: sudah check-in menampilkan nomor antrian", () => {
  const r = checkinState(sd({ status: "CHECKED_IN", queueNumber: 7 }), null, now);
  assert.equal(r.state, "CHECKED_IN");
  assert.match(r.reason, /nomor antrian 7/);
});

test("checkinState: belum hari H dan sudah lewat", () => {
  assert.equal(checkinState(sd({ plannedFor: parseDay("2026-12-13")! }), null, now).state, "INVALID");
  assert.equal(checkinState(sd({ plannedFor: parseDay("2026-12-11")! }), null, now).state, "EXPIRED");
});

test("checkinState: jeda 90 hari sejak donor terakhir", () => {
  assert.equal(checkinState(sd(), parseDay("2026-09-13"), now).state, "REGISTERED"); // tepat 90 hari
  assert.equal(checkinState(sd(), parseDay("2026-09-14"), now).state, "INVALID"); // 89 hari
  assert.equal(checkinState(sd(), parseDay("2026-12-01"), now).state, "INVALID");
});
