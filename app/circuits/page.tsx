import type { Metadata } from "next";
import CircuitsClient from "../_circuits/CircuitsClient";

export const metadata: Metadata = {
  title: "Nerdy Lab · 2D circuits",
  description: "Draw a circuit diagram, then build it on the 3D bench",
};

// Labs → Electricity → 2D circuits: the exam app's Circuit Studio as a page of its own, with "Convert to 3D" (app/_circuits).
export default function CircuitsPage() {
  return <CircuitsClient />;
}
