import os from "os";
import type { NextConfig } from "next";

// Perangkat lain di jaringan yang sama membuka aplikasi lewat IP laptop (mis. http://192.168.1.10:3000).
// Next.js (mode dev) hanya melayani asal yang diizinkan, jadi IP LAN laptop ini otomatis didaftarkan.
// Tambahan manual (IP/hostname dipisah koma) lewat ALLOWED_DEV_ORIGINS di .env.
const lanIps = Object.values(os.networkInterfaces())
  .flat()
  .filter((i): i is NonNullable<typeof i> => !!i && (i.family === "IPv4" || (i.family as unknown) === 4) && !i.internal)
  .map((i) => i.address);
const extra = (process.env.ALLOWED_DEV_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

const nextConfig: NextConfig = {
  // CATATAN: `cacheComponents` & `partialPrefetching` dihapus. Semua halaman memakai `export const dynamic = "force-dynamic"`
  // (data selalu dari PostgreSQL), dan opsi itu tidak kompatibel dengan cacheComponents sehingga `next build` gagal.
  allowedDevOrigins: [...new Set([...lanIps, ...extra])],
  // Header keamanan dasar untuk semua halaman (kamera tetap boleh dipakai pemindai QR).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
