import type { Feature } from "@/app/_features/core/types";
import TemplatesView from "@/app/_features/rail/TemplatesView";

// The Templates tab: the models of the feature chosen in the left panel.
export const templatesPanel: Feature = {
  id: "panel.templates",
  kind: "panel",
  label: "Templates",
  render: ({ ctx }) => <TemplatesView ctx={ctx} />,
};
