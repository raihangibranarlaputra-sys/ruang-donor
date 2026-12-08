#!/usr/bin/env node
/**
 * Menjalankan BloodConnect sebagai server di laptop (bisa diakses perangkat lain di jaringan yang sama).
 *
 *   node scripts/serve.mjs dev            -> mode pengembangan
 *   node scripts/serve.mjs start          -> mode produksi (jalankan `npm run build` dulu)
 *
 * SATU port (default 3000) melayani dua alamat sekaligus:
 *   http://...:3000   biasa, dipakai di laptop
 *   https://...:3000  dengan sertifikat buatan sendiri, dipakai di HP supaya KAMERA pemindai QR bisa menyala
 *                      (browser hanya mengizinkan kamera di halaman HTTPS atau localhost)
 * Di HP, saat muncul peringatan "koneksi tidak privat", pilih Lanjutkan / Advanced -> Proceed. Aman: itu laptopmu sendiri.
 *
 * Alamat & port dibaca dari .env (BUKAN hardcode):
 *   APP_HOST (default 0.0.0.0 = semua perangkat di jaringan), APP_PORT (default 3000)
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// baca .env sederhana (tanpa dependensi). Variabel yang sudah ada di lingkungan tidak ditimpa.
const envFile = path.join(root, ".env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    const v = m[2].replace(/^(['"])(.*)\1$/, "$2");
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

const mode = process.argv[2];
if (mode !== "dev" && mode !== "start") {
  console.error("Pemakaian: node scripts/serve.mjs <dev|start>");
  process.exit(1);
}
const host = process.env.APP_HOST || "0.0.0.0";
const port = Number(process.env.APP_PORT || "3000");

const lan = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i && (i.family === "IPv4" || i.family === 4) && !i.internal)
  .map((i) => i.address);

const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
if (!existsSync(nextBin)) {
  console.error("Next.js belum terpasang. Jalankan: npm install");
  process.exit(1);
}

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); });
  });

/** Sertifikat buatan sendiri yang memuat IP LAN laptop; disimpan di .certs dan dibuat ulang bila IP berubah / hampir habis. */
async function loadCert() {
  const dir = path.join(root, ".certs");
  const file = path.join(dir, "lan.json");
  const want = ["localhost", "127.0.0.1", ...lan].sort().join(",");
  try {
    const c = JSON.parse(readFileSync(file, "utf8"));
    if (c.names === want && c.expires - Date.now() > 30 * 86400000) return c;
  } catch { /* belum ada */ }
  const selfsigned = (await import("selfsigned")).default;
  const altNames = [{ type: 2, value: "localhost" }, { type: 7, ip: "127.0.0.1" }, ...lan.map((ip) => ({ type: 7, ip }))];
  const pems = await selfsigned.generate([{ name: "commonName", value: "BloodConnect (laptop sendiri)" }], {
    days: 365, keySize: 2048, algorithm: "sha256",
    extensions: [{ name: "subjectAltName", altNames }],
  });
  const c = { names: want, expires: Date.now() + 365 * 86400000, key: pems.private, cert: pems.cert };
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(c));
  return c;
}

/** Penerus (proxy) ke Next.js, melayani HTTP & HTTPS di satu port dengan mengintip byte pertama (0x16 = TLS). */
async function startFront(internalPort, cert) {
  const forward = (req, res) => {
    const secure = !!req.socket.encrypted;
    const up = http.request(
      { host: "127.0.0.1", port: internalPort, method: req.method, path: req.url,
        headers: { ...req.headers, "x-forwarded-proto": secure ? "https" : "http", "x-forwarded-for": req.socket.remoteAddress ?? "" } },
      (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); },
    );
    up.on("error", () => { if (!res.headersSent) res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Server aplikasi belum siap. Tunggu beberapa detik lalu muat ulang."); });
    req.pipe(up);
  };
  const upgrade = (req, socket, head) => {
    const up = net.connect(internalPort, "127.0.0.1", () => {
      let h = `${req.method} ${req.url} HTTP/1.1\r\n`;
      for (let i = 0; i < req.rawHeaders.length; i += 2) h += `${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}\r\n`;
      up.write(h + "\r\n");
      if (head?.length) up.write(head);
      socket.pipe(up).pipe(socket);
    });
    up.on("error", () => socket.destroy());
    socket.on("error", () => up.destroy());
  };
  const plain = http.createServer(forward);
  plain.on("upgrade", upgrade);
  const tls = https.createServer({ key: cert.key, cert: cert.cert }, forward);
  tls.on("upgrade", upgrade);
  for (const s of [plain, tls]) s.on("clientError", (_e, sock) => sock.destroy());

  const front = net.createServer((sock) => {
    sock.on("error", () => {});
    sock.once("data", (buf) => {
      sock.pause();
      sock.unshift(buf);
      (buf[0] === 0x16 ? tls : plain).emit("connection", sock);
      process.nextTick(() => sock.resume());
    });
  });
  await new Promise((resolve, reject) => { front.once("error", reject); front.listen(port, host, resolve); });
}

let cert = null;
try {
  cert = await loadCert();
} catch (e) {
  console.log(`(HTTPS tidak aktif: ${e.message}. Jalankan \`npm install\` lalu mulai ulang agar kamera HP bisa dipakai.)`);
}

console.log("\nBloodConnect — server laptop");
console.log(`  Mode          : ${mode}`);
console.log(`  Di laptop ini : http://localhost:${port}`);
if (lan.length) {
  lan.forEach((ip) => console.log(`  Dari HP/laptop lain (satu Wi-Fi/LAN): http://${ip}:${port}`));
  if (cert) {
    lan.forEach((ip) => console.log(`  Untuk SCAN KAMERA di HP (wajib HTTPS)  : https://${ip}:${port}`));
    console.log("     (jika muncul peringatan 'koneksi tidak privat': pilih Lanjutkan / Advanced > Proceed — aman, ini laptopmu sendiri)");
  }
} else console.log("  (IP LAN tidak terdeteksi — pastikan laptop terhubung ke Wi-Fi/LAN)");
if (process.env.APP_PUBLIC_URL) console.log(`  APP_PUBLIC_URL: ${process.env.APP_PUBLIC_URL}`);
else console.log("  Akses dari internet: TIDAK dikonfigurasi (hanya jaringan yang sama).");
console.log("  Jika laptop mati / jendela ini ditutup, aplikasi tidak bisa diakses sampai dijalankan lagi.\n");

let child;
if (cert) {
  const internal = await freePort();
  child = spawn(process.execPath, [nextBin, mode, "-H", "127.0.0.1", "-p", String(internal)], { cwd: root, stdio: ["inherit", "pipe", "pipe"], env: process.env });
  // sembunyikan alamat internal Next.js (127.0.0.1:acak) supaya tidak membingungkan
  const ANSI = /\u001b\[[0-9;]*m/g;
  const quiet = (out) => (chunk) => {
    const kept = chunk.toString().split("\n").filter((l) => !/^\s*[-▲]?\s*(Local|Network):/.test(l.replace(ANSI, "")));
    out.write(kept.join("\n"));
  };
  child.stdout.on("data", quiet(process.stdout));
  child.stderr.on("data", (c) => process.stderr.write(c));
  await startFront(internal, cert);
} else {
  child = spawn(process.execPath, [nextBin, mode, "-H", host, "-p", String(port)], { cwd: root, stdio: "inherit", env: process.env });
}
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
