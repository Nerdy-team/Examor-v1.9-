import { useSyncExternalStore } from "react";
import { PALETTE_KEY, THEME_KEY } from "./themeBoot";

// The look of the app: light, dark, the system's, or Modern (a dark look of its own, "Midnight Rose": plum, rose and coral, with soft light on the desk). Kept in the browser (not in the exam: it is the person's, like the app language).
// `data-theme` on <html> carries the result; app/layout.tsx sets it before the first paint so the page never flashes the other look.
// The pages themselves (the paper) are white in both.
export type ThemeMode = "light" | "dark" | "system" | "modern";

const isMode = (v: unknown): v is ThemeMode => v === "light" || v === "dark" || v === "system" || v === "modern";

export function loadThemeMode(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY);
    // (light by default; "Match the system" is no longer offered, so a saved "system" is light too)
    return isMode(v) && v !== "system" ? v : "light";
  } catch {
    return "light";
  }
}

const prefersDark = () => typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
// (Modern is dark underneath: everything made for the dark look — white paper, light ink in the little pictures — holds for it too)
export const resolveTheme = (mode: ThemeMode): "light" | "dark" => (mode === "system" ? (prefersDark() ? "dark" : "light") : mode === "modern" ? "dark" : mode);

/** Puts the look on the page */
export function applyTheme(mode: ThemeMode = loadThemeMode()) {
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(mode);
  root.dataset.themeMode = mode;
  // (its own colours: globals.css, `[data-skin="modern"]`, one set per palette: `[data-palette]`)
  if (mode === "modern") {
    root.dataset.skin = "modern";
    root.dataset.palette = loadPalette();
  } else {
    delete root.dataset.skin;
    delete root.dataset.palette;
  }
}

const listeners = new Set<() => void>();
export function saveThemeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* (private window: the look still changes, for this visit) */
  }
  document.documentElement.dataset.themeMode = mode;
  applyTheme(mode);
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // (the system's own look changes while the mode is "system")
  const mq = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
  const follow = () => {
    if (loadThemeMode() === "system") {
      applyTheme("system");
      onChange();
    }
  };
  mq?.addEventListener("change", follow);
  return () => {
    listeners.delete(onChange);
    mq?.removeEventListener("change", follow);
  };
}

// ---- the palettes of the Modern look ----
// Each is made from the six colours of a reference card (darkest first). Its name is shown in the picker (File → Appearance → Modern).
export type ModernPalette = "rose" | "teal" | "night";
export const MODERN_PALETTES: { id: ModernPalette; name: string; swatches: string[] }[] = [
  { id: "rose", name: "Midnight Rose", swatches: ["#140B0F", "#3A1230", "#782D5B", "#C85C8E", "#F6DCE4", "#FF8A5B"] },
  { id: "teal", name: "Deep Teal", swatches: ["#0A0F14", "#0F3D3E", "#2E6F73", "#7FB3B8", "#EADCC8", "#C6601F"] },
  { id: "night", name: "Night Blue", swatches: ["#000A14", "#001A2E", "#0D3A62", "#1473E6", "#31A8FF", "#E2F1FF"] },
];
const isPalette = (v: unknown): v is ModernPalette => MODERN_PALETTES.some((p) => p.id === v);

export function loadPalette(): ModernPalette {
  try {
    const v = localStorage.getItem(PALETTE_KEY);
    return isPalette(v) ? v : "rose";
  } catch {
    return "rose";
  }
}

/** Chooses a palette and puts the Modern look on with it */
export function savePalette(palette: ModernPalette) {
  try {
    localStorage.setItem(PALETTE_KEY, palette);
  } catch {
    /* (private window: for this visit) */
  }
  saveThemeMode("modern");
}

export function usePalette(): ModernPalette {
  return useSyncExternalStore(subscribe, loadPalette, () => "rose" as ModernPalette);
}

// The picker of palettes: opened by File → Appearance → Modern, drawn by the overlay (overlays/overlay-modern-picker.tsx)
let pickerOpen = false;
const pickerListeners = new Set<() => void>();
export function setModernPicker(open: boolean) {
  pickerOpen = open;
  pickerListeners.forEach((l) => l());
}
export function useModernPicker(): boolean {
  return useSyncExternalStore(
    (l) => {
      pickerListeners.add(l);
      return () => pickerListeners.delete(l);
    },
    () => pickerOpen,
    () => false,
  );
}

/** The mode in use, and how to change it */
export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const mode = useSyncExternalStore(subscribe, loadThemeMode, () => "system" as ThemeMode);
  return [mode, saveThemeMode];
}
