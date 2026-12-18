"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { setSentence } from "@/app/_lib/blocks";
import { chainLetter, orderLook, type OrderShown } from "@/app/_lib/orderLooks";
import { plainText } from "@/app/_lib/richText";
import type { ToolAction } from "@/app/_lib/tools";
import type { OrderBlock } from "@/app/_lib/types";
import { QuestionStyleSection, TemplateCard, placeFromTemplates } from "./QuestionStyleTemplates";

// The ranked lists (the box before the items first: the default), then the two ways of showing a sentence's words.
const LIST: { look: OrderShown; label: string }[] = [
  { look: "box", label: "Box before" },
  { look: "boxEnd", label: "Box after" },
  { look: "circle", label: "Circles" },
  { look: "brackets", label: "Brackets" },
  { look: "dots", label: "Number on a line" },
  { look: "table", label: "Rank table" },
  { look: "chain", label: "Letters and arrows" },
];
const SENTENCE: { look: OrderShown; label: string }[] = [
  { look: "slashes", label: "Slashes" },
  { look: "tiles", label: "Word tiles" },
];

const isSentence = (look: OrderShown) => look === "slashes" || look === "tiles";

// What a look sets: the look, and the kind it belongs to. A list turned into a sentence takes its items' words as the sentence (as Kind
// in Properties does).
function lookPatch(look: OrderShown, b?: OrderBlock): Partial<OrderBlock> {
  const own = look === "box" || look === "slashes" ? undefined : look;
  if (!isSentence(look)) return { style: "list", look: own };
  const words = b && b.style !== "sentence" ? (setSentence(b, plainText(b.items.join(" "))) as Partial<OrderBlock>) : {};
  return { style: "sentence", look: own, ...words };
}

// A new block: a sentence starts with no words, as a new "Put in order" turned into a sentence by Kind does.
const action = (look: OrderShown): ToolAction => {
  const preset = lookPatch(look);
  if (preset.style === "list" && !preset.look) return { kind: "block", type: "order" };
  return { kind: "block", type: "order", preset: isSentence(look) ? { ...preset, items: [], order: [] } : preset };
};

// The Templates tab of Put in order: its frame (a titled box or none), then its answer styles, a list's then a sentence's. With a "Put in
// order" selected on the page, a look changes it (its words stay); else it puts a new one on the page. Either way the panel stays on
// Templates.
export function OrderTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "order" ? picked : null;
  const current = target ? orderLook(target) : null;

  const pick = (look: OrderShown) => {
    if (target) {
      shell.updateBlock(target.id, lookPatch(look, target), "look");
      ctx.closeInspector(); // (one opened from the left panel, Page format…: Properties shows this block again)
    } else placeFromTemplates(ctx, action(look));
  };
  const cards = (list: typeof LIST) =>
    list.map(({ look, label }) => (
      <TemplateCard key={look} ctx={ctx} name={t(label)} on={current === look} target={!!target} data={{ "data-order-look": look }} drag={action(look)} onPick={() => pick(look)}>
        <LookPreview look={look} lang={lang} />
      </TemplateCard>
    ));

  return (
    <div className="flex flex-col gap-3" data-order-templates="">
      <QuestionStyleSection ctx={ctx} type="order" />
      <h3 className="mt-2 px-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Steps to number")}</h3>
      <div className="flex flex-col gap-2.5">{cards(LIST)}</div>
      <h3 className="mt-2 px-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Words of a sentence")}</h3>
      <div className="flex flex-col gap-2.5">{cards(SENTENCE)}</div>
    </div>
  );
}

const STEPS = { fr: ["Germination", "Floraison", "Fruit"], ar: ["الإنتاش", "الإزهار", "الثمرة"] };
const WORDS = { fr: ["joue", "Le chat", "au jardin"], ar: ["يلعب", "القط", "في الحديقة"] };
const INK = "#111827";

// A small drawing of an answer style, with three example items in the exam's language.
function LookPreview({ look, lang }: { look: OrderShown; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  const text = "text-[10.5px] leading-tight whitespace-nowrap";
  const box = <span className="inline-block size-[11px] shrink-0 rounded-[2px] border border-[#374151]" />;
  let body: ReactNode;
  if (look === "slashes") body = <span className={text}>{WORDS[lang].join("  /  ")}</span>;
  else if (look === "tiles")
    body = (
      <span className="flex gap-1.5">
        {WORDS[lang].map((w) => (
          <span key={w} className={`${text} rounded-[4px] border border-[#6b7280] bg-[#f9fafb] px-1.5 py-0.5`}>{w}</span>
        ))}
      </span>
    );
  else if (look === "table")
    body = (
      <span className="grid w-full grid-cols-3 border-s border-t border-[#111827]">
        {STEPS[lang].map((w) => <span key={w} className={`${text} truncate border-e border-b border-[#111827] px-1 py-1 text-center`}>{w}</span>)}
        {STEPS[lang].map((w) => <span key={`r${w}`} className="h-3.5 border-e border-b border-[#111827]" />)}
      </span>
    );
  else
    body = (
      <span className="flex w-full flex-col gap-0.5">
        {STEPS[lang].map((w, i) => (
          <span key={w} className="flex items-center gap-1.5">
            {look === "box" && box}
            {look === "circle" && <span className="inline-block size-[11px] shrink-0 rounded-full border border-[#374151]" />}
            {look === "brackets" && <span className={`${text} shrink-0`}>(&nbsp;&nbsp;&nbsp;)</span>}
            {look === "dots" && <span className="w-4 shrink-0 border-b border-dotted border-[#111827]" />}
            {look === "chain" && <span className={`${text} shrink-0 font-semibold`}>{`${chainLetter(i, lang)})`}</span>}
            <span className={text}>{w}</span>
            {look === "boxEnd" && (
              <span className="ms-auto flex items-center gap-1">
                <span className="w-6 border-b border-dotted border-slate-300" />
                {box}
              </span>
            )}
          </span>
        ))}
        {look === "chain" && (
          <span className={`${text} mt-0.5 flex items-center gap-1 text-[#374151]`}>
            {box}
            {rtl ? "←" : "→"}
            {box}
            {rtl ? "←" : "→"}
            {box}
          </span>
        )}
      </span>
    );
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full" style={{ color: INK }}>
      {body}
    </span>
  );
}
