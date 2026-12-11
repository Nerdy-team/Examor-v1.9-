import type { Feature } from "@/app/_features/core/types";
import RightHeader from "@/app/_features/rail/RightHeader";

// The tabs of the right panel (Templates, Properties) and its Close button.
export const rightHeaderPanel: Feature = {
  id: "panel.right-header",
  kind: "panel",
  label: "Right panel tabs",
  render: ({ ctx }) => <RightHeader ctx={ctx} />,
};
