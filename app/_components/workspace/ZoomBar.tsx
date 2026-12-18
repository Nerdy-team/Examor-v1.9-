"use client";

import { ZoomIn, ZoomOut } from "lucide-react";
import { useT } from "@/app/_lib/uiLang";
import { ZOOM_MAX, ZOOM_MIN, clampZoom, type FitMode } from "@/app/_lib/useZoom";

interface Props {
  zoom: number;
  fitMode: FitMode;
  showGuides: boolean;
  onZoom: (z: number) => void;
  onFitPage: () => void;
  onFitWidth: () => void;
  onToggleGuides: () => void;
  /** What the worksheet's bottom row needs with this bar folded, in px: it opens only into what is left of the row's width */
  reserved: number;
}

// The zoom under the page (bottom-right), kept small: a magnifier with − to make the page smaller, the size, a magnifier with + to make it
// bigger (Ctrl − / Ctrl + / Ctrl 0 still work). Each button says what it does in its tooltip and to a screen reader. No guides button here.
export default function ZoomBar({ zoom, onZoom }: Props) {
  const t = useT();
  const percent = Math.round(zoom * 100);
  const btn =
    "grid size-9 place-items-center rounded-[10px] text-ink transition-colors outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent active:scale-95 disabled:pointer-events-none disabled:opacity-40";
  const smaller = `${t("Smaller")} (Ctrl −)`;
  const bigger = `${t("Bigger")} (Ctrl +)`;
  return (
    <div className="floating-bar-shadow ui-glass pointer-events-auto flex items-center gap-0.5 rounded-[14px] border border-line p-1" data-testid="zoom-bar">
      <button type="button" className={btn} onClick={() => onZoom(clampZoom(zoom / 1.2))} disabled={zoom <= ZOOM_MIN + 1e-6} title={smaller} aria-label={t("Smaller")}>
        <ZoomOut size={18} strokeWidth={1.8} aria-hidden />
      </button>
      <span className="w-11 text-center text-[13px] font-semibold tabular-nums text-muted" aria-live="polite">
        {percent}%
      </span>
      <button type="button" className={btn} onClick={() => onZoom(clampZoom(zoom * 1.2))} disabled={zoom >= ZOOM_MAX - 1e-6} title={bigger} aria-label={t("Bigger")}>
        <ZoomIn size={18} strokeWidth={1.8} aria-hidden />
      </button>
    </div>
  );
}
