"use client";
// A lesson's own windows at the side (Chargaff's results, calculations…), at the levels they belong to and from their
// moment of the lesson on: each scrolls when the screen is short, folds to its title, and closes (its switch in the top
// bar opens it again).

import { BarChart3, Calculator, ChevronDown, Droplets, PersonStanding, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { useAfter } from "../core/clock";
import type { Lesson } from "../core/lesson";
import { useView, view } from "../core/view";
import { tx, useLang } from "../i18n";
import { STRINGS } from "../strings";
import { AddTable } from "./AddTable";

type PanelDef = NonNullable<Lesson["panels"]>[number];

export const PANEL_ICON = { chart: BarChart3, calc: Calculator, ph: Droplets, bench: SlidersHorizontal, body: PersonStanding } as const;

/** whether a window of the lesson can be shown now (its level, its moment) */
export function usePanelHere(p: PanelDef): boolean {
  const level = useView((v) => v.level);
  const time = useAfter(p.from ?? 0);
  const over = useAfter(p.until ?? Infinity);
  return time && !over && p.levels.includes(level);
}

export function SidePanels({ lesson }: { lesson: Lesson }) {
  return (
    <>
      {lesson.panels?.map((p) => (
        <SidePanel key={p.id} p={p} />
      ))}
    </>
  );
}

function SidePanel({ p }: { p: PanelDef }) {
  const lang = useLang();
  const s = STRINGS[lang];
  const here = usePanelHere(p);
  const open = useView((v) => !v.panelsShut.includes(p.id));
  const [folded, setFolded] = useState(false);
  if (!here || !open) return null;
  const Icon = PANEL_ICON[p.icon];
  return (
    <section
      className="bio-card bio-glass pointer-events-auto flex max-h-full min-h-0 shrink flex-col overflow-hidden rounded-2xl"
      style={{ width: p.width ?? 360 }}
      aria-label={tx(p.name, lang)}
      data-testid={`bio-panel-${p.id}`}
    >
      <header className="flex shrink-0 items-center gap-2 px-3 pt-2.5 pb-2">
        <Icon size={15} strokeWidth={2.2} className="text-(--b-soft)" />
        <h2 className="flex-1 text-[13.5px] font-semibold" dir="auto">
          {tx(p.name, lang)}
        </h2>
        {p.table && <AddTable make={(blank) => p.table!(lang, blank)} />}
        <button
          type="button"
          aria-expanded={!folded}
          title={tx(p.name, lang)}
          onClick={() => setFolded((f) => !f)}
          className="grid h-6 w-6 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)"
          data-testid={`bio-panel-fold-${p.id}`}
        >
          <ChevronDown size={15} strokeWidth={2.4} className={folded ? "-rotate-90 rtl:rotate-90" : ""} />
        </button>
        <button
          type="button"
          aria-label={s.close}
          title={s.close}
          onClick={() => view.showPanel(p.id, false)}
          className="grid h-6 w-6 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)"
          data-testid={`bio-panel-close-${p.id}`}
        >
          <X size={14} strokeWidth={2.4} />
        </button>
      </header>
      {!folded && (
        <div className="min-h-0 overflow-y-auto">
          <p.Panel />
        </div>
      )}
    </section>
  );
}
