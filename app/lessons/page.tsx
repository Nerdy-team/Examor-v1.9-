import type { Metadata } from "next";
import { Amiri, Cairo, Cormorant_Garamond, Nunito } from "next/font/google";
import LessonsClient from "../_lessons/LessonsClient";

// Examor Labs · Video lessons: open /lessons. Its code is all in app/_lessons (it imports nothing of exam making or the other labs).

// Served with the app (downloaded at build time, so the desktop app needs no internet): Cormorant for the lessons' titles and cards,
// Amiri for Arabic, Nunito for the player's buttons, Cairo for Arabic captions and labels (a bold sans that reads at a glance).
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-ls-serif", display: "swap" });
const arabic = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-ls-arabic", display: "swap" });
const ui = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-ls-ui", display: "swap" });
const arabicUi = Cairo({ subsets: ["arabic"], weight: ["600", "700", "800"], variable: "--font-ls-arabic-ui", display: "swap" });

export const metadata: Metadata = {
  title: "Nerdy Labs · Video lessons",
  description: "Animated lessons with checkpoints",
};

export default function LessonsPage() {
  return (
    <div className={`${serif.variable} ${arabic.variable} ${ui.variable} ${arabicUi.variable} h-full`}>
      <LessonsClient />
    </div>
  );
}
