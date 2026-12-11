import type { Group } from "@/app/_features/core/types";
import { saveButtonPanel } from "@/app/_features/panels/save-button";

export const saveGroup: Group = {
  id: "group.save",
  order: 15,
  className: "flex shrink-0 items-center",
  features: [saveButtonPanel],
};
