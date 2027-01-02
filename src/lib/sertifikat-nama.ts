import path from "node:path";
import sharp from "sharp";

// Nama pada sertifikat ditulis dengan font tulisan tangan (Great Vibes, lisensi SIL OFL, berkas ada di assets/fonts).
// Dirender jadi gambar transparan supaya hasilnya sama di semua komputer, tidak bergantung pada font yang terpasang.

export type NamaGambar = { uri: string; width: number; height: number };

/** Hindari karakter yang bermakna khusus di markup teks Pango. */
const pango = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

/** Render nama jadi PNG transparan. Mengembalikan null bila font gagal dimuat (pemanggil memakai teks biasa sebagai cadangan). */
export async function renderNama(nama: string, warna: string): Promise<NamaGambar | null> {
  try {
    const png = await sharp({
      text: {
        text: `<span foreground="${warna}">${pango(nama)}</span>`,
        font: "Great Vibes 120",
        fontfile: path.join(process.cwd(), "assets", "fonts", "GreatVibes-Regular.ttf"),
        rgba: true,
        wrap: "none",
      },
    }).png().toBuffer();
    const trimmed = await sharp(png).trim().png().toBuffer({ resolveWithObject: true });
    const { width, height } = trimmed.info;
    if (!width || !height) return null;
    return { uri: `data:image/png;base64,${trimmed.data.toString("base64")}`, width, height };
  } catch {
    return null;
  }
}
