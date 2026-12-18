"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import SlideIndicator from "@/app/_features/core/SlideIndicator";
import type { Ctx } from "@/app/_features/core/types";
import { goesInText } from "@/app/_lib/textSnippets";
import { DRAG_MIME, type ToolAction } from "@/app/_lib/tools";
import { TITLED_COLOR, bandOf } from "@/app/_lib/titledBox";
import type { QuestionBlock } from "@/app/_lib/types";

type QType = QuestionBlock["type"];
type Style = "plain" | "titled";

// `short`: the word in the Frame switch ("None": "Plain" reads "Simple" in French, the name of an answer style just under it).
const STYLES: { style: Style; label: string; short: string }[] = [
  { style: "plain", label: "Plain", short: "None" },
  { style: "titled", label: "Titled box", short: "Titled box" },
];

// What a style sets on a question: the titled box (a question already titled keeps its colour), or none.
const stylePatch = (style: Style, b?: QuestionBlock): Partial<QuestionBlock> =>
  style === "plain" ? { boxStyle: undefined, boxColor: undefined } : { boxStyle: "titled", boxColor: b?.boxStyle === "titled" ? b.boxColor : undefined };

const actionFor = (type: QType, style: Style): ToolAction => ({ kind: "block", type, ...(style === "titled" ? { preset: { boxStyle: "titled" } } : {}) });

// A template picked with nothing of its kind selected: its block goes on the page (or in the text box being typed in), selected, and the
// panel stays on Templates (putting a block on the page turns it to Properties), so the next template picked changes that block: the
// templates can be tried one after the other. Properties is one click away, in the tab above.
export function placeFromTemplates(ctx: Ctx, action: ToolAction | undefined, run?: () => void) {
  if (run) run();
  else if (action) ctx.shell.runTool(action);
  ctx.shell.setRightTab("templates");
}

// The press on a card that goes inside the text box being typed in (goesInText) keeps that box open: no focus taken (the default of
// the press), and data-text-format, which the box's editor lets go by. Else the box would close first and the block land on the page.
export function keepTextOpen(ctx: Ctx, action: ToolAction | undefined) {
  const intoText = !!ctx.shell.textEditor && goesInText(action);
  return {
    "data-text-format": intoText ? "" : undefined,
    onMouseDown: (e: MouseEvent) => {
      if (intoText) e.preventDefault();
    },
  };
}

