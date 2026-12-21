import type { Feature } from "@/app/_features/core/types";

export const brandLogoPanel: Feature = {
  id: "panel.brand.logo",
  kind: "panel",
  label: "Nerdy",
  // Nerdy's cat, the same picture as the app's icon and the start screen's mark (public/brand/nerdy-cat.png).
  render: () => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/nerdy-cat.png" width={28} height={28} alt="Nerdy" draggable={false} className="size-7 shrink-0 rounded-[8px]" />
  ),
};
