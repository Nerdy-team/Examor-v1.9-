"use client";
// Photosynthesis, lesson 2 — Jagendorf's results: the pH the thylakoids soaked in, the pH they were moved to, with
// ADP + Pi, in the dark, and whether ATP was made. The same table goes to an exam (blank: the ATP column).

import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";

type Lang = "en" | "fr" | "ar";
export const JAG_TITLE: Tx = { en: "Jagendorf's results", fr: "Résultats de Jagendorf", ar: "نتائج جاجندورف" };
const W = {
  inside: { en: "pH of the soak (inside)", fr: "pH du trempage (intérieur)", ar: "⁦pH⁩ وسط الغمر (الداخل)" },
  outside: { en: "pH after the move (outside)", fr: "pH après transfert (extérieur)", ar: "⁦pH⁩ بعد النقل (الخارج)" },
  adp: { en: "ADP + Pi", fr: "ADP + Pi", ar: "⁦ADP + Pi⁩" },
  light: { en: "Light", fr: "Lumière", ar: "الضوء" },
  atp: { en: "ATP made", fr: "ATP produit", ar: "إنتاج ⁦ATP⁩" },
  yes: { en: "yes", fr: "oui", ar: "نعم" },
  no: { en: "no", fr: "non", ar: "لا" },
} satisfies Record<string, Tx>;

/** the two beakers: soaked at pH 4, moved to pH 8 or to pH 4, with ADP + Pi, in the dark */
export const JAG_ROWS = [
  { inside: 4, outside: 8, atp: true },
  { inside: 4, outside: 4, atp: false },
];
const head = (lang: Lang) => [tx(W.inside, lang), tx(W.outside, lang), tx(W.adp, lang), tx(W.light, lang), tx(W.atp, lang)];
const rows = (lang: Lang, blank: boolean) => JAG_ROWS.map((r) => [String(r.inside), String(r.outside), tx(W.yes, lang), tx(W.no, lang), blank ? "" : tx(r.atp ? W.yes : W.no, lang)]);

export function JagPanel() {
  const lang = useLang();
  return (
    <div className="px-3 pb-3" data-testid="bio-photo-jag">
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
          {rows(lang, false).map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              {r.map((c, j) => (
                <td key={j} className={`px-1 py-1.5 tabular-nums ${j === 4 && JAG_ROWS[i].atp ? "font-bold text-[#ffe14d]" : ""}`}>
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

/** the table for an exam (blank: the ATP column) */
export function jagOut(lang: Lang, blank: boolean) {
  return { id: "bio-photo-jag", name: tx(JAG_TITLE, lang), cells: [head(lang), ...rows(lang, blank)] };
}
