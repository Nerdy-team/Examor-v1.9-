import type { Feature } from "@/app/_features/core/types";
import LeftDock from "@/app/_features/rail/LeftDock";

// The left panel: what the rail item chosen holds (rail/items.tsx).
export const leftDockPanel: Feature = {
  id: "panel.left-dock",
  kind: "panel",
  label: "Tools panel",
  render: ({ ctx }) => <LeftDock ctx={ctx} />,
};
