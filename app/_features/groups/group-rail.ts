import type { Group } from "@/app/_features/core/types";
import { railNavPanel } from "@/app/_features/panels/rail-nav";

export const railGroup: Group = {
  id: "group.rail",
  order: 10,
  features: [railNavPanel],
};
