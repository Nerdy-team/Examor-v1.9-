import type { Bar } from "@/app/_features/core/types";
import { viewGroup } from "@/app/_features/groups/group-view";
import { mathKeyboardOverlay } from "@/app/_features/overlays/overlay-math-keyboard";

// Sits over the pages (inside the page area): the math keyboard, and the Exam | Answer key switch (drawn beside the zoom, see
// group-view). No text bar at the top: the bar over the text being typed has the same buttons.
export const canvasBar: Bar = {
  id: "bar.canvas",
  position: "bottom",
  order: 20,
  className: "contents",
  groups: [viewGroup],
  features: [mathKeyboardOverlay],
};
