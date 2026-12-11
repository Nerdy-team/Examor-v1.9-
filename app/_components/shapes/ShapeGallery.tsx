"use client";

import { ChevronDown, Image as ImageIcon, Shapes } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Popover } from "@/app/_features/inspectors/format/ribbonUi";
import { SHAPE_CATEGORIES, localExtent, paintFill, resolveStyle, shapeDef, shapeParts, shapesIn, type ShapeStyle } from "@/app/_lib/shapes";
import { useT } from "@/app/_lib/uiLang";
import { rememberShape, useRecentShapes } from "./recentShapes";

// (neutral pictures: the accent is kept for what is selected)
const PREVIEW_FILL = "#e8e8e8";
const PREVIEW_STROKE = "#1e1e1e";

// A small picture of a shape (a button of the gallery, the name of the shape in a panel).
export function ShapeThumb({ shape, size = 28, style }: { shape: string; size?: number; style?: Partial<ShapeStyle> }) {
  const def = shapeDef(shape);
  const [bw, bh] = def.size ?? [120, 90];
  // the picture is drawn in a box about 24 px across, whatever its proportions
  const k = 24 / Math.max(bw, bh, 1);
  const w = def.line ? Math.max(bw * k, 0) : Math.max(bw * k, 6);
  const h = def.line ? Math.max(bh * k, 0) : Math.max(bh * k, 6);
  const s: ShapeStyle = { shape, fill: PREVIEW_FILL, stroke: PREVIEW_STROKE, strokeWidth: 1.4, ...style };
  const e = localExtent(s, w, h);
  const pad = 2.5;
  const vw = e.maxX - e.minX + 2 * pad;
  const vh = e.maxY - e.minY + 2 * pad;
  const { stroke, strokeWidth } = resolveStyle(s);
  return (
    <svg width={size} height={size} viewBox={`${e.minX - pad} ${e.minY - pad} ${vw} ${vh}`} aria-hidden="true">
      {shapeParts(s, w, h).map((p, i) => (
        <path key={i} d={p.d} fill={paintFill(p.paint, s) ?? "none"} stroke={stroke ?? "none"} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  );
}

function Tile({ shape, selected, onPick }: { shape: string; selected?: boolean; onPick: (shape: string) => void }) {
  const t = useT();
  const label = t(shapeDef(shape).label);
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={selected}
      data-shape={shape}
      onClick={() => onPick(shape)}
      className={`grid size-9 place-items-center rounded text-ink ${selected ? "bg-accent-soft" : "hover:bg-hover"}`}
    >
      <ShapeThumb shape={shape} size={26} />
    </button>
  );
}

/**
 * The gallery of shapes, like PowerPoint's: the ones used lately first, then each category with its shapes. A click on one
 * hands it to `onPick` (and remembers it); what is done with it (draw it on the page, in the Studio) is up to the caller.
 */
// `query`: only the shapes whose name (English or translated) or category holds it, and no recent row.
export function ShapeGallery({ onPick, current, query = "" }: { onPick: (shape: string) => void; current?: string | null; query?: string }) {
  const t = useT();
  const recent = useRecentShapes();
  const q = query.trim().toLowerCase();
  const hit = (label: string, category: string) => !q || [label, t(label), category, t(category)].some((s) => s.toLowerCase().includes(q));
  const categories = SHAPE_CATEGORIES.map((category) => ({ category, shapes: shapesIn(category).filter((s) => hit(s.label, category)) })).filter((c) => c.shapes.length);
  const pick = useCallback(
    (shape: string) => {
      rememberShape(shape);
      onPick(shape);
    },
    [onPick],
  );
  return (
    <div data-testid="shape-gallery" className="flex flex-col gap-2">
      {!q && recent.length > 0 && (
        <section data-testid="shape-gallery-recent">
          <h4 className="px-1 pb-1 text-xs font-medium text-muted">{t("Recently used shapes")}</h4>
          <div className="flex flex-wrap gap-0.5">
            {recent.map((id) => (
              <Tile key={id} shape={id} selected={id === current} onPick={pick} />
            ))}
          </div>
        </section>
      )}
      {q && !categories.length && <p className="px-1 text-xs text-faint">{t("Nothing matches “{q}”.", { q: query.trim() })}</p>}
      {categories.map(({ category, shapes }) => (
        <section key={category} data-category={category}>
          <h4 className="px-1 pb-1 text-xs font-medium text-muted">{t(category)}</h4>
          <div className="flex flex-wrap gap-0.5">
            {shapes.map((s) => (
              <Tile key={s.id} shape={s.id} selected={s.id === current} onPick={pick} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * A button that opens the gallery under it (the Studios' toolbars). `icon`: a small square button for a ribbon, not a wide one.
 * `onPickImage` puts an "Image from this computer…" entry above the gallery (the Table Studio), and `label` names the button (default: Shapes).
 */
export function ShapesMenuButton({ onPick, onPickImage, label, active, current, testId = "shapes-menu", variant = "wide" }: { onPick: (shape: string) => void; onPickImage?: () => void; label?: string; active?: boolean; current?: string | null; testId?: string; variant?: "wide" | "icon" | "row" }) {
  const t = useT();
  const name = label ?? t("Shapes");
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div ref={anchor} className={variant === "icon" ? "relative inline-flex" : "relative"}>
      {variant === "icon" ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-pressed={active}
          aria-label={name}
          data-testid={testId}
          title={name}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((o) => !o)}
          className={`inline-flex h-7 flex-none items-center gap-0.5 rounded px-1.5 ${active || open ? "bg-accent-soft text-accent-strong" : "text-ink hover:bg-hover"}`}
        >
          <Shapes size={15} />
          <ChevronDown size={11} className="text-muted" />
        </button>
      ) : (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-pressed={active}
        data-testid={testId}
        title={name}
        onClick={() => setOpen((o) => !o)}
        className={
          variant === "row"
            ? `flex h-11 w-full items-center gap-2.5 rounded-xl px-3.5 text-[13px] font-medium tracking-[-0.01em] transition-[transform,background-color,box-shadow] duration-100 ease-out outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.98] ${active || open ? "bg-white text-accent-strong shadow-[0_0_0_2px_var(--color-accent,#0071e3),0_4px_14px_rgba(0,113,227,0.15)]" : "bg-subtle text-ink hover:bg-hover"}`
            : `flex h-8 w-full items-center gap-2 rounded border px-2 text-xs ${active ? "border-accent bg-accent-soft font-medium text-accent-strong" : "border-line bg-white text-ink hover:bg-hover"}`
        }
      >
        <Shapes size={variant === "row" ? 16 : 14} />
        <span className="flex-1 text-start">{name}</span>
        <ChevronDown size={14} className="text-muted" />
      </button>
      )}
      {open && (
        <Popover anchor={anchor} onClose={close} width={300}>
          <div className="p-1.5">
            {onPickImage && (
              <button
                type="button"
                data-testid={`${testId}-image`}
                onClick={() => {
                  close();
                  onPickImage();
                }}
                className="mb-2 flex w-full items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1.5 text-sm text-ink transition-colors hover:border-accent hover:bg-accent-soft"
              >
                <ImageIcon size={15} />
                {t("Image from this computer…")}
              </button>
            )}
            <ShapeGallery
              current={current}
              onPick={(shape) => {
                close();
                onPick(shape);
              }}
            />
          </div>
        </Popover>
      )}
    </div>
  );
}
