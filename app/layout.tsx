import type { Metadata } from "next";
import "./globals.css";
import { PERF_LOG_SCRIPT } from "@/app/_lib/perfLog";
import { THEME_BOOT_SCRIPT } from "@/app/_lib/themeBoot";
import OpenedFile from "@/app/_components/OpenedFile";
import LicenceGate from "@/app/_licence/LicenceGate";
import WindowClosing from "@/app/_components/WindowClosing";

export const metadata: Metadata = {
  title: "Nerdy",
  description: "Create clean exam papers in minutes",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PERF_LOG_SCRIPT }} />
      </head>
      <body className="h-full overflow-hidden">
        {/* every page answers the desktop window's close (app/_lib/windowClosing.ts) */}
        <WindowClosing />
        {/* the licence: in the desktop app, nothing opens without a valid key (app/_licence) */}
        <LicenceGate>
          {/* a .nerdy file double-clicked in Windows (app/_lib/openedFile.ts): once the licence lets the app work */}
          <OpenedFile />
          {children}
        </LicenceGate>
      </body>
    </html>
  );
}
