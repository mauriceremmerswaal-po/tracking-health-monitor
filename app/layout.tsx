import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tracking Health Monitor",
  description: "Interne GA4, GTM en Cookiebot monitoring"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Link href="/" className="text-sm font-semibold tracking-wide text-ink">
              Tracking Health Monitor
            </Link>
            <nav className="flex items-center gap-4 text-sm text-slate-700">
              <Link href="/">Overzicht</Link>
              <Link href="/runs">Run-historie</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-5 py-6">{children}</main>
      </body>
    </html>
  );
}
