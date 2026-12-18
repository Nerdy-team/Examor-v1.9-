import type { Metadata } from "next";
import "./globals.css";
import { PERF_LOG_SCRIPT } from "@/app/_lib/perfLog";
import { THEME_BOOT_SCRIPT } from "@/app/_lib/themeBoot";
import LicenceGate from "@/app/_licence/LicenceGate";

export const metadata: Metadata = {
  title: "Exam Builder",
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
        {/* the licence: in the desktop app, nothing opens without a valid key (app/_licence) */}
        <LicenceGate>{children}</LicenceGate>
      </body>
    </html>
  );
}
