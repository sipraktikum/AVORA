import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Nav from "./Nav";
import "./globals.css";

export const metadata: Metadata = { title: "SIAKUS" };
export const viewport: Viewport = { themeColor: "#4f46e5", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Suspense fallback={null}>
          <Nav />
        </Suspense>
        <Suspense fallback={<p className="p-4">Memuat...</p>}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}