import { Settings2 } from "lucide-react";
import type { Feature } from "@/app/_features/core/types";
import PageSettingsInspector from "./page-settings/PageSettingsInspector";

// Page → Page settings: one row for the paper size, margins, page border and header and footer, all on one screen in the right panel.
export const inspectorLayoutPageSettings: Feature = {
  id: "inspector.layout.page-settings",
  kind: "panel",
  target: "inspector",
  order: 10,
  label: "Page settings",
  icon: <Settings2 size={18} strokeWidth={1.7} />,
  renderInspector: ({ ctx }) => <PageSettingsInspector ctx={ctx} />,
};
