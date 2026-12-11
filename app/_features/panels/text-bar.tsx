import type { Feature } from "@/app/_features/core/types";
import FloatingTextBar from "@/app/_features/rail/FloatingTextBar";

// The text bar floating over the top of the page area (font, size, alignment, bold / italic / underline).
export const floatingTextBarPanel: Feature = {
  id: "panel.floating-text-bar",
  kind: "panel",
  label: "Text",
  render: ({ ctx }) => <FloatingTextBar ctx={ctx} />,
};
