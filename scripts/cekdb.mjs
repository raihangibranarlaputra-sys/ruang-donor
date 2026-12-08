#!/usr/bin/env node
/**
 * Memeriksa apakah PostgreSQL menyala sebelum aplikasi dijalankan (dipanggil oleh MULAI.bat).
 * Bila mati di Windows, mencoba menyalakan layanan PostgreSQL otomatis (Windows akan meminta izin Administrator).
 * Keluar dengan kode 0 = database siap, 1 = belum bisa dihubungi (pesan bantuan sudah dicetak).
 */
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const say = (s = "") => console.log(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dbUrl() {
  const f = path.join(root, ".env");
  if (!existsSync(f)) return null;
  const m = readFileSync(f, "utf8").match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/m);
  return m ? m[1].replace(/^(['"])(.*)\1$/, "$2") : null;
}

async function reachable(url) {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 4000 });
  try { await c.connect(); await c.query("select 1"); return { ok: true }; }
  catch (e) { return { ok: false, err: e }; }
  finally { await c.end().catch(() => {}); }
}

/** Ambil nama layanan PostgreSQL dari keluaran `sc query state= all` (diekspor supaya bisa diuji). */
export function parseServices(out) {
  const res = [];
  for (const block of out.split(/\r?\n\s*\r?\n/)) {
    const name = block.match(/SERVICE_NAME:\s*(\S.*)/)?.[1]?.trim();
    if (!name || !/postgres/i.test(name)) continue;
    res.push({ name, running: /STATE\s*:\s*\d+\s+RUNNING/i.test(block) });
  }
  return res;
}

function startWindowsService() {
  const q = spawnSync("sc", ["query", "state=", "all"], { encoding: "utf8", windowsHide: true });
  const services = parseServices(q.stdout ?? "").filter((s) => !s.running);
  if (!services.length) return false;
  for (const s of services) {
    say(`   Mencoba menyalakan layanan "${s.name}"...`);
    let r = spawnSync("net", ["start", s.name], { encoding: "utf8", windowsHide: true });
    if (r.status !== 0 && /denied|ditolak|5\b/i.test((r.stdout ?? "") + (r.stderr ?? ""))) {
      say("   Perlu izin Administrator. Jendela konfirmasi Windows akan muncul: pilih Ya.");
      spawnSync("powershell", ["-NoProfile", "-Command", `Start-Process -FilePath net -ArgumentList 'start','${s.name.replace(/'/g, "''")}' -Verb RunAs -Wait -WindowStyle Hidden`], { encoding: "utf8" });
    }
  }
  return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const url = dbUrl();
  if (!url) { say("File .env belum ada. Jalankan MULAI.bat dari awal."); process.exit(1); }
  let host = "localhost", port = "5432";
  try { const u = new URL(url); host = u.hostname; port = u.port || "5432"; } catch { /* abaikan */ }

  let r = await reachable(url);
  if (r.ok) process.exit(0);

  const refused = /ECONNREFUSED|ETIMEDOUT|timeout|ENOTFOUND/i.test(`${r.err?.code ?? ""} ${r.err?.message ?? ""}`);
  say("");
  say(`PostgreSQL belum bisa dihubungi di ${host}:${port}.`);
  if (refused && process.platform === "win32") {
    say("Mencoba menyalakannya otomatis...");
    if (startWindowsService()) {
      for (let i = 0; i < 15; i++) { await sleep(2000); r = await reachable(url); if (r.ok) break; }
    }
    if (r.ok) { say("PostgreSQL menyala. Lanjut."); process.exit(0); }
  }
  if (!refused) {
    say(`Penyebab: ${r.err?.message ?? r.err}`);
    say("Database tersambung tetapi ditolak. Jika kamu baru memasang ulang PostgreSQL atau mengganti password, hapus file .env lalu klik MULAI.bat lagi untuk penyiapan ulang.");
    process.exit(1);
  }
  say("");
  say("Cara menyalakan manual (sekali saja):");
  say("  1. Tekan tombol Windows, ketik  Services  lalu buka aplikasinya.");
  say("  2. Cari baris  postgresql-x64-...  (contoh: postgresql-x64-17).");
  say("  3. Klik kanan > Start (atau Restart). Ubah Startup type jadi Automatic supaya menyala sendiri.");
  say("  4. Klik MULAI.bat lagi.");
  say("Port di .env adalah " + port + ". Pastikan sama dengan port PostgreSQL-mu (pgAdmin > klik kanan server > Properties > Connection).");
  process.exit(1);
}
