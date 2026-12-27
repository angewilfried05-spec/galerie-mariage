import type { Metadata } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wilfried & Dolores — Mariage traditionnel",
  description:
    "Galerie privée du mariage traditionnel de Wilfried et Dolores — 15 août 2026, Soungassi (Dimbokro).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${playfair.variable} ${jost.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
