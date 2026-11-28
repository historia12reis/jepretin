import type { Metadata, Viewport } from "next";
import {
  Baloo_2,
  Bebas_Neue,
  Dancing_Script,
  Fredoka,
  Nunito,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

// Font tematik untuk judul frame (dipakai juga oleh Canvas saat compositing)
const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"] });
const dancing = Dancing_Script({ subsets: ["latin"], weight: ["600", "700"] });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600", "700", "800"] });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: ["400"] });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Jepretin — Photo Booth Online Gratis, Tanpa Login",
  description:
    "Jepretin adalah bilik foto online gratis tanpa login: pilih frame karnaval, filter, hitung mundur, lalu unduh atau cetak strip fotomu. Semua diproses di browser, foto tidak diunggah ke server.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${baloo.variable} ${nunito.variable} ${fredoka.className} ${dancing.className} ${playfair.className} ${bebas.className}`}
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
