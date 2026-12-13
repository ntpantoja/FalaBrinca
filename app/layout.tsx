import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "../components/pwa-register";
import { brand } from "../lib/brand";
export const metadata: Metadata = {
  title: "FalaBrinca • Uma aventura de palavras",
  description:
    "Brincadeiras educativas de linguagem para crianças de 3 a 5 anos, com acompanhamento de um adulto.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "FalaBrinca" },
  icons: {
    icon: [
      { url: brand.favicon32, sizes: "32x32", type: "image/png" },
      { url: brand.favicon64, sizes: "64x64", type: "image/png" },
      { url: brand.icon192, sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: brand.appleTouchIcon, sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "FalaBrinca • Uma aventura de palavras",
    description:
      "Brincadeiras educativas de linguagem para crianças de 3 a 5 anos, com acompanhamento de um adulto.",
    type: "website",
    locale: "pt_BR",
    images: [{ url: brand.ogImage, width: 1200, height: 630, alt: "FalaBrinca" }],
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: brand.pink,
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
