// Penyiapan satu kali (Windows/Mac/Linux): buat user & database PostgreSQL, tulis .env, buat tabel, isi akun demo.
// Dijalankan lewat setup.bat (klik dua kali) atau: node scripts/setup.mjs
import { existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import readline from "node:readline/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const APP_USER = "bloodconnect_app";
const DB_NAME = "bloodconnect";
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let finished = false;
// Jendela ditutup / input habis di tengah jalan: berhenti, jangan menggantung.
rl.on("close", () => { if (!finished) { console.log("\nPenyiapan dihentikan."); process.exit(1); } });
const ask = async (q, def) => {
  const a = (await rl.question(def !== undefined ? `${q} [${def}]: ` : `${q}: `)).trim();
  return a || def || "";
};
const say = (s = "") => console.log(s);
const fail = (msg) => { say(`\n✘ ${msg}\n`); finished = true; rl.close(); process.exit(1); };
function run(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: true, env: { ...process.env, ...env } });
  return r.status === 0;
}

say("\n=== Penyiapan BloodConnect (sekali saja) ===\n");

if (Number(process.versions.node.split(".")[0]) < 20) fail(`Node.js kamu ${process.version}. Butuh versi 20 atau lebih baru (nodejs.org).`);

// 1) Pustaka
if (!existsSync(path.join("node_modules", "next")) || !existsSync(path.join("node_modules", "pg"))) {
  say("1/5  Memasang pustaka (npm install) — bisa beberapa menit...\n");
  if (!run("npm", ["install"])) fail("npm install gagal. Cek koneksi internet, lalu coba lagi.");
} else say("1/5  Pustaka sudah terpasang.");

const pg = (await import("pg")).default;

// 2) Hubungkan ke PostgreSQL sebagai superuser (hanya untuk membuat user + database aplikasi)
say("\n2/5  Sambungkan ke PostgreSQL.");
say("     Dipakai SEKALI untuk membuat user & database aplikasi. Password tidak disimpan.");
say("     (Port ada di pgAdmin: klik kanan server → Properties → Connection. Biasanya 5432.)\n");
let admin, host, port, suUser, suPass;
for (let attempt = 1; attempt <= 4 && !admin; attempt++) {
  host = await ask("Host", "localhost");
  port = await ask("Port", "5432");
  suUser = await ask("User admin PostgreSQL", "postgres");
  suPass = await ask("Password user itu (terlihat saat diketik)");
  const c = new pg.Client({ host, port: Number(port), user: suUser, password: suPass, database: "postgres", connectionTimeoutMillis: 6000 });
  try {
    await c.connect();
    admin = c;
  } catch (e) {
    const code = e.code ?? "";
    if (code === "28P01" || /password authentication/i.test(e.message)) say("\n✘ Password salah. Coba lagi.\n");
    else if (code === "ECONNREFUSED" || /ECONNREFUSED|timeout|ETIMEDOUT/i.test(e.message)) say(`\n✘ Tidak ada PostgreSQL di ${host}:${port}. Pastikan PostgreSQL menyala dan port-nya benar (cek di pgAdmin).\n`);
    else say(`\n✘ Gagal tersambung: ${e.message}\n`);
    await c.end().catch(() => {});
  }
}
if (!admin) fail("Gagal tersambung ke PostgreSQL setelah 4 percobaan. Periksa password dan port, lalu jalankan setup.bat lagi.");
say("✔ Tersambung ke PostgreSQL.");

