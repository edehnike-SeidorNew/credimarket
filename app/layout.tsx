import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AplicarPaleta, SCRIPT_PALETA } from "@/components/configuracion/AplicarPaleta";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Credimarket Financiero — Gestión de préstamos",
  description: "Legajos, contratos, cotizador y cobranzas de Credimarket Financiero",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="paleta-guardada" strategy="beforeInteractive">
          {SCRIPT_PALETA}
        </Script>
        <AplicarPaleta />
        {children}
      </body>
    </html>
  );
}
