import type { Feature } from "@/app/_features/core/types";
import RailNav from "@/app/_features/rail/RailNav";

// The far-left rail (Fields, Content, Shapes, Page, Lab, Library): each item opens its panel on the left.
export const railNavPanel: Feature = {
  id: "panel.rail-nav",
  kind: "panel",
  label: "Tools",
  render: ({ ctx }) => <RailNav ctx={ctx} />,
};
