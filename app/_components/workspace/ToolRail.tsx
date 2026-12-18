"use client";

import { Check, ChevronDown, Circle, Keyboard, Minus, MoveUpRight, Shapes as ShapesIcon, Square, Star, Triangle, Type } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { EraserTool } from "@/app/_lib/ink/useEraserTool";
import type { InkTools } from "@/app/_lib/ink/useInkTools";
import { useT } from "@/app/_lib/uiLang";
import DrawTools from "./DrawTools";
import EraserTools from "./EraserTools";

// "select" = click to select and drag blocks. "text" = like the T tool in Photoshop:
// click a text to type in it, or click empty paper to write a new text there.
// "textbox" = drag on a page to draw a text box (Insert → Text box); back to "select" once drawn.
// "shape" = drag on a page to draw a shape: the one of the Shapes button of this bar, or the one chosen in Insert → Shapes.
// "draw" = the brush, pencil or highlighter of the Draw button: a drag on a page draws a stroke (it stays in hand: a drawing is many).
// "eraser" = a drag on a page rubs out the parts of the drawings it goes over, or (the stroke eraser) whole drawings and shapes. The
// other blocks stay: they are deleted as blocks.
// "stamp" = a click on a page of the correction sheet puts the sticker in hand there (it stays in hand: a barème is many marks).
// "table" = the table tools (Insert → Draw a table, and the floating bar of a selected table): draw a table and its lines, rub lines out,
// select cells, color cells (workspace/TableDrawLayer). While they are in hand their bar takes the place of this one. They stay in hand until
// its Close button or Esc.
export type CanvasTool = "select" | "text" | "textbox" | "shape" | "draw" | "eraser" | "stamp" | "table";

// The shapes of the Shapes button's menu, like Figma's (the whole gallery is in Insert → Shapes). `key` = its shortcut (Editor).
export const QUICK_SHAPES: { id: string; label: string; key: string; Icon: typeof Square }[] = [
  { id: "rect", label: "Rectangle", key: "R", Icon: Square },
  { id: "line", label: "Line", key: "L", Icon: Minus },
  { id: "arrow", label: "Arrow", key: "Shift+L", Icon: MoveUpRight },
  { id: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { id: "triangle", label: "Triangle", key: "", Icon: Triangle },
  { id: "star5", label: "Star", key: "", Icon: Star },
];

/** The arrow of the Select tool */
export function SelectIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M3 1.5l9.5 7.2-4.3.6 2.6 4.9-1.9 1-2.6-5-3.3 3z" />
    </svg>
  );
}

// 32px buttons with a 16px icon (ui-icon); the tool in use is filled with the accent, as in Figma's toolbar.
const toolBtn = (on: boolean) =>
  `ui-icon grid size-8 place-items-center rounded-[9px] transition outline-none active:scale-90 focus-visible:ring-2 focus-visible:ring-accent ${on ? "bg-accent text-white shadow-[0_1px_3px_rgb(0_113_227/0.35)]" : "text-ink hover:bg-hover"}`;

