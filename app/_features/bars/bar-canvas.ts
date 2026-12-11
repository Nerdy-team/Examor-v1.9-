import type { Bar } from "@/app/_features/core/types";
import { viewGroup } from "@/app/_features/groups/group-view";
import { mathKeyboardOverlay } from "@/app/_features/overlays/overlay-math-keyboard";
import { floatingTextBarPanel } from "@/app/_features/panels/text-bar";

// Sits over the pages (inside the page area): the floating text bar at the top, the math keyboard, and the Exam | Correction
// switch (drawn beside the zoom, see group-view).
export const canvasBar: Bar = {
  id: "bar.canvas",
  position: "bottom",
  order: 20,
  className: "contents",
  groups: [viewGroup],
  features: [floatingTextBarPanel, mathKeyboardOverlay],
};
