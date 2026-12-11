import type { Feature } from "@/app/_features/core/types";
import { PointsButton } from "@/app/_features/rail/TopSettings";

// Top bar: the full mark and "Hide the points on the paper", set in a small bar under the button.
export const pointsButtonPanel: Feature = {
  id: "panel.points-button",
  kind: "panel",
  label: "Points",
  render: ({ ctx }) => <PointsButton ctx={ctx} />,
};
