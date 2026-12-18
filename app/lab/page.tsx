import type { Metadata } from "next";
import { Inter } from "next/font/google";
import LabClient from "../_lab/LabClient";

// Examor Lab, preview page: open /lab. It lives apart from exam making (its code is all in app/_lab).
// The interface's font where the system has no San Francisco (Apple's look, like the electricity Lab).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Nerdy Lab",
  description: "Build a physics experiment, run it, and watch its data",
};

export default function LabPage() {
  return (
    <div className={`${inter.variable} h-full`}>
      <LabClient />
    </div>
  );
}
