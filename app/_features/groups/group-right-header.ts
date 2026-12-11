import type { Group } from "@/app/_features/core/types";
import { rightHeaderPanel } from "@/app/_features/panels/right-header";

export const rightHeaderGroup: Group = {
  id: "group.right-header",
  order: 10,
  features: [rightHeaderPanel],
};
