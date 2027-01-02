import type { NamaGambar } from "@/lib/sertifikat-nama";

// Pembuat gambar (SVG, 2000x1000) sertifikat donor. Dipisah dari route supaya bisa diuji tanpa database.
// Gaya: pita lengkung di sudut, bingkai emas, garis detak jantung, dan medali bernomor "Donor ke-N".
// Warna pita dan medali mengikuti lencana yang diraih pada donor ke-N.

const SANS = "DejaVu Sans, Arial, Helvetica, sans-serif";
const SERIF = "Georgia, DejaVu Serif, Times New Roman, serif";
const INK = "#3a1410";
const RED = "#a3121f";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
/** Potong teks panjang supaya tidak keluar dari sertifikat. */
export const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export type SertifikatData = {
  lencana: string;
  bintang: number; // tingkat lencana 1..5
  donorKe: number;
  nama: string;
  namaGambar?: NamaGambar | null; // nama dengan font tulisan tangan; bila kosong dipakai teks biasa
  tempat: string;
  tanggal: string;
  golongan: string;
  nomor: string;
  units: number;
  logoUri: string;
};

type Palet = { atas: [string, string]; bawah: [string, string]; banner: [string, string]; medali: string };

/** Satu palet per lencana (urutan sama dengan daftar lencana). */
export const PALET: readonly Palet[] = [
  { atas: ["#c9202f", "#7d0c16"], bawah: ["#c9202f", "#7d0c16"], banner: ["#b3121f", "#7d0c16"], medali: "#8f0f1c" }, // Donor Pertama: merah
  { atas: ["#2a5aa8", "#0d2147"], bawah: ["#2a5aa8", "#0d2147"], banner: ["#1d448a", "#0d2147"], medali: "#0d2147" }, // Donor Rutin: biru
  { atas: ["#2f9a60", "#104a2a"], bawah: ["#2f9a60", "#104a2a"], banner: ["#1d6b3e", "#104a2a"], medali: "#124a2a" }, // Donor Setia: hijau
  { atas: ["#e6bd52", "#9a6f1a"], bawah: ["#e6bd52", "#9a6f1a"], banner: ["#6b4214", "#45280a"], medali: "#4a2c0b" }, // Pahlawan Donor: emas
  { atas: ["#264a8c", "#0a1a3a"], bawah: ["#c9202f", "#7d0c16"], banner: ["#0f2350", "#08132e"], medali: "#0a1428" }, // Legenda Donor: biru malam, merah, emas
];

const EMAS = `<linearGradient id="emas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3a1"/><stop offset="0.5" stop-color="#c9a24a"/><stop offset="1" stop-color="#8a6a1f"/></linearGradient>`;

/** Pola kawung (batik) sangat samar sebagai latar. */
const KAWUNG = `<pattern id="kawung" width="64" height="64" patternUnits="userSpaceOnUse">
    <g fill="none" stroke="#a3121f" stroke-width="2">
      <ellipse cx="32" cy="16" rx="10" ry="16"/><ellipse cx="32" cy="48" rx="10" ry="16"/>
      <ellipse cx="16" cy="32" rx="16" ry="10"/><ellipse cx="48" cy="32" rx="16" ry="10"/>
    </g><circle cx="32" cy="32" r="3.5" fill="#a3121f"/>
  </pattern>`;

/** Pita lengkung di pojok kiri atas (dipakai lagi dan diputar 180° untuk pojok kanan bawah). */
function pita(id: string, [terang, gelap]: [string, string]) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${terang}"/><stop offset="1" stop-color="${gelap}"/></linearGradient></defs>
    <path d="M0 0H720C530 110 300 270 0 540Z" fill="url(#${id})"/>
    <path d="M0 0H470C330 90 170 210 0 340Z" fill="${terang}" opacity="0.5"/>
    <path d="M0 600C300 310 560 130 820 0" fill="none" stroke="url(#emas)" stroke-width="5"/>
    <path d="M0 650C330 350 610 150 900 0" fill="none" stroke="url(#emas)" stroke-width="1.8" opacity="0.8"/>`;
}

const SIKU = (x: number, y: number, sx: number, sy: number) =>
  `<path d="M${x} ${y + 44 * sy}V${y}H${x + 44 * sx}" fill="none" stroke="url(#emas)" stroke-width="3"/><rect x="${x + 7 * sx - 3}" y="${y + 7 * sy - 3}" width="6" height="6" fill="url(#emas)" transform="rotate(45 ${x + 7 * sx} ${y + 7 * sy})"/>`;

/** Daun laurel di kiri dan kanan medali. */
function laurel(cx: number, cy: number) {
  const R = 104;
  const daun = Array.from({ length: 9 }, (_, i) => {
    const phi = ((12 + i * 16.5) * Math.PI) / 180;
    const x = cx - R * Math.sin(phi), y = cy + R * Math.cos(phi);
    const rot = (phi * 180) / Math.PI + 180 - 32;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="19" ry="7.5" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="url(#emas)"/>`;
  }).join("");
  return `<g>${daun}</g><g transform="translate(${2 * cx} 0) scale(-1 1)">${daun}</g>`;
}

