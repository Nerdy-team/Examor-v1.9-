import { Palette } from "lucide-react";
import type { Section } from "@/app/_features/core/types";
import { layoutHeaderFooterOption } from "@/app/_features/options/layout.header-footer";
import { layoutMarginsOption } from "@/app/_features/options/layout.margins";
import { layoutPageBorderOption } from "@/app/_features/options/layout.page-border";
import { layoutPageFormatOption } from "@/app/_features/options/layout.page-format";
import { layoutPageSettingsOption } from "@/app/_features/options/layout.page-settings";

export const layoutSection: Section = {
  id: "section.layout",
  order: 40,
  label: (t) => t("Page design"),
  icon: <Palette size={18} strokeWidth={1.7} />,
  // (Page settings first: the Page panel shows it alone; the four others stay findable for the inspectors they open)
  options: [layoutPageSettingsOption, layoutPageFormatOption, layoutMarginsOption, layoutPageBorderOption, layoutHeaderFooterOption],
};
