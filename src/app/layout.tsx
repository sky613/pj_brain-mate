import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Settings } from "lucide-react";
import type { ReactNode } from "react";
import { Navigation } from "@/components/navigation";
import { StoragePersistence } from "@/components/storage-persistence";
import "./globals.css";

export const metadata: Metadata = { title: "Brain Mate", description: "지금 할 수 있는 작은 행동부터." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="app-shell">
          <StoragePersistence />
          <header className="app-header">
            <p>Brain Mate</p>
            <Link href="/settings" aria-label="설정" className="grid size-11 place-items-center rounded-xl">
              <Settings size={21} aria-hidden />
            </Link>
          </header>
          <main className="app-main" id="main">{children}</main>
          <Navigation />
        </div>
      </body>
    </html>
  );
}