function medali(cx: number, cy: number, n: number, warna: string, tingkat: number) {
  const ukuran = n >= 1000 ? 34 : n >= 100 ? 50 : n >= 10 ? 62 : 76;
  const mahkota = tingkat >= 5
    ? `<g transform="translate(${cx} ${cy - 84})"><path d="M-30 0L-35 -30L-17 -16L0 -40L17 -16L35 -30L30 0Z" fill="url(#emas)"/><circle cx="-35" cy="-32" r="4.5" fill="url(#emas)"/><circle cx="0" cy="-43" r="5" fill="url(#emas)"/><circle cx="35" cy="-32" r="4.5" fill="url(#emas)"/></g>`
    : "";
  const pitaMerah = tingkat >= 5
    ? `<path d="M${cx - 34} ${cy + 66}L${cx - 62} ${cy + 106}L${cx - 42} ${cy + 100}L${cx - 30} ${cy + 116}L${cx - 6} ${cy + 76}Z" fill="#b3121f" stroke="url(#emas)" stroke-width="2"/><path d="M${cx + 34} ${cy + 66}L${cx + 62} ${cy + 106}L${cx + 42} ${cy + 100}L${cx + 30} ${cy + 116}L${cx + 6} ${cy + 76}Z" fill="#b3121f" stroke="url(#emas)" stroke-width="2"/>`
    : "";
  return `${pitaMerah}${laurel(cx, cy)}
  <circle cx="${cx}" cy="${cy}" r="88" fill="url(#emas)"/>
  <circle cx="${cx}" cy="${cy}" r="76" fill="${warna}"/>
  <circle cx="${cx}" cy="${cy}" r="69" fill="none" stroke="url(#emas)" stroke-width="2"/>
  <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-family="${SERIF}" font-size="${ukuran}" font-weight="700" fill="#f6e3a1">${n}</text>
  <text x="${cx}" y="${cy + 50}" text-anchor="middle" font-family="${SERIF}" font-size="23" fill="#f6e3a1">Donor</text>
  ${mahkota}`;
}

const TETES = "M0 -60C30 -20 48 10 48 34C48 62 26 80 0 80C-26 80 -48 62 -48 34C-48 10 -30 -20 0 -60Z";

