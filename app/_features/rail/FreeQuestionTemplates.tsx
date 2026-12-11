"use client";

import type { Ctx } from "@/app/_features/core/types";
import { freeQuestionAction } from "@/app/_features/tools/tool-question-free";
import { DRAG_MIME, type ToolAction } from "@/app/_lib/tools";
import { TITLED_COLOR, TITLED_RADIUS, bandFill } from "@/app/_lib/titledBox";
import type { TextboxBlock } from "@/app/_lib/types";

type Look = "plain" | "titled";

const DESIGNS: { look: Look; label: string }[] = [
  { look: "plain", label: "Default" },
  { look: "titled", label: "Titled box" },
];

// What a template sets on a free question (a text box): the titled look with its line and corners, or none of them. A box already
// titled keeps its colour.
function patchFor(look: Look, b?: TextboxBlock): Partial<TextboxBlock> {
  if (look === "plain") return { look: undefined, border: undefined, radius: undefined };
  return { look: "titled", border: b?.look === "titled" && b.border ? b.border : TITLED_COLOR, radius: TITLED_RADIUS };
}

const actionFor = (look: Look): ToolAction =>
  freeQuestionAction.kind === "block" && look === "titled" ? { ...freeQuestionAction, preset: { ...freeQuestionAction.preset, ...patchFor("titled") } } : freeQuestionAction;

// The Templates tab of Free question. With a text box selected on the page, a template changes its look (its words stay); else it
// puts a new free question on the page. Either way the panel then turns to Properties.
export function FreeQuestionTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "textbox" ? picked : null;
  const current: Look | null = target ? (target.look === "titled" ? "titled" : "plain") : null;

  const pick = (look: Look) => {
    if (target) {
      shell.updateBlock(target.id, patchFor(look, target), "look");
      ctx.closeInspector();
      shell.setRightTab("properties");
    } else {
      shell.runTool(actionFor(look));
      shell.notify(t("Type the question, then pick a question type or a table to place it inside"));
    }
  };

  return (
    <div className="flex flex-col gap-2.5" data-free-templates="">
      {DESIGNS.map(({ look, label }) => {
        const name = t(label);
        const on = current === look;
        return (
          <button
            key={look}
            type="button"
            data-model={name}
            data-look={look}
            aria-pressed={on}
            onClick={() => pick(look)}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_MIME, JSON.stringify(actionFor(look)));
              e.dataTransfer.effectAllowed = "copy";
            }}
            title={target ? name : t("{label} — click or drag onto the page", { label: name })}
            className="group flex flex-col gap-1 text-start outline-none"
          >
            <span
              data-paper="" // (a piece of the page: white with dark ink in dark mode too)
              className={`flex w-full items-center overflow-hidden rounded-[12px] bg-white p-2.5 ring-1 transition-[box-shadow,transform] duration-150 group-hover:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-focus-visible:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-active:scale-[0.98] ${
                on ? "shadow-[0_0_0_2px_var(--color-accent,#0071e3)] ring-transparent" : "ring-line"
              }`}
            >
              <Preview look={look} lang={lang} />
            </span>
            <span className={`truncate px-0.5 text-xs ${on ? "font-medium text-accent-strong" : "text-ink"}`}>{name}</span>
          </button>
        );
      })}
    </div>
  );
}

// A small drawing of a look, with example words in the exam's language.
function Preview({ look, lang }: { look: Look; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  if (look === "plain") {
    return (
      <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col gap-1.5 rounded-[3px] border border-dashed border-slate-300 px-2 py-2">
        <span className="text-[11px] text-[#9ca3af]">{rtl ? "اكتب هنا…" : "Tapez ici…"}</span>
        <span className="h-[3px] w-4/5 rounded-full bg-slate-200" />
        <span className="h-[3px] w-3/5 rounded-full bg-slate-200" />
      </span>
    );
  }
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col overflow-hidden rounded-[5px] border" style={{ borderColor: TITLED_COLOR }}>
      <span className="truncate border-b px-2 py-1 text-[11px] font-bold text-[#111827]" style={{ background: bandFill({ border: TITLED_COLOR }), borderColor: TITLED_COLOR }}>
        {rtl ? "الكفاءة القاعدية / الهدف التعلمي" : "Compétence de base / Objectif d'apprentissage"}
      </span>
      <span className="flex flex-col px-2 py-1 text-[11px] leading-[1.45] text-[#111827]">
        <span>• ...</span>
        <span>• ...</span>
      </span>
    </span>
  );
}
