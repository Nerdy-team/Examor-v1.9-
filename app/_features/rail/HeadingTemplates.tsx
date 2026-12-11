"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import { DECOR_ACCENT, DEFAULT_ACCENT, headingPoints, lighten, shade, stretchArabic } from "@/app/_lib/headingDesigns";
import { DRAG_MIME, type ToolAction } from "@/app/_lib/tools";
import type { HeadingDecor, TextBlock } from "@/app/_lib/types";

// The templates of a Task title, in the order of the gallery: the designs added from the teacher's examples first, then the
// older looks.
const DESIGNS: { decor: HeadingDecor; label: string }[] = [
  { decor: "numbox", label: "Number box" },
  { decor: "arrow", label: "Arrow" },
  { decor: "scroll", label: "Scroll" },
  { decor: "target", label: "Target" },
  { decor: "ornament", label: "Ornaments" },
  { decor: "button", label: "Button" },
  { decor: "thinline", label: "Thin underline" },
  { decor: "plain", label: "Plain" },
  { decor: "underline", label: "Underline" },
  { decor: "bar", label: "Side bar" },
  { decor: "band", label: "Band" },
  { decor: "pill", label: "Pill" },
  { decor: "boxed", label: "Box" },
  { decor: "rule", label: "Line" },
];

// What a template sets on a title: its design, the colour it starts in, and the points for the design that shows them.
function patchFor(decor: HeadingDecor): Partial<TextBlock> {
  return { decor, accent: DECOR_ACCENT[decor], ...(decor === "ornament" ? { showPoints: true } : {}) };
}

// The Templates tab of Task title. With a title selected on the page, a template changes its design (its words stay); else it
// puts a new title on the page (numbered after the others: "Exercice 2 :"). Either way the panel then turns to Properties.
export function HeadingTemplates({ ctx }: { ctx: Ctx }) {
  const { t, shell, doc } = ctx;
  const lang = doc.meta.lang;
  const picked = doc.blocks.find((b) => b.id === ctx.selection);
  const target = picked?.type === "text" && picked.style !== "body" ? picked : null;
  const current = target ? (target.decor ?? "plain") : null;

  const actionFor = (decor: HeadingDecor): ToolAction => ({
    kind: "block",
    type: "text",
    // (the number box writes the number itself: its words are only "Exercice" / "التمرين")
    preset: { style: "heading", ...patchFor(decor), ...(decor === "numbox" ? { text: lang === "ar" ? "التمرين" : "Exercice" } : {}) },
  });
  const pick = (decor: HeadingDecor) => {
    if (target) {
      shell.updateBlock(target.id, patchFor(decor), "decor");
      ctx.closeInspector();
      shell.setRightTab("properties");
    } else shell.runTool(actionFor(decor));
  };

  return (
    <div className="flex flex-col gap-2.5" data-heading-templates="">
      {DESIGNS.map(({ decor, label }) => {
        const name = t(label);
        const action = actionFor(decor);
        return (
          <button
            key={decor}
            type="button"
            data-model={name}
            data-decor={decor}
            aria-pressed={current === decor}
            onClick={() => pick(decor)}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_MIME, JSON.stringify(action));
              e.dataTransfer.effectAllowed = "copy";
            }}
            title={target ? name : t("{label} — click or drag onto the page", { label: name })}
            className="group flex flex-col gap-1 text-start outline-none"
          >
            <span
              data-paper="" // (a piece of the page: white with dark ink in dark mode too)
              className={`flex h-14 w-full items-center overflow-hidden rounded-[12px] bg-white px-3 ring-1 transition-[box-shadow,transform] duration-150 group-hover:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-focus-visible:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-active:scale-[0.98] ${
                current === decor ? "shadow-[0_0_0_2px_var(--color-accent,#0071e3)] ring-transparent" : "ring-line"
              }`}
            >
              <Preview decor={decor} lang={lang} />
            </span>
            <span className={`truncate px-0.5 text-xs ${current === decor ? "font-medium text-accent-strong" : "text-ink"}`}>{name}</span>
          </button>
        );
      })}
    </div>
  );
}

const LEAF = "M10 8C13 2.5 19.5 2.5 24 8C19.5 13.5 13 13.5 10 8ZM9 9C7 13 3.5 14 1 12.5C3 11.5 6 10.3 9 9Z";
const CURL = "M10 8C6.5 8 3.5 5.5 4.2 3.2C4.9 1.2 7.8 1.6 7.4 3.8";

// A leaf of the ornaments design, its tip towards the words.
function Leaf({ color, flip }: { color: string; flip: boolean }) {
  return (
    <svg viewBox="0 0 24 16" width={21} height={14} aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined} className="shrink-0">
      <path d={LEAF} fill={color} />
      <path d={CURL} fill="none" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
    </svg>
  );
}