// 3) Periksa dulu: bila database sudah berisi tabel (mis. percobaan sebelumnya yang gagal), minta persetujuan.
//    Belum ada yang diubah sampai bagian ini lolos, jadi membatalkan di sini 100% aman.
say("\n3/5  Memeriksa database aplikasi.");
let wipe = false;
const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB_NAME]);
if (exists.rowCount) {
  const probe = new pg.Client({ host, port: Number(port), user: suUser, password: suPass, database: DB_NAME });
  await probe.connect();
  const tables = Number((await probe.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'")).rows[0].n);
  await probe.end();
  if (tables > 0) {
    say(`\n⚠ Database "${DB_NAME}" sudah berisi ${tables} tabel (mungkin dari percobaan sebelumnya).`);
    say("  Agar bersih, SEMUA isinya akan DIHAPUS lalu dibuat ulang. Database lain tidak tersentuh.");
    const yes = (await ask("  Ketik YA (huruf besar) untuk lanjut, atau tekan Enter untuk batal")).trim();
    if (yes !== "YA") { await admin.end(); say("\nDibatalkan. Tidak ada yang diubah.\n"); finished = true; rl.close(); process.exit(0); }
    wipe = true;
  }
}

// Mulai mengubah: user & database aplikasi
const appPass = randomBytes(12).toString("hex"); // hanya huruf kecil+angka, aman di URL
const role = await admin.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [APP_USER]);
if (role.rowCount) await admin.query(`ALTER ROLE "${APP_USER}" WITH LOGIN PASSWORD '${appPass}'`);
else await admin.query(`CREATE ROLE "${APP_USER}" WITH LOGIN PASSWORD '${appPass}'`);
if (!exists.rowCount) await admin.query(`CREATE DATABASE "${DB_NAME}" OWNER "${APP_USER}"`);
else await admin.query(`ALTER DATABASE "${DB_NAME}" OWNER TO "${APP_USER}"`);
await admin.end();
say(`✔ User "${APP_USER}" dan database "${DB_NAME}" siap.`);

if (wipe) {
  const t = new pg.Client({ host, port: Number(port), user: suUser, password: suPass, database: DB_NAME });
  await t.connect();
  await t.query("DROP SCHEMA public CASCADE");
  await t.query(`CREATE SCHEMA public AUTHORIZATION "${APP_USER}"`);
  await t.query(`GRANT ALL ON SCHEMA public TO "${APP_USER}"`);
  await t.end();
  say("✔ Database dikosongkan.");
}

// 4) .env
say("\n4/5  Menulis file .env (dengan kunci enkripsi baru).");
const key = randomBytes(32).toString("hex");
const url = `postgresql://${APP_USER}:${appPass}@${host}:${port}/${DB_NAME}?schema=public`;
if (existsSync(".env")) { copyFileSync(".env", ".env.bak"); say("     (.env lama disimpan sebagai .env.bak)"); }
const example = existsSync(".env.example") ? readFileSync(".env.example", "utf8") : "";
let env = example
  .replace(/^DATABASE_URL=.*$/m, () => `DATABASE_URL="${url}"`)
  .replace(/^SCREENING_ENC_KEY=.*$/m, () => `SCREENING_ENC_KEY="${key}"`);
if (!/^DATABASE_URL=/m.test(env)) env += `\nDATABASE_URL="${url}"\n`;
if (!/^SCREENING_ENC_KEY=/m.test(env)) env += `\nSCREENING_ENC_KEY="${key}"\n`;
writeFileSync(".env", env);
say("✔ .env siap. Simpan salinan kunci enkripsinya (SCREENING_ENC_KEY) di tempat aman.");

// 5) Tabel + akun demo
const childEnv = { DATABASE_URL: url, SCREENING_ENC_KEY: key };
say("\n5/5  Membuat tabel (prisma migrate deploy)...\n");
if (!run("npx", ["--no-install", "prisma", "migrate", "deploy"], childEnv)) fail("Pembuatan tabel gagal. Salin tulisan error di atas dan kirim ke Claude.");
say("\nMengisi akun demo...\n");
if (!run("npm", ["run", "db:seed"], childEnv)) fail("Pengisian akun demo gagal. Salin tulisan error di atas dan kirim ke Claude.");

say(`
==============================================================
 SELESAI. Penyiapan hanya perlu sekali.
 Lain kali cukup klik dua kali  MULAI.bat  (atau jalankan.bat)
 Aplikasi dibuka di http://localhost:3000

 Akun demo (password semuanya  Demo12345!)
   Admin         081100000001
   Developer     081100000002
   Staff         081100000003
   Petugas Medis 081100000004
   Pendonor      081100000100
==============================================================
`);
finished = true;
rl.close();