// The Frame of a question's Templates: none or Titled box (the band of Free question round its question line, the question in its
// frame). A small switch above the answer styles, so it reads as something added to the template, not one more template; `cards`: two
// drawings instead (Open question, True / False: their frame is all their Templates has). With a question of this type selected on the
// page, it changes its frame (its words and answers stay); else it puts a new one on the page. Either way the panel stays on Templates.
export function QuestionStyleSection({ ctx, type, cards }: { ctx: Ctx; type: QType; cards?: boolean }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === type ? (picked as QuestionBlock) : null;
  const current: Style | null = target ? (target.boxStyle === "titled" ? "titled" : "plain") : null;
  const pick = (style: Style) => {
    if (target) {
      shell.updateBlock(target.id, stylePatch(style, target), "boxStyle");
      ctx.closeInspector(); // (one opened from the left panel, Page format…: Properties shows this block again)
    } else placeFromTemplates(ctx, actionFor(type, style));
  };
  if (!cards)
    return (
      <div className="flex flex-col gap-1.5" data-frame-switch="">
        <div role="group" aria-label={t("Frame")} className="ui-track relative flex min-w-0 rounded-[9px] bg-track p-0.5">
          <SlideIndicator />
          {STYLES.map(({ style, short }) => (
            <button
              key={style}
              type="button"
              data-style={style}
              aria-pressed={current === style}
              onClick={() => pick(style)}
              {...keepTextOpen(ctx, target ? undefined : actionFor(type, style))}
              title={target ? t(short) : t("{label} — adds one to the page", { label: t(short) })}
              className={`relative z-10 h-7 min-w-0 flex-1 truncate rounded-[7px] px-1.5 text-xs font-medium transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                current === style ? "text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {t(short)}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <>
      <div className="flex flex-col gap-2.5">
        {STYLES.map(({ style, label }) => (
          <TemplateCard key={style} ctx={ctx} name={t(label)} on={current === style} target={!!target} data={{ "data-style": style }} drag={actionFor(type, style)} onPick={() => pick(style)}>
            <StylePreview style={style} lang={lang} />
          </TemplateCard>
        ))}
      </div>
    </>
  );
}

/** The Templates tab of the questions whose only templates are their style. */
export function QuestionStyleTemplates({ ctx, type }: { ctx: Ctx; type: QType }) {
  return (
    <div className="flex flex-col gap-3" data-question-style-templates="">
      <QuestionStyleSection ctx={ctx} type={type} cards />
    </div>
  );
}

// A small drawing of a style: the question line, then two lines of its content.
function StylePreview({ style, lang }: { style: Style; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  const words = rtl ? "1. اكتب سؤالك هنا (1 ن)" : "1. Écrivez votre question ici (1 pt)";
  const lines = (
    <span className="flex flex-col gap-1.5 px-2 py-2">
      <span className="h-[3px] w-4/5 rounded-full bg-slate-200" />
      <span className="h-[3px] w-3/5 rounded-full bg-slate-200" />
    </span>
  );
  if (style === "plain")
    return (
      <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col">
        <span className="truncate px-2 pt-1 text-[11px] font-bold text-[#111827]">{words}</span>
        {lines}
      </span>
    );
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col overflow-hidden rounded-[5px] border" style={{ borderColor: TITLED_COLOR }}>
      <span className="truncate border-b px-2 py-1 text-[11px] font-bold text-[#111827]" style={{ background: bandOf(undefined), borderColor: TITLED_COLOR }}>{words}</span>
      {lines}
    </span>
  );
}

// One template: a piece of the page with the template drawn on it (white with dark ink, in dark mode too), at least one height for
// all so the gallery reads as a column of equals, and its name on a strip under it. The one the selected block has: an accent outline, its strip
// tinted, a tick (not the colour alone). `keepOpen`: whether the press keeps the text box being typed in open (by default: when the
// template goes inside it, goesInText); false for Task title (inside a box it would only be a bold line, its design lost).
export function TemplateCard({ ctx, name, on, target, data, drag, onPick, keepOpen, children }: { ctx: Ctx; name: string; on: boolean; target: boolean; data: Record<string, string>; drag: ToolAction; onPick: () => void; keepOpen?: boolean; children: ReactNode }) {
  const keep =
    keepOpen === undefined
      ? keepTextOpen(ctx, target ? undefined : drag)
      : { "data-text-format": keepOpen ? "" : undefined, onMouseDown: (e: MouseEvent) => keepOpen && e.preventDefault() };
  return (
    <button
      type="button"
      data-model={name}
      {...data}
      aria-pressed={on}
      onClick={onPick}
      {...keep}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_MIME, JSON.stringify(drag));
        e.dataTransfer.effectAllowed = "copy";
      }}
      title={target ? name : ctx.t("{label} — click or drag onto the page", { label: name })}
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-[14px] text-start outline-none transition-[box-shadow,transform] duration-150 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 ${
        on
          ? "shadow-[0_0_0_2px_var(--color-accent,#0071e3)]"
          : "shadow-[0_0_0_1px_var(--color-line,#e5e7eb),0_1px_2px_rgb(15_23_42/0.04)] hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-accent,#0071e3)_55%,transparent),0_4px_12px_-4px_rgb(15_23_42/0.14)]"
      }`}
    >
      <span
        data-paper="" // (a piece of the page: white with dark ink in dark mode too)
        className="flex min-h-[66px] w-full items-center bg-white px-3.5 py-2.5"
      >
        <span className="flex w-full min-w-0 items-center">{children}</span>
      </span>
      <span
        className={`flex h-7 items-center gap-1.5 border-t px-3 text-[12px] transition-colors ${
          on ? "border-accent/25 bg-accent-soft font-medium text-accent-strong" : "border-line bg-surface text-ink group-hover:text-accent-strong"
        }`}
      >
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {on && (
          <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-accent text-white">
            <Check size={10} strokeWidth={3} />
          </span>
        )}
      </span>
    </button>
  );
}

// "More": a fold for the designs used less, under the few shown first. It slides open at its own height (grid rows 0fr → 1fr).
export function MoreFold({ ctx, children }: { ctx: Ctx; children: ReactNode }) {
  const { t } = ctx;
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-9 items-center gap-1.5 self-start rounded-[8px] px-1.5 text-sm font-medium text-accent outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ChevronDown size={15} strokeWidth={2} aria-hidden className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        {open ? t("Less") : t("More")}
      </button>
      <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="flex flex-col gap-3 overflow-hidden pt-1" inert={!open}>
          {children}
        </div>
      </div>
    </div>
  );
}
