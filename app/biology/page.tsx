import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import BiologyClient from "../_biology/BiologyClient";

// Examor Lab · Biology (3D): open /biology. Its code is all in app/_biology and imports nothing from exam making or the
// other Labs.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Inter has no Arabic letters: they come from Noto Sans Arabic (downloaded at build time, served with the app)
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600", "700"], variable: "--font-arabic", display: "swap" });

export const metadata: Metadata = {
  title: "Nerdy Lab · Biology",
  description: "Life processes live in 3D, from the cell down to the molecules",
};

export default function BiologyPage() {
  return (
    <div className={`${inter.variable} ${arabic.variable} h-full`}>
      <BiologyClient />
    </div>
  );
}
