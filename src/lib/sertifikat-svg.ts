import type { SertifikatTema } from "@/lib/sertifikat-tema";

// Pembuat gambar (SVG) sertifikat donor. Dipisah dari route supaya bisa diuji tanpa database.
// Hiasan bercorak Nusantara: pola kawung (batik) di sudut, pinggiran tumpal, dan cap bulat bernomor donor.

const SANS = "DejaVu Sans, Arial, Helvetica, sans-serif";
const SERIF = "Georgia, DejaVu Serif, Times New Roman, serif";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
/** Potong teks panjang supaya tidak keluar dari sertifikat. */
export const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export type SertifikatData = {
  tema: SertifikatTema;
  lencana: string;
  bintang: number; // 1..5 (tingkat lencana)
  donorKe: number;
  nama: string;
  tempat: string;
  tanggal: string;
  golongan: string;
  nomor: string;
  units: number;
  logoUri: string;
};

/** Pola kawung: empat lonjong mengelilingi satu titik. */
const KAWUNG = (id: string, color: string) => `<pattern id="${id}" width="64" height="64" patternUnits="userSpaceOnUse">
    <g fill="none" stroke="${color}" stroke-width="2">
      <ellipse cx="32" cy="16" rx="10" ry="16"/><ellipse cx="32" cy="48" rx="10" ry="16"/>
      <ellipse cx="16" cy="32" rx="16" ry="10"/><ellipse cx="48" cy="32" rx="16" ry="10"/>
    </g>
    <circle cx="32" cy="32" r="3.5" fill="${color}"/>
  </pattern>`;

/** Deretan segitiga tumpal. `atas` = true: dasar di atas, ujung menunjuk ke bawah. */
function tumpal(t: SertifikatTema, atas: boolean) {
  const base = atas ? 72 : 1058, tip = atas ? 98 : 1032, step = 40;
  const out: string[] = [];
  for (let x = 80; x < 1520; x += step) {
    out.push(`<path d="M${x} ${base}L${x + step} ${base}L${x + step / 2} ${tip}Z" fill="${t.frame}"/>`);
    const a = atas ? base + 5 : base - 5, b = atas ? tip - 9 : tip + 9;
    out.push(`<path d="M${x + 9} ${a}L${x + step - 9} ${a}L${x + step / 2} ${b}Z" fill="${t.card}"/>`);
  }
  return out.join("");
}

/** Cap bulat bergerigi berisi nomor donor. */
function cap(t: SertifikatTema, cx: number, cy: number, n: number) {
  const bumps = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 24;
    return `<circle cx="${(cx + 80 * Math.cos(a)).toFixed(1)}" cy="${(cy + 80 * Math.sin(a)).toFixed(1)}" r="11" fill="${t.frame}"/>`;
  }).join("");
  const size = n >= 1000 ? 36 : n >= 100 ? 46 : n >= 10 ? 62 : 74;
  return `${bumps}
  <circle cx="${cx}" cy="${cy}" r="80" fill="${t.frame}"/>
  <circle cx="${cx}" cy="${cy}" r="67" fill="none" stroke="${t.bg}" stroke-width="3"/>
  <circle cx="${cx}" cy="${cy}" r="61" fill="none" stroke="${t.bg}" stroke-width="1" stroke-dasharray="2 5"/>
  <text x="${cx}" y="${cy - 27}" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" font-weight="700" fill="${t.bg}">DONOR KE</text>
  <text x="${cx}" y="${cy + 38}" text-anchor="middle" font-family="${SERIF}" font-size="${size}" font-weight="700" fill="${t.bg}">${n}</text>`;
}

/** Hiasan sudut: kawung yang memudar ke arah tengah. `m` = cermin horizontal/vertikal. */
function sudut(id: string, mask: string, flipX: boolean, flipY: boolean) {
  const tx = flipX ? 1600 : 0, ty = flipY ? 1130 : 0;
  return `<g transform="translate(${tx} ${ty}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})" mask="url(#${mask})">
    <rect x="72" y="72" width="260" height="260" fill="url(#${id})" opacity="0.6"/>
  </g>`;
}

