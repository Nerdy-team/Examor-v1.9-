import type { Metadata } from "next";
import ChemistryClient from "../../_chemistry/ChemistryClient";
import { chemistryFonts } from "../fonts";

// Examor Lab · Chemistry, the 3D lab: open /chemistry/3d. The same code as the 2D lab (app/_chemistry), with the bench in 3D.

export const metadata: Metadata = {
  title: "Nerdy Lab · Chemistry 3D",
  description: "A chemistry lab bench in 3D: build an experiment, run it, measure it",
};

export default function Chemistry3dPage() {
  return (
    <div className={`${chemistryFonts} h-full`}>
      <ChemistryClient mode="3d" />
    </div>
  );
}
