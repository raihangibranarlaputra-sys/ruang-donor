import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "BloodConnect — Satu Langkah Kecil, Bisa Menyelamatkan Nyawa", template: "%s · BloodConnect" },
  description: "Temukan pendonor darah di sekitar kamu atau daftarkan diri untuk membantu sesama.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
