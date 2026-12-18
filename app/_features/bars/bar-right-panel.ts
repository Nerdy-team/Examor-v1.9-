import type { Bar } from "@/app/_features/core/types";
import { activeInspectorGroup } from "@/app/_features/groups/group-active-inspector";
import { propertiesGroup } from "@/app/_features/groups/group-properties";
import { rightHeaderGroup } from "@/app/_features/groups/group-right-header";
import { templatesGroup } from "@/app/_features/groups/group-templates";

// The right panel: hidden until a feature (Templates) or a block (Properties) is chosen; closed only by its Close button or Ctrl+].
export const rightPanelBar: Bar = {
  id: "bar.right-panel",
  position: "right",
  order: 30,
  collapse: {
    width: 320, // (wide enough for the names of the designs and sizes not to be cut)
    minWidth: 240,
    maxWidth: 640,
    label: "Properties panel",
    hide: "Hide properties panel",
    show: "Show properties panel",
    hotkey: "Ctrl+]",
    closedWidth: 0,
    edgeTab: false,
  },
  className: "flex flex-col",
  groups: [rightHeaderGroup, templatesGroup, activeInspectorGroup, propertiesGroup],
};
