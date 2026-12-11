import type { Feature } from "@/app/_features/core/types";

export const brandLogoPanel: Feature = {
  id: "panel.brand.logo",
  kind: "panel",
  label: "Exam Builder",
  render: () => <div className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-accent text-[13px] font-bold text-white">E</div>,
};
