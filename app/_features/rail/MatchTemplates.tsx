"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { matchLook } from "@/app/_lib/match";
import type { ToolAction } from "@/app/_lib/tools";
import type { MatchBlock, MatchLook } from "@/app/_lib/types";
import { QuestionStyleSection, TemplateCard, placeFromTemplates } from "./QuestionStyleTemplates";

// Lines between dots first (the default), then the looks where the student writes or ticks the letters.
const LOOKS: { look: MatchLook; label: string }[] = [
  { look: "dots", label: "Lines and dots" },
  { look: "cards", label: "Framed items" },
  { look: "box", label: "Letter in a box" },
  { look: "table", label: "Answer table" },
  { look: "grid", label: "Tick grid" },
  { look: "line", label: "Pairs on a line" },
];

const lookPatch = (look: MatchLook): Partial<MatchBlock> => ({ look: look === "dots" ? undefined : look });
const action = (look: MatchLook): ToolAction => (look === "dots" ? { kind: "block", type: "match" } : { kind: "block", type: "match", preset: lookPatch(look) });

// The Templates tab of Matching: its frame (a titled box or none), then its answer styles. With a matching question selected on the page,
// a look changes it (its items and links stay); else it puts a new one on the page. Either way the panel stays on Templates.
export function MatchTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "match" ? picked : null;
  const current = target ? matchLook(target) : null;
  const pick = (look: MatchLook) => {
    if (target) {
      shell.updateBlock(target.id, lookPatch(look), "look");
      ctx.closeInspector(); // (one opened from the left panel, Page format…: Properties shows this block again)
    } else placeFromTemplates(ctx, action(look));
  };
  return (
    <div className="flex flex-col gap-3" data-match-templates="">
      <QuestionStyleSection ctx={ctx} type="match" />
      <hr aria-hidden className="my-1 border-line" />
      <div className="flex flex-col gap-2.5">
        {LOOKS.map(({ look, label }) => (
          <TemplateCard key={look} ctx={ctx} name={t(label)} on={current === look} target={!!target} data={{ "data-match-look": look }} drag={action(look)} onPick={() => pick(look)}>
            <LookPreview look={look} lang={lang} />
          </TemplateCard>
        ))}
      </div>
    </div>
  );
}

const LEFT = { fr: ["Le chat", "Le chien", "La vache"], ar: ["القط", "الكلب", "البقرة"] };
const RIGHT = { fr: ["le veau", "le chaton", "le chiot"], ar: ["العجل", "الهريرة", "الجرو"] };
const INK = "#111827";

// A small drawing of an answer style: three items a column, and what the student fills.
function LookPreview({ look, lang }: { look: MatchLook; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  const text = "text-[10px] leading-tight whitespace-nowrap";
  const dot = <span className="inline-block size-[5px] shrink-0 rounded-full bg-[#111827]" />;
  const box = <span className="inline-block h-[11px] w-[14px] shrink-0 rounded-[2px] border border-[#374151]" />;
  const framed = look === "cards";
  const cell = (s: string, k: string, extra = "") => <span key={k} className={`${text} flex items-center justify-center border-e border-b border-[#111827] ${extra}`}>{s}</span>;
  const columns = (
    <span className="flex w-full items-center justify-between gap-2">
      <span className="flex flex-col gap-0.5">
        {LEFT[lang].map((w, i) => (
          <span key={w} className={`flex items-center justify-end gap-1 ${framed ? "rounded-[3px] border border-[#6b7280] px-1" : ""}`}>
            <span className={text}>{`${i + 1}. ${w}`}</span>
            {look === "box" && box}
            {(look === "dots" || framed) && dot}
          </span>
        ))}
      </span>
      <span className="flex flex-col gap-0.5">
        {RIGHT[lang].map((w, i) => (
          <span key={w} className={`flex items-center gap-1 ${framed ? "rounded-[3px] border border-[#6b7280] px-1" : ""}`}>
            {(look === "dots" || framed) && dot}
            <span className={text}>{`${String.fromCharCode(97 + i)}. ${w}`}</span>
          </span>
        ))}
      </span>
    </span>
  );
  let under: ReactNode = null;
  if (look === "table")
    under = (
      <span className="mt-1 grid w-24 grid-cols-3 border-s border-t border-[#111827]">
        {["1", "2", "3"].map((s) => cell(s, s, "bg-[#f3f4f6] font-semibold"))}
        {["1", "2", "3"].map((s) => cell("", `e${s}`, "h-3"))}
      </span>
    );
  else if (look === "grid")
    under = (
      <span className="mt-1 grid w-20 grid-cols-4 border-s border-t border-[#111827]">
        {["", "a", "b", "c"].map((s, k) => cell(s, `h${k}`, "h-3 bg-[#f3f4f6] font-semibold"))}
        {["1", "2", "3"].flatMap((r) => [cell(r, `r${r}`, "h-3 bg-[#f3f4f6] font-semibold"), ...[0, 1, 2].map((c) => cell("", `${r}${c}`, "h-3"))])}
      </span>
    );
  else if (look === "line")
    under = (
      <span className={`${text} mt-1 flex gap-3`}>
        {["1", "2", "3"].map((s) => (
          <span key={s} className="flex items-end gap-0.5">
            {`${s} ${rtl ? "←" : "→"}`}
            <span className="mb-[2px] w-4 border-b border-dotted border-[#111827]" />
          </span>
        ))}
      </span>
    );
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full flex-col" style={{ color: INK }}>
      {columns}
      {under}
    </span>
  );
}
