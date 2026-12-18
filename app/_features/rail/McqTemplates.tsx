"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { SIDE_BY_SIDE, mcqLabel } from "@/app/_lib/mcqLooks";
import { type ToolAction } from "@/app/_lib/tools";
import { MoreFold, QuestionStyleSection, TemplateCard, keepTextOpen, placeFromTemplates } from "./QuestionStyleTemplates";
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

// Shown first; the other answer styles, numberings and the frame are under "More" (the one in use always shows).
const MAIN_LOOKS: McqLook[] = ["simple", "xbox", "circle"];
const MAIN_NUMBERINGS: McqNumbering[] = ["letters", "number"];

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

// The Templates tab of Multiple choice: its frame (a titled box or none), the answer styles, then the numberings (small chips), picked apart. With a multiple choice question selected
// on the page, a template changes it (its words and answers stay); else it puts a new one on the page. Either way the panel stays
// on Templates.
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
      ctx.closeInspector(); // (one opened from the left panel, Page format…: Properties shows this block again)
    } else placeFromTemplates(ctx, action(preset));
  };

  const lookCard = ({ look, label }: (typeof LOOKS)[number]) => (
    <TemplateCard key={look} ctx={ctx} name={t(label)} on={curLook === look} target={!!target} data={{ "data-look": look }} drag={action(lookPatch(look))} onPick={() => apply(lookPatch(look, target ?? undefined), "look", lookPatch(look))}>
      <LookPreview look={look} lang={lang} />
    </TemplateCard>
  );
  const numberingChip = ({ numbering, label }: { numbering: McqNumbering; label: string }) => {
    const name = t(label);
    const on = curNumbering === numbering;
    return (
      <button
        key={numbering}
        type="button"
        data-numbering={numbering}
        aria-pressed={on}
        aria-label={name}
        title={target ? name : t("{label} — adds one to the page", { label: name })}
        onClick={() => apply(numberingPatch(numbering), "numbering", numberingPatch(numbering))}
        {...keepTextOpen(ctx, target ? undefined : action(numberingPatch(numbering)))}
        dir={lang === "ar" ? "rtl" : "ltr"}
        className={`h-9 min-w-0 truncate rounded-[9px] px-1 text-[13px] font-semibold ring-1 transition-[box-shadow,background-color,color] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.97] ${
          on ? "bg-accent-soft text-accent-strong ring-accent" : "bg-surface text-ink ring-line hover:ring-accent/50"
        }`}
      >
        {numberingSample(numbering, lang, t("None"))}
      </button>
    );
  };
  const mainLook = (look: McqLook) => MAIN_LOOKS.includes(look) || look === curLook;
  const mainNumbering = (n: McqNumbering) => MAIN_NUMBERINGS.includes(n) || n === curNumbering;
  const numberings = NUMBERINGS[lang];

  return (
    <div className="flex flex-col gap-3" data-mcq-templates="">
      <div className="flex flex-col gap-2.5">{LOOKS.filter((l) => mainLook(l.look)).map(lookCard)}</div>
      <hr aria-hidden className="my-1 border-line" />
      <div className="grid grid-cols-2 gap-1.5">{numberings.filter((n) => mainNumbering(n.numbering)).map(numberingChip)}</div>
      <MoreFold ctx={ctx}>
        <div className="flex flex-col gap-2.5">{LOOKS.filter((l) => !mainLook(l.look)).map(lookCard)}</div>
        <div className="grid grid-cols-4 gap-1.5">{numberings.filter((n) => !mainNumbering(n.numbering)).map(numberingChip)}</div>
        <QuestionStyleSection ctx={ctx} type="mcq" />
      </MoreFold>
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

// What a numbering chip shows: the marks of the first two options ("A) B)", "• •"), or the word None.
function numberingSample(numbering: McqNumbering, lang: "fr" | "ar", none: string) {
  if (numbering === "none") return none;
  return `${mcqLabel(numbering, 0, lang)} ${mcqLabel(numbering, 1, lang)}`;
}
