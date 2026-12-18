import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic, Nunito } from "next/font/google";
import ElectricityClient from "../_electricity/ElectricityClient";

// Examor Lab · Electricity (3D prototype): open /electricity. Its code is all in app/_electricity and imports nothing
// from exam making or the other Labs.
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito", display: "swap" });
// the interface's font where the system has no San Francisco (Nunito stays for the labels printed on the 3D parts)
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Nunito has no Arabic letters: they come from Noto Sans Arabic (downloaded at build time, served with the app)
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600", "700", "800"], variable: "--font-arabic", display: "swap" });

export const metadata: Metadata = {
  title: "Nerdy Lab · Electricity",
  description: "Build circuits on a 3D bench",
};

export default function ElectricityPage() {
  return (
    <div className={`${nunito.variable} ${inter.variable} ${arabic.variable} h-full`}>
      <ElectricityClient />
    </div>
  );
}
