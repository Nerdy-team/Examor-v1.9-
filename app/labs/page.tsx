import type { Metadata } from "next";
import LabsHub from "../_home/LabsHub";

export const metadata: Metadata = {
  title: "Nerdy Labs",
  description: "Live simulations and educational videos",
};

// The Labs hub: every lab, grouped by subject (app/_home/LabsHub.tsx).
export default function LabsPage() {
  return <LabsHub />;
}
