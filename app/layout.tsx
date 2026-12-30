import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import Nav from "./Nav";
import Memuat from "./Memuat";
import "./globals.css";

const isi = Source_Sans_3({ subsets: ["latin"], variable: "--font-isi" });
const judul = Source_Serif_4({ subsets: ["latin"], variable: "--font-judul" });

export const metadata: Metadata = { title: "SIAKUS" };
export const viewport: Viewport = { themeColor: "#14284b", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${isi.variable} ${judul.variable}`}>
      <body>
        <Suspense fallback={null}>
          <Memuat />
        <Nav />
        </Suspense>
        <Suspense fallback={<p className="p-4">Memuat...</p>}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}