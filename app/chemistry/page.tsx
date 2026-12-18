import type { Metadata } from "next";
import ChemistryClient from "../_chemistry/ChemistryClient";
import { chemistryFonts } from "./fonts";

// Examor Lab · Chemistry, the 2D lab (the bench as diagrams, in the Flat / Hand-drawn / Exam looks): open /chemistry. The
// 3D lab is /chemistry/3d; both are the same code (app/_chemistry), only the bench differs. It lives apart from exam making
// and from the physics Lab (its code imports nothing from them).

export const metadata: Metadata = {
  title: "Nerdy Lab · Chemistry 2D",
  description: "A chemistry lab bench drawn as diagrams: build an experiment, run it, measure it",
};

export default function ChemistryPage() {
  return (
    <div className={`${chemistryFonts} h-full`}>
      <ChemistryClient mode="2d" />
    </div>
  );
}
