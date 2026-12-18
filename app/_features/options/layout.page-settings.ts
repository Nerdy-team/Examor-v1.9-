import type { Option } from "@/app/_features/core/types";
import { inspectorLayoutPageSettings } from "@/app/_features/inspectors/inspector-layout-page-settings";

// No heading: one row, "Page settings" (paper size, margins, border, header and footer on one screen).
export const layoutPageSettingsOption: Option = {
  id: "option.layout.page-settings",
  order: 5,
  features: [inspectorLayoutPageSettings],
};
