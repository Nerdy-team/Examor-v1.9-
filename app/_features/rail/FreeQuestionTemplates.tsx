"use client";

import type { Ctx } from "@/app/_features/core/types";
import { freeQuestionAction } from "@/app/_features/tools/tool-question-free";
import type { ToolAction } from "@/app/_lib/tools";
import { TITLED_COLOR, TITLED_RADIUS, bandFill } from "@/app/_lib/titledBox";
import { TemplateCard, placeFromTemplates } from "./QuestionStyleTemplates";
import type { TextboxBlock } from "@/app/_lib/types";

type Look = "plain" | "titled";

const DESIGNS: { look: Look; label: string }[] = [
  { look: "plain", label: "Plain" },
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
// puts a new free question on the page. Either way the panel stays on Templates.
export function FreeQuestionTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "textbox" ? picked : null;
  const current: Look | null = target ? (target.look === "titled" ? "titled" : "plain") : null;

  const pick = (look: Look) => {
    if (target) {
      shell.updateBlock(target.id, patchFor(look, target), "look");
      ctx.closeInspector(); // (one opened from the left panel, Page format…: Properties shows this block again)
    } else {
      placeFromTemplates(ctx, actionFor(look));
      shell.notify(t("Type the question, then pick a question type or a table to place it inside"));
    }
  };
  // (a look tried on the box being typed in keeps it open, the cursor where it was)
  const typing = !!target && !!shell.textEditor;

  return (
    <div className="flex flex-col gap-2.5" data-free-templates="">
      {DESIGNS.map(({ look, label }) => {
        const name = t(label);
        const on = current === look;
        return (
          <TemplateCard key={look} ctx={ctx} name={name} on={on} target={!!target} data={{ "data-look": look }} drag={actionFor(look)} onPick={() => pick(look)} keepOpen={typing}>
            <Preview look={look} lang={lang} />
          </TemplateCard>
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
