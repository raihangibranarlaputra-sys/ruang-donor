import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Ruang Donor — Satu Langkah Kecil, Bisa Menyelamatkan Nyawa", template: "%s · Ruang Donor" },
  description: "Bantu sesama lewat donor darah: daftar jadi pendonor, ikuti kegiatan donor, atau ajukan permintaan darah.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
