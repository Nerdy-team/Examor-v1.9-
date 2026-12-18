"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { classifyLook } from "@/app/_lib/classifyLooks";
import type { ToolAction } from "@/app/_lib/tools";
import type { ClassifyBlock, ClassifyLook } from "@/app/_lib/types";
import { QuestionStyleSection, TemplateCard, placeFromTemplates } from "./QuestionStyleTemplates";

// The table first (the default), then the other ways of sorting.
const LOOKS: { look: ClassifyLook; label: string }[] = [
  { look: "table", label: "Table" },
  { look: "boxes", label: "Category boxes" },
  { look: "tick", label: "Tick table" },
  { look: "numbers", label: "Numbers under each category" },
  { look: "link", label: "Link to the category" },
  { look: "write", label: "Write the category" },
];

const lookPatch = (look: ClassifyLook): Partial<ClassifyBlock> => ({ look: look === "table" ? undefined : look });
const action = (look: ClassifyLook): ToolAction => (look === "table" ? { kind: "block", type: "classify" } : { kind: "block", type: "classify", preset: lookPatch(look) });

// The Templates tab of Sort into groups: its frame (a titled box or none), then its answer styles. With one selected on the page, a look
// changes it (its categories and words stay); else it puts a new one on the page. Either way the panel stays on Templates.
export function ClassifyTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "classify" ? picked : null;
  const current = target ? classifyLook(target) : null;
  const pick = (look: ClassifyLook) => {
    if (target) {
      shell.updateBlock(target.id, lookPatch(look), "look");
      ctx.closeInspector(); // (one opened from the left panel, Page format…: Properties shows this block again)
    } else placeFromTemplates(ctx, action(look));
  };
  return (
    <div className="flex flex-col gap-3" data-classify-templates="">
      <QuestionStyleSection ctx={ctx} type="classify" />
      <hr aria-hidden className="my-1 border-line" />
      <div className="flex flex-col gap-2.5">
        {LOOKS.map(({ look, label }) => (
          <TemplateCard key={look} ctx={ctx} name={t(label)} on={current === look} target={!!target} data={{ "data-classify-look": look }} drag={action(look)} onPick={() => pick(look)}>
            <LookPreview look={look} lang={lang} />
          </TemplateCard>
        ))}
      </div>
    </div>
  );
}

const CATS = { fr: ["Fruits", "Légumes"], ar: ["فواكه", "خضر"] };
const WORDS = { fr: ["pomme", "chou", "poire"], ar: ["تفاح", "ملفوف", "إجاص"] };
const INK = "#111827";

// A small drawing of an answer style: two categories, three words.
function LookPreview({ look, lang }: { look: ClassifyLook; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  const text = "text-[10px] leading-tight whitespace-nowrap";
  const cats = CATS[lang];
  const words = WORDS[lang];
  const bank = <span className={`${text} self-center rounded-[3px] border border-dashed border-[#6b7280] px-1.5 py-0.5`}>{words.join(" / ")}</span>;
  const cell = (s: string, k: string, extra = "") => <span key={k} className={`${text} flex h-3.5 items-center justify-center border-e border-b border-[#111827] px-1 ${extra}`}>{s}</span>;
  const dotted = <span className="mb-[2px] min-w-6 flex-1 border-b border-dotted border-[#111827]" />;
  let body: ReactNode;
  switch (look) {
    case "table":
      body = (
        <>
          {bank}
          <span className="grid w-full grid-cols-2 border-s border-t border-[#111827]">
            {cats.map((c) => cell(c, c, "bg-[#f3f4f6] font-semibold"))}
            {cats.map((c) => cell("", `e${c}`))}
          </span>
        </>
      );
      break;
    case "boxes":
      body = (
        <>
          {bank}
          <span className="grid w-full grid-cols-2 gap-1.5">
            {cats.map((c) => (
              <span key={c} className="flex flex-col overflow-hidden rounded-[4px] border border-[#6b7280]">
                <span className={`${text} bg-[#f3f4f6] text-center font-semibold`}>{c}</span>
                <span className="mx-1 my-1 border-b border-dotted border-[#6b7280]" />
              </span>
            ))}
          </span>
        </>
      );
      break;
    case "tick":
      body = (
        <span className="grid w-full grid-cols-[2fr_1fr_1fr] border-s border-t border-[#111827]">
          {cell("", "c0", "bg-[#f3f4f6]")}
          {cats.map((c) => cell(c, c, "bg-[#f3f4f6] font-semibold"))}
          {words.slice(0, 2).flatMap((w, k) => [cell(`${k + 1}. ${w}`, w, "justify-start"), cell("", `${w}a`), cell("", `${w}b`)])}
        </span>
      );
      break;
    case "numbers":
      body = (
        <>
          <span className={`${text} self-center rounded-[3px] border border-dashed border-[#6b7280] px-1.5 py-0.5`}>{words.map((w, k) => `${k + 1}. ${w}`).join("   ")}</span>
          {cats.map((c) => (
            <span key={c} className={`${text} flex w-full items-end gap-1`}>
              <span className="font-semibold">{c} :</span>
              {dotted}
            </span>
          ))}
        </>
      );
      break;
    case "link":
      body = (
        <span className="flex w-full items-center justify-between">
          <span className="flex flex-col gap-0.5">
            {words.map((w) => (
              <span key={w} className={`${text} flex items-center justify-end gap-1`}>
                {w}
                <span className="inline-block size-[5px] rounded-full bg-[#111827]" />
              </span>
            ))}
          </span>
          <span className="flex flex-col gap-1">
            {cats.map((c) => (
              <span key={c} className={`${text} flex items-center gap-1 font-semibold`}>
                <span className="inline-block size-[5px] rounded-full bg-[#111827]" />
                {c}
              </span>
            ))}
          </span>
        </span>
      );
      break;
    case "write":
      body = (
        <>
          <span className="flex gap-1.5">
            {cats.map((c) => (
              <span key={c} className={`${text} rounded-[4px] border border-[#6b7280] bg-[#f9fafb] px-1.5 font-semibold`}>{c}</span>
            ))}
          </span>
          {words.slice(0, 2).map((w) => (
            <span key={w} className={`${text} flex w-full items-end gap-1`}>
              {`${w} ${rtl ? "←" : "→"}`}
              {dotted}
            </span>
          ))}
        </>
      );
  }
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col gap-1" style={{ color: INK }}>
      {body}
    </span>
  );
}
