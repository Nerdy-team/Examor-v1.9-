"use client";
// Photosynthesis, lesson 2 — Ruben's results: the share of ¹⁸O in the water, the CO₂ and the O₂ given off, for each
// flask. The same table goes to an exam (blank: the O₂ column, for the students).

import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { HEAVY_COLOR, RUBEN } from "./ruben";

type Lang = "en" | "fr" | "ar";
export const RUBEN_TITLE: Tx = { en: "Ruben's results", fr: "Résultats de Ruben", ar: "نتائج روبن" };
const W = {
  flask: { en: "Flask", fr: "Ballon", ar: "الدورق" },
  water: { en: "¹⁸O in the water (%)", fr: "¹⁸O dans l'eau (%)", ar: "⁦¹⁸O⁩ في الماء (%)" },
  co2: { en: "¹⁸O in the CO₂ (%)", fr: "¹⁸O dans le CO₂ (%)", ar: "⁦¹⁸O⁩ في ⁦CO₂⁩ (%)" },
  o2: { en: "¹⁸O in the O₂ given off (%)", fr: "¹⁸O dans l'O₂ dégagé (%)", ar: "⁦¹⁸O⁩ في ⁦O₂⁩ المطروح (%)" },
} satisfies Record<string, Tx>;

const rows = (lang: Lang, blank: boolean) => RUBEN.map((r, i) => [String(i + 1), r.water.toFixed(2), r.co2.toFixed(2), blank ? "" : r.o2.toFixed(2)]);
const head = (lang: Lang) => [tx(W.flask, lang), tx(W.water, lang), tx(W.co2, lang), tx(W.o2, lang)];

export function RubenPanel() {
  const lang = useLang();
  return (
    <div className="px-3 pb-3" data-testid="bio-photo-ruben">
      <table className="w-full border-collapse text-[12px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {head(lang).map((h) => (
              <th key={h} className="px-1 py-1 text-start align-bottom font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows(lang, false).map((r) => (
            <tr key={r[0]} className="border-t border-(--b-sep)">
              {r.map((c, j) => (
                <td key={j} className="px-1 py-1.5 tabular-nums" style={(r[0] === "1" && (j === 1 || j === 3)) || (r[0] === "2" && j === 2) ? { color: HEAVY_COLOR, fontWeight: 700 } : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the O₂ column) */
export function rubenOut(lang: Lang, blank: boolean) {
  return { id: "bio-photo-ruben", name: tx(RUBEN_TITLE, lang), cells: [head(lang), ...rows(lang, blank)] };
}
