"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { DRAG_MIME, type ToolAction } from "@/app/_lib/tools";
import { TITLED_COLOR, bandOf } from "@/app/_lib/titledBox";
import type { QuestionBlock } from "@/app/_lib/types";

type QType = QuestionBlock["type"];
type Style = "plain" | "titled";

const STYLES: { style: Style; label: string }[] = [
  { style: "plain", label: "Default" },
  { style: "titled", label: "Titled box" },
];

// What a style sets on a question: the titled box (a question already titled keeps its colour), or none.
const stylePatch = (style: Style, b?: QuestionBlock): Partial<QuestionBlock> =>
  style === "plain" ? { boxStyle: undefined, boxColor: undefined } : { boxStyle: "titled", boxColor: b?.boxStyle === "titled" ? b.boxColor : undefined };

const actionFor = (type: QType, style: Style): ToolAction => ({ kind: "block", type, ...(style === "titled" ? { preset: { boxStyle: "titled" } } : {}) });

// The Style section of a question's Templates: Default or Titled box (the band of Free question round its question line, the question in
// its frame). With a question of this type selected on the page, it changes its style (its words and answers stay); else it puts a new
// one on the page. Either way the panel stays on Templates (the other templates turn it to Properties); `toProperties`: it turns to Properties
// instead (Open question).
export function QuestionStyleSection({ ctx, type, toProperties }: { ctx: Ctx; type: QType; toProperties?: boolean }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === type ? (picked as QuestionBlock) : null;
  const current: Style | null = target ? (target.boxStyle === "titled" ? "titled" : "plain") : null;
  // (the panel stays on Templates, so an answer style or a numbering can be picked next; a new block put on the page turns it to Properties)
  const pick = (style: Style) => {
    if (target) {
      shell.updateBlock(target.id, stylePatch(style, target), "boxStyle");
      if (toProperties) {
        ctx.closeInspector();
        shell.setRightTab("properties");
      }
    } else {
      shell.runTool(actionFor(type, style));
      if (!toProperties) shell.setRightTab("templates");
    }
  };
  return (
    <>
      <h3 className="px-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Style")}</h3>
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
      <QuestionStyleSection ctx={ctx} type={type} toProperties={type === "open"} />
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

export function TemplateCard({ ctx, name, on, target, data, drag, onPick, children }: { ctx: Ctx; name: string; on: boolean; target: boolean; data: Record<string, string>; drag: ToolAction; onPick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      data-model={name}
      {...data}
      aria-pressed={on}
      onClick={onPick}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_MIME, JSON.stringify(drag));
        e.dataTransfer.effectAllowed = "copy";
      }}
      title={target ? name : ctx.t("{label} — click or drag onto the page", { label: name })}
      className="group flex min-w-0 flex-col gap-1 text-start outline-none"
    >
      <span
        data-paper="" // (a piece of the page: white with dark ink in dark mode too)
        className={`flex w-full items-center overflow-hidden rounded-[12px] bg-white px-2.5 py-2 ring-1 transition-[box-shadow,transform] duration-150 group-hover:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-focus-visible:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-active:scale-[0.98] ${
          on ? "shadow-[0_0_0_2px_var(--color-accent,#0071e3)] ring-transparent" : "ring-line"
        }`}
      >
        {children}
      </span>
      <span className={`truncate px-0.5 text-xs ${on ? "font-medium text-accent-strong" : "text-ink"}`}>{name}</span>
    </button>
  );
}

