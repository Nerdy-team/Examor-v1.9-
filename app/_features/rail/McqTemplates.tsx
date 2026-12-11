"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { SIDE_BY_SIDE, mcqLabel } from "@/app/_lib/mcqLooks";
import { type ToolAction } from "@/app/_lib/tools";
import { QuestionStyleSection, TemplateCard } from "./QuestionStyleTemplates";
import type { McqBlock, McqLook, McqNumbering } from "@/app/_lib/types";

const LOOKS: { look: McqLook; label: string }[] = [
  { look: "simple", label: "Simple" },
  { look: "oval", label: "Ovals" },
  { look: "frame", label: "Frames" },
  { look: "pill", label: "Pills" },
  { look: "xbox", label: "Cross in a box" },
  { look: "xend", label: "Box at the end" },
  { look: "table", label: "Cross in a table" },
  { look: "brackets", label: "Brackets" },
  { look: "circle", label: "Circle the answer" },
  { look: "inline", label: "On one line" },
];

// The numberings offered in each language (the exam's own letters first).
const NUMBERINGS: Record<"fr" | "ar", { numbering: McqNumbering; label: string }[]> = {
  fr: [
    { numbering: "letters", label: "Capital letters" },
    { numbering: "lower", label: "Small letters" },
    { numbering: "number", label: "Numbers" },
    { numbering: "roman", label: "Roman numerals" },
    { numbering: "bullet", label: "Bullets" },
    { numbering: "dash", label: "Dashes" },
    { numbering: "none", label: "No numbering" },
  ],
  ar: [
    { numbering: "letters", label: "Arabic letters" },
    { numbering: "number", label: "Numbers" },
    { numbering: "upper", label: "Capital letters" },
    { numbering: "lower", label: "Small letters" },
    { numbering: "bullet", label: "Bullets" },
    { numbering: "dash", label: "Dashes" },
    { numbering: "none", label: "No numbering" },
  ],
};

// What a look sets: the look, and the options side by side for the looks shown so (when they were one under the other).
function lookPatch(look: McqLook, b?: McqBlock): Partial<McqBlock> {
  const count = b?.options.length ?? 4;
  const cols = b?.columns ?? 1;
  return { look: look === "simple" ? undefined : look, ...(SIDE_BY_SIDE.includes(look) && cols <= 1 ? { columns: Math.min(4, Math.max(2, count)) } : {}) };
}
const numberingPatch = (numbering: McqNumbering): Partial<McqBlock> => ({ numbering: numbering === "letters" ? undefined : numbering });

const action = (preset: Partial<McqBlock>): ToolAction => ({ kind: "block", type: "mcq", ...(Object.keys(preset).length ? { preset } : {}) });

// The Templates tab of Multiple choice: its style (a titled box or none), the answer styles, then the numberings, picked apart. With a multiple choice question selected
// on the page, a template changes it (its words and answers stay); else it puts a new one on the page. Either way the panel then turns
// to Properties.
export function McqTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "mcq" ? picked : null;
  const curLook = target ? (target.look ?? "simple") : null;
  const curNumbering = target ? (target.numbering ?? "letters") : null;

  const apply = (patch: Partial<McqBlock>, field: string, preset: Partial<McqBlock>) => {
    if (target) {
      shell.updateBlock(target.id, patch, field);
      ctx.closeInspector();
      shell.setRightTab("properties");
    } else shell.runTool(action(preset));
  };

  return (
    <div className="flex flex-col gap-3" data-mcq-templates="">
      <QuestionStyleSection ctx={ctx} type="mcq" />
      <h3 className="mt-2 px-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Answer style")}</h3>
      <div className="flex flex-col gap-2.5">
        {LOOKS.map(({ look, label }) => (
          <TemplateCard key={look} ctx={ctx} name={t(label)} on={curLook === look} target={!!target} data={{ "data-look": look }} drag={action(lookPatch(look))} onPick={() => apply(lookPatch(look, target ?? undefined), "look", lookPatch(look))}>
            <LookPreview look={look} lang={lang} />
          </TemplateCard>
        ))}
      </div>
      <h3 className="mt-2 px-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Numbering")}</h3>
      <div className="grid grid-cols-2 gap-2.5">
        {NUMBERINGS[lang].map(({ numbering, label }) => (
          <TemplateCard key={numbering} ctx={ctx} name={t(label)} on={curNumbering === numbering} target={!!target} data={{ "data-numbering": numbering }} drag={action(numberingPatch(numbering))} onPick={() => apply(numberingPatch(numbering), "numbering", numberingPatch(numbering))}>
            <NumberingPreview numbering={numbering} lang={lang} />
          </TemplateCard>
        ))}
      </div>
    </div>
  );
}

