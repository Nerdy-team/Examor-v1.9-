"use client";

import { useState } from "react";
import BlockPosition from "@/app/_components/inspector/BlockPosition";
import { Stepper } from "@/app/_components/inspector/fields";
import { BoxColorSwatches } from "@/app/_components/inspector/TitleControls";
import { titledColor } from "@/app/_lib/titledBox";
import FormulaField from "@/app/_components/inspector/FormulaField";
import BoxBorders from "./BoxBorders";
import FunctionTools from "@/app/_components/inspector/FunctionTools";
import { useCurrentFormula } from "@/app/_lib/currentFormula";
import { BookmarkIcon, CopyIcon, TrashIcon } from "@/app/_components/icons";
import type { Ctx } from "@/app/_features/core/types";
import { useFormatTarget } from "@/app/_features/inspectors/format/formatTarget";
import { SpacingFields } from "@/app/_features/inspectors/format/ParagraphGroup";
import { RibbonButton, RibbonGroup } from "@/app/_features/inspectors/format/ribbonUi";
import TextRibbon from "@/app/_features/inspectors/format/TextRibbon";
import { TEXTBOX_MAX_PAD, TEXTBOX_PAD, layoutTextbox, textboxPad } from "@/app/_lib/blockLayout";
import { normalTurn, turnAboutCentre } from "@/app/_lib/turn";
import type { TextboxBlock, TextboxSizing } from "@/app/_lib/types";

// The selected text box's ribbon, in place of its Properties (like Word's tab for a selected shape): its name and actions
// on one line, then the same ribbon as Home → Formatting (TextRibbon), on the selected words and paragraphs while the box
// is being typed in (its Tiptap editor on the page), else on the whole box; then the box's own settings (resizing, line and
// paragraph spacing, inner margin, rotation, position, border; its size is set with its handles on the page). It opens when a text box is selected (Feature.edits) and gives
// way when it no longer is.
export default function TextboxInspector({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const b = shell.selected;
  const target = useFormatTarget(ctx, b);
  const formula = useCurrentFormula();
  if (b?.type !== "textbox" || !target) return <p className="text-xs text-muted">{t("Select a text box on the page.")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-1 flex items-center gap-0.5 border-b border-line pb-2.5">
        <h2 className="flex-1 ps-1 text-xs font-semibold text-ink">{t("Text box")}</h2>
        <RibbonButton title={t("Save to my library (reuse it in other exams)")} icon={<BookmarkIcon />} onClick={() => shell.saveToLibrary(b)} />
        <RibbonButton title={t("Duplicate")} shortcut="Ctrl+D" icon={<CopyIcon />} onClick={() => shell.duplicateBlock(b.id)} />
        <RibbonButton title={t("Delete")} shortcut="Del" icon={<TrashIcon />} onClick={() => shell.deleteBlock(b.id)} className="hover:bg-red-50! hover:text-red-700!" />
      </div>

      {/* A titled box (Free question → Templates): the colour of its line and band */}
      {b.look === "titled" && <BoxColorSwatches value={titledColor(b)} onChange={(border) => shell.updateBlock(b.id, { border }, "border")} />}

      {/* A formula of the box is being edited: here too, like an equation. */}
      {formula && <FormulaField formula={formula} />}
      {formula && <FunctionTools latex={formula.latex} lang={ctx.doc.meta.lang} onInsert={(type, preset) => shell.insertBelow(b.id, type, preset)} />}

      <TextRibbon ctx={ctx} b={b} target={target} ownSpacing>
        <RibbonGroup title={t("Box settings")}>
          <TextboxResizing ctx={ctx} b={b} />
          <SpacingFields t={t} para={target.para} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">{t("Inner margin")}</span>
            <Stepper
              value={Math.round(textboxPad(b))}
              min={0}
              max={TEXTBOX_MAX_PAD}
              title={t("Room between the edge of the box and its text (px)")}
              onChange={(v) => shell.updateBlock(b.id, { padding: v === TEXTBOX_PAD ? undefined : v }, "padding")}
            />
          </div>
          {!ctx.doc.blocks.some((o) => o.meta?.slot === b.id) && <TextboxRotation ctx={ctx} b={b} />}
          {!b.meta?.slot && <BlockPosition behind={!!b.behind} onChange={(behind) => shell.orderBlock(b.id, behind ? "back" : "front")} />}
        </RibbonGroup>
        <RibbonGroup title={t("Borders")} collapsible>
          <BoxBorders ctx={ctx} b={b} />
        </RibbonGroup>
      </TextRibbon>
    </div>
  );
}

const SIZINGS: { id: TextboxSizing; label: string; icon: React.ReactNode }[] = [
  {
    id: "auto-width",
    label: "Auto width — as wide and as tall as the text",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M2.5 4v8M5.5 8h8M11 5.5 13.5 8 11 10.5" />
      </svg>
    ),
  },
  {
    id: "auto-height",
    label: "Auto height — the width you give it, as tall as the text",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
        <path d="M2.5 3v10M13.5 3v10M5.5 5.5h5M5.5 8h5M5.5 10.5h3" />
      </svg>
    ),
  },
  {
    id: "fixed",
    label: "Fixed size — the size you give it (taller only if the text needs it)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
        <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
        <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" />
      </svg>
    ),
  },
];

