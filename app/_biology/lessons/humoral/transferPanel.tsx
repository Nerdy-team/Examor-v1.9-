"use client";
// The serum-transfer experiment's results in a window at the side (as the course's table): each mouse, what it was
// given, what became of it; filled as each result is seen. It can go to an exam (blank: the results for the students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { FATE, knownAt, mouseAt, STEPS } from "./timing";
import { GIVEN, W } from "./transfer";

type Lang = "en" | "fr" | "ar";
export const TRANSFER_TITLE: Tx = { en: "Serum transfer: results", fr: "Transfert de sérum : résultats", ar: "نقل المصل: النتائج" };
const H = {
  mouse: { en: "Mouse", fr: "Souris", ar: "الفأر" },
  given: { en: "Injected", fr: "Injecté", ar: "ما حُقن" },
  result: { en: "Result", fr: "Résultat", ar: "النتيجة" },
} satisfies Record<string, Tx>;

const snap = () => {
  const t = clock.get().t;
  return STEPS.map((_, i) => (knownAt(i, t) ? 2 : mouseAt(i, t).here > 0.5 ? 1 : 0)).join("");
};
const result = (i: number, lang: Lang) => tx(FATE[i] === "dies" ? W.dies : W.lives, lang);

export function TransferPanel() {
  const lang = useLang();
  const s = useSyncExternalStore(clock.subscribe, snap, () => "0000");
  return (
    <div className="px-3 pb-3" data-testid="bio-transfer">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="text-(--b-soft)">
            {[H.mouse, H.given, H.result].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold" dir="auto">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {STEPS.map((_, i) =>
            s[i] === "0" ? null : (
              <tr key={i} className="border-t border-(--b-sep)">
                <td className="py-1 pe-1">{i + 1}</td>
                <td className="py-1 pe-1" dir="auto">
                  {tx(GIVEN[i], lang)}
                </td>
                <td className="py-1 pe-1 font-semibold" dir="auto" style={{ color: FATE[i] === "dies" ? "#ff453a" : "#30d158" }}>
                  {s[i] === "2" ? result(i, lang) : "…"}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

/** the results for an exam (blank: what became of each mouse, left for the students) */
export function transferOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-humoral-transfer",
    name: tx(TRANSFER_TITLE, lang),
    cells: [[H.mouse, H.given, H.result].map((h) => tx(h, lang)), ...STEPS.map((_, i) => [String(i + 1), tx(GIVEN[i], lang), blank ? "" : result(i, lang)])],
  };
}