// The floating toolbar in the middle at the bottom of the worksheet, the size and shape of the table tools' bar: Select, Shapes (its arrow
// opens the menu of shapes), Text box. After a line, the math keyboard: it is not a tool (the tool stays as it is), it shows / hides the keyboard that
// types in the text being written.
export default function ToolRail({ tool, onChange, shape, onPickShape, onMoreShapes, ink, eraser, keyboardOpen, onToggleKeyboard }: {
  tool: CanvasTool;
  onChange: (tool: CanvasTool) => void;
  /** The shape the Shapes tool draws (null: none chosen yet) */
  shape: string | null;
  onPickShape: (shape: string) => void;
  /** "More shapes…" at the end of the menu: the whole gallery opens in the left panel */
  onMoreShapes: () => void;
  /** The Draw button's tools (brush, pencil, highlighter) and how each draws */
  ink: InkTools;
  /** The Eraser button's way of rubbing and size */
  eraser: EraserTool;
  keyboardOpen: boolean;
  onToggleKeyboard: () => void;
}) {
  const t = useT();
  const keyboardText = keyboardOpen ? t("Hide math keyboard") : t("Show math keyboard");
  const [menu, setMenu] = useState(false);
  const shapesRef = useRef<HTMLDivElement>(null);
  // The Shapes button shows the shape it draws (one of the gallery not in the menu: the rectangle).
  const quick = QUICK_SHAPES.find((s) => s.id === shape) ?? QUICK_SHAPES[0];
  const shapeOn = tool === "shape";

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !shapesRef.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [menu]);

  const tip = (label: string, key: string) => (key ? `${t(label)} (${key})` : t(label));
  return (
    <div className="floating-bar-shadow ui-glass pointer-events-auto relative flex w-max max-w-full flex-wrap items-center gap-0.5 rounded-[14px] border border-line p-1">
      <button onClick={() => onChange("select")} aria-pressed={tool === "select"} title={tip("Select and move", "V")} className={toolBtn(tool === "select")}>
        <SelectIcon />
      </button>

      <DrawTools open={tool === "draw"} ink={ink} onOpen={() => onChange("draw")} />

      <div ref={shapesRef} className="relative flex items-center">
        <button
          onClick={() => onPickShape(quick.id)}
          aria-pressed={shapeOn}
          title={tip(quick.label, quick.key)}
          data-testid="shape-tool"
          className={`${toolBtn(shapeOn)} rounded-e-none`}
        >
          <quick.Icon aria-hidden />
        </button>
        <button
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-haspopup="menu"
          title={t("Shapes")}
          aria-label={t("Shapes")}
          data-testid="shape-menu"
          className={`grid h-8 w-4 place-items-center rounded-e-[9px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${shapeOn ? "bg-accent-strong text-white" : "text-muted hover:bg-hover hover:text-ink"}`}
        >
          <ChevronDown size={12} strokeWidth={2} aria-hidden />
        </button>
        {menu && (
          <div role="menu" className="ui-menu absolute bottom-full start-0 mb-2 w-44 origin-bottom-left rounded-[12px] p-1 text-xs text-ink">
            {QUICK_SHAPES.map((s) => (
              <button
                key={s.id}
                role="menuitemradio"
                aria-checked={shapeOn && s.id === quick.id}
                onClick={() => {
                  onPickShape(s.id);
                  setMenu(false);
                }}
                className="group/item flex h-7 w-full items-center gap-2 rounded-[7px] px-2 text-start outline-none hover:bg-accent hover:text-white focus-visible:bg-accent focus-visible:text-white"
              >
                <Check size={12} className={shapeOn && s.id === quick.id ? "" : "invisible"} aria-hidden />
                <s.Icon size={16} strokeWidth={1.5} aria-hidden />
                <span className="flex-1">{t(s.label)}</span>
              </button>
            ))}
            <div className="mx-2 my-1 h-px bg-line" />
            <button
              role="menuitem"
              onClick={() => {
                setMenu(false);
                onMoreShapes();
              }}
              className="flex h-8 w-full items-center gap-2 rounded-[7px] px-2 text-start font-medium text-accent outline-none hover:bg-accent hover:text-white focus-visible:bg-accent focus-visible:text-white"
            >
              <span className="w-3" aria-hidden />
              <ShapesIcon size={16} strokeWidth={1.5} aria-hidden />
              <span className="flex-1">{t("More shapes…")}</span>
            </button>
          </div>
        )}
      </div>

      <button onClick={() => onChange("textbox")} aria-pressed={tool === "textbox"} title={tip("Text box — drag on the page to draw one", "B")} className={toolBtn(tool === "textbox")}>
        <Type aria-hidden />
      </button>

      <EraserTools open={tool === "eraser"} eraser={eraser} onOpen={() => onChange("eraser")} shortcut="E" corner="rounded-[7px]" />

      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <button
        onClick={onToggleKeyboard}
        // Keeps the focus (and the cursor) in the text being typed in, and that text open (data-text-format).
        onMouseDown={(e) => e.preventDefault()}
        data-text-format=""
        aria-pressed={keyboardOpen}
        title={keyboardText}
        aria-label={keyboardText}
        data-testid="keyboard-toggle"
        className={toolBtn(keyboardOpen)}
      >
        <Keyboard aria-hidden />
      </button>
    </div>
  );
}
