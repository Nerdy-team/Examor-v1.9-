import type { Bar } from "@/app/_features/core/types";
import { canvasBar } from "./bars/bar-canvas";
import { leftPanelBar } from "./bars/bar-left-panel";
import { overlayBar } from "./bars/bar-overlays";
import { railBar } from "./bars/bar-rail";
import { rightPanelBar } from "./bars/bar-right-panel";
import { topBar } from "./bars/bar-top";

// The whole screen. The only file that knows every bar.
export const appLayout: Bar[] = [topBar, railBar, leftPanelBar, canvasBar, rightPanelBar, overlayBar];