export function sertifikatSvg(d: SertifikatData) {
  const { tema: t, bintang } = d;
  const nama = esc(cut(d.nama, 44));
  const namaSize = d.nama.length > 36 ? 38 : d.nama.length > 28 ? 46 : d.nama.length > 20 ? 58 : 72; // nama panjang dikecilkan agar muat
  const tempat = esc(cut(d.tempat, 60));
  const bintangTeks = `${"★".repeat(bintang)}${"☆".repeat(5 - bintang)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1130" viewBox="0 0 1600 1130" font-family="${SANS}">
  <defs>
    ${KAWUNG("kawung", t.accent)}
    <radialGradient id="pudar" gradientUnits="userSpaceOnUse" cx="72" cy="72" r="250">
      <stop offset="0" stop-color="#fff"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <mask id="sudut" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="340"><rect width="340" height="340" fill="url(#pudar)"/></mask>
  </defs>
  <rect width="1600" height="1130" fill="${t.bg}"/>
  <rect x="40" y="40" width="1520" height="1050" rx="24" fill="${t.card}" stroke="${t.frame}" stroke-width="${t.frameWidth}"/>
  <rect x="64" y="64" width="1472" height="1002" rx="14" fill="none" stroke="${t.frameSoft}" stroke-width="3"/>
  <rect x="72" y="72" width="1456" height="986" fill="url(#kawung)" opacity="0.045"/>
  ${tumpal(t, true)}${tumpal(t, false)}
  ${sudut("kawung", "sudut", false, false)}${sudut("kawung", "sudut", true, false)}${sudut("kawung", "sudut", false, true)}${sudut("kawung", "sudut", true, true)}
  ${bintang >= 4 ? `<rect x="84" y="108" width="1432" height="914" rx="6" fill="none" stroke="${t.frame}" stroke-width="1.5" opacity="0.7"/>` : ""}

  <image href="${d.logoUri}" x="740" y="108" width="120" height="120"/>
  <text x="800" y="268" text-anchor="middle" font-size="24" letter-spacing="9" fill="${t.accent}" font-weight="700">RUANG DONOR</text>
  <text x="800" y="336" text-anchor="middle" font-family="${SERIF}" font-size="60" font-weight="700" fill="${t.ink}">SERTIFIKAT DONOR DARAH</text>
  <text x="800" y="384" text-anchor="middle" font-size="24" fill="${t.muted}">Diberikan dengan penuh terima kasih kepada</text>
  <text x="800" y="474" text-anchor="middle" font-family="${SERIF}" font-size="${namaSize}" font-weight="700" fill="${t.accent}">${nama}</text>

  <g>
    <line x1="420" y1="508" x2="745" y2="508" stroke="${t.frameSoft}" stroke-width="3"/>
    <line x1="855" y1="508" x2="1180" y2="508" stroke="${t.frameSoft}" stroke-width="3"/>
    <path d="M800 494L814 508L800 522L786 508Z" fill="${t.accent}"/>
    <circle cx="768" cy="508" r="4" fill="${t.accent}"/><circle cx="832" cy="508" r="4" fill="${t.accent}"/>
  </g>

  <text x="800" y="562" text-anchor="middle" font-size="26" fill="${t.ink}">atas kepeduliannya mendonorkan darah (golongan ${esc(d.golongan)})</text>
  <text x="800" y="600" text-anchor="middle" font-size="26" fill="${t.ink}">pada ${esc(d.tanggal)} di ${tempat}</text>

  ${cap(t, 800, 722, d.donorKe)}

  <text x="800" y="850" text-anchor="middle" font-family="${SERIF}" font-size="34" font-weight="700" fill="${t.accent}">Lencana ${esc(d.lencana)}</text>
  <text x="800" y="894" text-anchor="middle" font-size="28" letter-spacing="6" fill="${t.accent}">${bintangTeks}</text>
  <text x="800" y="944" text-anchor="middle" font-family="${SERIF}" font-size="24" font-style="italic" fill="${t.muted}">Satu langkah kecilmu bisa menyelamatkan nyawa.</text>
  <text x="800" y="992" text-anchor="middle" font-size="19" fill="${t.muted}">No. ${esc(d.nomor)} · ${d.units} kantong · donor selesai dan terverifikasi petugas medis</text>
</svg>`;
}
