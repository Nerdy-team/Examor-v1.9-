import type { Feature } from "@/app/_features/core/types";

// File → Find and replace (it has no rail item of its own any more; Ctrl+F opens it too).
export const fileFindAction: Feature = {
  id: "action.file.find",
  kind: "menu-item",
  label: "Find and replace…",
  hotkey: "Ctrl+F",
  order: 2.5,
  run: (ctx) => ctx.openInspector("inspector.home.find"),
};
