"use client";
// The specificity test in a window at the side (the course's table): each well, the cells put with the LTc (taken from a
// mouse infected with virus X), and whether they were destroyed. It can go to an exam (blank: the results left for the
// students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { WELL_CELLS } from "./killing";
import { specificityAt, type WellId, WELLS } from "./timing";

type Lang = "en" | "fr" | "ar";
export const SPECIFICITY_TITLE: Tx = { en: "Specificity of the LTc", fr: "Spécificité des LTc", ar: "نوعية اللمفاويات LTc" };
const H = {
  well: { en: "Well", fr: "Puits", ar: "الحوض" },
  cells: { en: "Target cells (with LTc of a mouse infected with X)", fr: "Cellules cibles (avec les LTc d'une souris infectée par X)", ar: "الخلايا الهدف (مع LTc فأر مصاب بـ X)" },
  result: { en: "Result", fr: "Résultat", ar: "النتيجة" },
} satisfies Record<string, Tx>;
const CELLS: Record<WellId, Tx> = {
  1: { en: "infected with X, same CMH", fr: "infectées par X, même CMH", ar: "مصابة بـ X، نفس CMH" },
  2: { en: "infected with X, other CMH", fr: "infectées par X, CMH différent", ar: "مصابة بـ X، CMH مختلف" },
  3: { en: "infected with Y, same CMH", fr: "infectées par Y, même CMH", ar: "مصابة بـ Y، نفس CMH" },
};
const LYSIS: Tx = { en: "lysis", fr: "lyse", ar: "تحلل" };
const NONE: Tx = { en: "no lysis", fr: "pas de lyse", ar: "لا تحلل" };
const snap = () => specificityAt(clock.get().t).results;

export function SpecificityPanel() {
  const lang = useLang();
  const done = useSyncExternalStore(clock.subscribe, snap, () => true);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-cell-specificity">
      <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.well, H.cells, H.result].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WELLS.map((w) => (
            <tr key={w} className="border-t border-(--b-sep)">
              <td className="py-1 pe-1 font-semibold">{w}</td>
              <td className="py-1 pe-1">
                {tx(CELLS[w], lang)}
              </td>
              <td className="py-1 pe-1 whitespace-nowrap" style={{ color: done ? (WELL_CELLS[w].kills ? "#ff6b62" : "#30d158") : undefined }}>
                {done ? tx(WELL_CELLS[w].kills ? LYSIS : NONE, lang) : "…"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the results) */
export function specificityOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-cellular-specificity",
    name: tx(SPECIFICITY_TITLE, lang),
    cells: [[H.well, H.cells, H.result].map((h) => tx(h, lang)), ...WELLS.map((w) => [String(w), tx(CELLS[w], lang), blank ? "" : tx(WELL_CELLS[w].kills ? LYSIS : NONE, lang)])],
  };
}