export function sertifikatSvg(d: SertifikatData) {
  const p = PALET[Math.min(Math.max(d.bintang, 1), PALET.length) - 1];
  const tempat = esc(cut(d.tempat, 56));
  const ket = `Donor ke-${d.donorKe} · Lencana ${d.lencana}`;
  const garisJarak = Math.round((ket.length * 13.5) / 2) + 18; // garis hiasan di kiri-kanan keterangan, tidak menimpa tulisan

  // Nama: gambar tulisan tangan diperkecil bila terlalu lebar; cadangan berupa teks miring.
  let nama: string;
  if (d.namaGambar) {
    const { uri, width, height } = d.namaGambar;
    const skala = Math.min(132 / height, 1040 / width);
    const w = width * skala, h = height * skala;
    nama = `<image href="${uri}" x="${(1000 - w / 2).toFixed(1)}" y="${(490 - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
  } else {
    const ukuran = d.nama.length > 36 ? 52 : d.nama.length > 28 ? 64 : d.nama.length > 20 ? 78 : 92;
    nama = `<text x="1000" y="515" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="${ukuran}" font-weight="700" fill="${RED}">${esc(cut(d.nama, 44))}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000" viewBox="0 0 2000 1000" font-family="${SANS}">
  <defs>
    ${EMAS}
    ${KAWUNG}
    <linearGradient id="krem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f6ead0"/></linearGradient>
    <linearGradient id="banner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.banner[0]}"/><stop offset="1" stop-color="${p.banner[1]}"/></linearGradient>
    <clipPath id="bingkai"><rect x="14" y="14" width="1972" height="972" rx="6"/></clipPath>
  </defs>
  <rect width="2000" height="1000" fill="#f3e7cc"/>
  <rect x="14" y="14" width="1972" height="972" rx="6" fill="url(#krem)"/>
  <rect x="14" y="14" width="1972" height="972" fill="url(#kawung)" opacity="0.035"/>
  <g transform="translate(250 470) scale(2.3)" fill="${p.banner[0]}" opacity="0.07"><path d="${TETES}"/></g>
  <g clip-path="url(#bingkai)">
    <g transform="scale(0.8)">${pita("pitaAtas", p.atas)}</g>
    <g transform="rotate(180 1000 500)"><g transform="scale(0.8)">${pita("pitaBawah", p.bawah)}</g></g>
  </g>
  <rect x="14" y="14" width="1972" height="972" rx="6" fill="none" stroke="url(#emas)" stroke-width="7"/>
  <rect x="30" y="30" width="1940" height="940" rx="3" fill="none" stroke="url(#emas)" stroke-width="1.6"/>
  ${SIKU(46, 46, 1, 1)}${SIKU(1954, 46, -1, 1)}${SIKU(46, 954, 1, -1)}${SIKU(1954, 954, -1, -1)}

  <image href="${d.logoUri}" x="955" y="40" width="90" height="90"/>
  <text x="1000" y="162" text-anchor="middle" font-size="25" font-weight="700" letter-spacing="3" fill="${RED}">RUANG DONOR</text>
  <line x1="540" y1="96" x2="930" y2="96" stroke="${RED}" stroke-width="2"/>
  <line x1="1070" y1="96" x2="1250" y2="96" stroke="${RED}" stroke-width="2"/>
  <path d="M1250 96H1290L1308 60L1330 130L1350 78L1366 96H1396" fill="none" stroke="${RED}" stroke-width="3" stroke-linejoin="round"/>
  <path transform="translate(1442 96) scale(1.25)" d="M0 10C-32 -14 -28 -38 -11 -38C-3 -38 0 -31 0 -29C0 -31 3 -38 11 -38C28 -38 32 -14 0 10Z" fill="none" stroke="${RED}" stroke-width="3"/>

  <text x="1000" y="252" text-anchor="middle" font-family="${SERIF}" font-size="74" font-weight="700" fill="${INK}">SERTIFIKAT PENGHARGAAN</text>
  <text x="1000" y="308" text-anchor="middle" font-family="${SERIF}" font-size="44" font-weight="700" fill="${INK}">AKSI DONOR DARAH</text>
  <line x1="${1000 - garisJarak - 120}" y1="350" x2="${1000 - garisJarak}" y2="350" stroke="${RED}" stroke-width="1.6"/><line x1="${1000 + garisJarak}" y1="350" x2="${1000 + garisJarak + 120}" y2="350" stroke="${RED}" stroke-width="1.6"/>
  <text x="1000" y="358" text-anchor="middle" font-family="${SERIF}" font-size="28" font-style="italic" fill="${RED}">${esc(ket)}</text>

  <text x="1000" y="410" text-anchor="middle" font-size="25" fill="${INK}">Diberikan Kepada:</text>
  ${nama}
  <text x="1000" y="596" text-anchor="middle" font-size="24" fill="${INK}">Atas kepedulian dan donor darahnya (golongan ${esc(d.golongan)}, ${d.units} kantong)</text>
  <text x="1000" y="630" text-anchor="middle" font-size="24" fill="${INK}">yang telah diselesaikan pada ${esc(d.tanggal)} di ${tempat}.</text>

  <path d="M620 656H1380L1402 684L1380 712H620L598 684Z" fill="url(#banner)" stroke="url(#emas)" stroke-width="3.5"/>
  <text x="1000" y="694" text-anchor="middle" font-family="${SERIF}" font-size="29" font-style="italic" fill="#fff6dc">Satu Langkah Kecil, Bisa Menyelamatkan Nyawa</text>

  ${medali(800, 850, d.donorKe, p.medali, d.bintang)}

  <text x="1170" y="812" text-anchor="middle" font-size="24" fill="${INK}">Bandar Lampung, ${esc(d.tanggal)}</text>
  <line x1="1000" y1="900" x2="1340" y2="900" stroke="${INK}" stroke-width="1.6"/>
  <text x="1170" y="934" text-anchor="middle" font-size="24" font-weight="700" fill="${INK}">Ruang Donor</text>
  <text x="1170" y="960" text-anchor="middle" font-size="17" fill="#6b4a3a">No. ${esc(d.nomor)} · diterbitkan otomatis</text>
</svg>`;
}