// Resizing, as in Figma: the box follows its text (auto width, auto height) or keeps the size given (fixed).
function TextboxResizing({ ctx, b }: { ctx: Ctx; b: TextboxBlock }) {
  const { t, shell } = ctx;
  const sizing = b.sizing ?? "fixed";
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted">{t("Resizing")}</span>
      <div role="radiogroup" aria-label={t("Resizing")} className="flex rounded-md bg-subtle p-0.5">
        {SIZINGS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={sizing === s.id}
            title={t(s.label)}
            aria-label={t(s.label)}
            data-testid={`sizing-${s.id}`}
            onClick={() => shell.updateBlock(b.id, { sizing: s.id === "fixed" ? undefined : s.id }, "sizing")}
            className={`grid h-6 w-8 place-items-center rounded transition-colors ${sizing === s.id ? "bg-white text-ink ring-1 ring-line" : "text-muted hover:text-ink"}`}
          >
            {s.icon}
          </button>
        ))}
      </div>
    </div>
  );
}

// The way the text runs: across, sideways (from the top down, or from the bottom up), or on a slant, or any angle typed in. The box turns about its
// middle, so it stays where it is. (It can also be turned with the handle over it on the page.)
const TURNS: { angle: number; label: string; icon: string }[] = [
  { angle: 0, label: "Horizontal", icon: "→" },
  { angle: 90, label: "Sideways, top to bottom", icon: "↓" },
  { angle: -90, label: "Sideways, bottom to top", icon: "↑" },
  { angle: -45, label: "Diagonal, going up", icon: "↗" },
  { angle: 45, label: "Diagonal, going down", icon: "↘" },
];
function TextboxRotation({ ctx, b }: { ctx: Ctx; b: TextboxBlock }) {
  const { t, shell, doc } = ctx;
  const angle = normalTurn(b.layout.rotation);
  const height = layoutTextbox(b, doc.meta).height;
  const turn = (to: number) => shell.updateBlock(b.id, { layout: turnAboutCentre(b.layout, b.layout.width, height, to) as Partial<TextboxBlock["layout"]> }, "rotation");
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted">{t("Rotation")}</span>
      <div className="flex items-center gap-1.5">
        <div role="radiogroup" aria-label={t("Rotation")} className="flex rounded-md bg-subtle p-0.5">
          {TURNS.map((r) => (
            <button
              key={r.angle}
              type="button"
              role="radio"
              aria-checked={angle === r.angle}
              title={t(r.label)}
              aria-label={t(r.label)}
              data-testid={`turn-${r.angle}`}
              onClick={() => turn(r.angle)}
              className={`grid h-6 w-6 place-items-center rounded text-[13px] leading-none transition-colors ${angle === r.angle ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
            >
              {r.icon}
            </button>
          ))}
        </div>
        <AngleInput label={t("Angle (degrees)")} value={angle} onCommit={turn} />
      </div>
    </div>
  );
}

// An angle typed in, in degrees: kept when Enter is pressed or the field is left.
function AngleInput({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const v = Number(draft?.replace(",", "."));
    const had = draft !== null;
    setDraft(null);
    if (had && Number.isFinite(v) && normalTurn(v) !== value) onCommit(v);
  };
  return (
    <label title={label} className="flex h-7 w-[58px] items-center gap-0.5 rounded-md bg-subtle px-2 text-xs focus-within:ring-1 focus-within:ring-indigo-300">
      <input
        inputMode="decimal"
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(null);
            e.currentTarget.blur();
          }
        }}
        aria-label={label}
        data-testid="turn-angle"
        className="w-full min-w-0 bg-transparent text-end text-ink outline-none"
      />
      <span className="text-faint">°</span>
    </label>
  );
}
