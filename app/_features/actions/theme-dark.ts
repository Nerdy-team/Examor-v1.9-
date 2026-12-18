import type { Feature } from "@/app/_features/core/types";

// File menu (no "Appearance" heading: one switch), light (off, the default) or dark (on). The Modern look is the item under it.
export const themeDarkAction: Feature = {
  id: "action.theme.dark",
  kind: "menu-item",
  label: "Dark mode",
  order: 20,
  separatorBefore: true,
  switch: true,
  checked: (ctx) => ctx.shell.themeMode === "dark",
  run: (ctx) => ctx.shell.setThemeMode(ctx.shell.themeMode === "dark" ? "light" : "dark"),
};