// A small drawing of a design, with the words a new title would have, in the exam's language.
function Preview({ decor, lang }: { decor: HeadingDecor; lang: "fr" | "ar" }) {
  const rtl = lang === "ar";
  const accent = DECOR_ACCENT[decor] ?? DEFAULT_ACCENT;
  const words = rtl ? "التمرين الأول :" : "Exercice 1 :";
  const stretched = rtl ? stretchArabic(words) : words;
  const bold = "text-[13px] font-bold whitespace-nowrap";
  const ink = { color: "#111827" } satisfies CSSProperties;
  // (in reading order: the leaf / arrow before the words points towards them)
  const towardsWords = rtl;
  let body: ReactNode;
  switch (decor) {
    case "numbox":
      body = (
        <span className="flex items-stretch gap-1.5">
          <span className={`${bold} px-2.5 py-1`} style={{ ...ink, background: lighten(accent, 0.84) }}>{rtl ? "التمرين" : "Exercice"}</span>
          <span className={`${bold} px-2 py-1 text-white`} style={{ background: accent }}>01</span>
        </span>
      );
      break;
    case "arrow":
      body = (
        <span className="flex items-center gap-2">
          <svg viewBox="0 0 10 10" width={9} height={9} aria-hidden className="shrink-0">
            <path d={towardsWords ? "M10 0L0 5L10 10Z" : "M0 0L10 5L0 10Z"} fill={accent} />
          </svg>
          <span className={bold} style={{ color: accent }}>{stretched}</span>
        </span>
      );
      break;
    case "scroll":
      body = (
        <span className="flex w-full items-center">
          <span className="relative px-6 py-1.5">
            <span className="absolute inset-y-0 inset-x-1.5 border-[1.5px]" style={{ borderColor: shade(accent, 0.55), background: `linear-gradient(90deg, ${lighten(accent, 0.45)}, ${lighten(accent, 0.8)})` }} />
            <span className="absolute -top-1 bottom-0 end-0.5 w-2.5 rounded-full border-[1.5px]" style={{ borderColor: shade(accent, 0.55), background: lighten(accent, 0.6) }} />
            <span className="absolute top-0 -bottom-1 start-0.5 w-2.5 rounded-full border-[1.5px]" style={{ borderColor: shade(accent, 0.55), background: lighten(accent, 0.35) }} />
            <span className={`${bold} relative`} style={ink}>{words}</span>
          </span>
          <span className="h-[1.5px] flex-1" style={{ background: shade(accent, 0.55) }} />
        </span>
      );
      break;
    case "target":
      body = (
        <span className="flex items-center gap-2">
          <span className="grid size-[11px] shrink-0 place-items-center rounded-full border-[1.5px]" style={{ borderColor: accent }}>
            <span className="size-[5px] rounded-full" style={{ background: accent }} />
          </span>
          <span className={bold} style={{ color: accent }}>{stretched}</span>
        </span>
      );
      break;
    case "ornament":
      body = (
        <span className="flex items-center gap-1.5">
          <Leaf color={accent} flip={towardsWords} />
          <span className={bold} style={ink}>{`${words} ${headingPoints(6, lang)}`}</span>
          <Leaf color={accent} flip={!towardsWords} />
        </span>
      );
      break;
    case "button":
      body = <span className={`${bold} rounded-md px-3 py-1 text-white shadow-[0_1px_2px_rgb(0_0_0/0.2)]`} style={{ background: accent, border: `1px solid ${shade(accent, 0.3)}` }}>{words}</span>;
      break;
    case "thinline":
      body = <span className={`${bold} border-b`} style={{ ...ink, borderColor: accent }}>{words}</span>;
      break;
    case "underline":
      body = <span className={`${bold} border-b-[3px] pb-px`} style={{ ...ink, borderColor: accent }}>{words}</span>;
      break;
    case "bar":
      body = <span className={`${bold} border-s-[3px] ps-1.5`} style={{ ...ink, borderColor: accent }}>{words}</span>;
      break;
    case "band":
      body = <span className={`${bold} w-full rounded px-2 py-1 text-white`} style={{ background: accent }}>{words}</span>;
      break;
    case "pill":
      body = <span className={`${bold} rounded-full px-3 py-0.5 text-white`} style={{ background: accent }}>{words}</span>;
      break;
    case "boxed":
      body = <span className={`${bold} w-full rounded border-[1.5px] px-2 py-0.5`} style={{ ...ink, borderColor: accent, background: `${accent}14` }}>{words}</span>;
      break;
    case "rule":
      body = (
        <span className="flex w-full items-center gap-2">
          <span className={bold} style={ink}>{words}</span>
          <span className="h-px flex-1" style={{ background: accent }} />
        </span>
      );
      break;
    default:
      body = <span className={bold} style={ink}>{words}</span>;
  }
  return (
    <span dir={rtl ? "rtl" : "ltr"} className="flex w-full items-center">
      {body}
    </span>
  );
}