const SAMPLE = { fr: ["Au parc", "À l'école", "En classe"], ar: ["في الحيّ", "في المدرسة", "في القسم"] };
const INK = "#111827";

// A small drawing of an answer style, with three example options in the exam's language.
function LookPreview({ look, lang }: { look: McqLook; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  const words = SAMPLE[lang];
  const text = "text-[10.5px] leading-tight whitespace-nowrap";
  const box = <span className="inline-block size-[9px] shrink-0 border border-[#111827]" />;
  let body: ReactNode;
  switch (look) {
    case "oval":
    case "frame":
    case "pill":
      body = (
        <span className="grid w-full grid-cols-3 gap-1.5">
          {words.map((w) => (
            <span key={w} className={`${text} truncate border px-1 py-1.5 text-center ${look === "oval" ? "rounded-[50%]" : look === "pill" ? "rounded-full" : ""}`} style={{ borderColor: look === "oval" ? INK : "#3b5ba5", color: INK }}>{w}</span>
          ))}
        </span>
      );
      break;
    case "table":
      body = (
        <span className="grid w-full grid-cols-3 border-s border-t border-[#111827]">
          {words.map((w) => <span key={w} className={`${text} truncate border-e border-b border-[#111827] px-1 py-1 text-center`} style={{ color: INK }}>{w}</span>)}
          {words.map((w) => <span key={`x${w}`} className="h-3.5 border-e border-b border-[#111827]" />)}
        </span>
      );
      break;
    case "inline":
      body = <span className={text} style={{ color: INK }}>{words.join("  /  ")}</span>;
      break;
    default:
      body = (
        <span className="flex flex-col gap-0.5">
          {words.map((w, i) => (
            <span key={w} className="flex items-center gap-1.5" style={{ color: INK }}>
              {look === "simple" && <span className="inline-block size-[9px] shrink-0 rounded-full border border-[#374151]" />}
              {look === "xbox" && box}
              {look === "brackets" && <span className={`${text} shrink-0`}>(&nbsp;&nbsp;&nbsp;)</span>}
              <span className={text}>{`${mcqLabel("letters", i, lang)}  ${w}`}</span>
              {look === "xend" && <span className="ms-auto flex items-center gap-1"><span className="w-6 border-b border-dotted border-slate-300" />{box}</span>}
            </span>
          ))}
        </span>
      );
  }
  return (
    <span dir={rtl ? "rtl" : "ltr"} className={`flex w-full ${look === "xend" ? "[&>span]:w-full" : ""}`}>
      {body}
    </span>
  );
}

// A small drawing of a numbering: the first two options with what is written before them.
function NumberingPreview({ numbering, lang }: { numbering: McqNumbering; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col gap-0.5 text-[10.5px] leading-tight" style={{ color: INK }}>
      {[0, 1].map((i) => {
        const label = mcqLabel(numbering, i, lang);
        return (
          <span key={i} className="flex items-center gap-1 whitespace-nowrap">
            {label && <span className="font-semibold">{label}</span>}
            <span className="h-[3px] w-10 rounded-full bg-slate-200" />
          </span>
        );
      })}
    </span>
  );
}
