"use client";
// The grafts' results, in a window at the side (as the course's table): each graft, its donor, its receiver, what
// became of it; a row appears once its experiment is over.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { GRAFT_STEPS, GRAFTS, type GraftStep, graftAt, graftState, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const GRAFTS_TITLE: Tx = { en: "Skin grafts: the results", fr: "Greffes de peau : les résultats", ar: "طعوم الجلد: النتائج" };
const H = {
  graft: { en: "Graft", fr: "Greffe", ar: "الطعم" },
  donor: { en: "Donor", fr: "Donneur", ar: "المانح" },
  receiver: { en: "Receiver", fr: "Receveur", ar: "المستقبِل" },
  result: { en: "Result", fr: "Résultat", ar: "النتيجة" },
  strain: { en: "strain", fr: "lignée", ar: "سلالة" },
} satisfies Record<string, Tx>;
const RESULT: Record<GraftStep, Tx> = {
  same: { en: "accepted", fr: "acceptée", ar: "يُقبل" },
  other: { en: "rejected about day 10", fr: "rejetée vers le 10e jour", ar: "يُرفض حوالي اليوم 10" },
  second: { en: "rejected about day 5 (faster)", fr: "rejetée vers le 5e jour (plus vite)", ar: "يُرفض حوالي اليوم 5 (أسرع)" },
  third: { en: "rejected about day 10", fr: "rejetée vers le 10e jour", ar: "يُرفض حوالي اليوم 10" },
};
const NTH: Record<GraftStep, Tx> = {
  same: { en: "1st", fr: "1re", ar: "1" },
  other: { en: "2nd", fr: "2e", ar: "2" },
  second: { en: "3rd (again B)", fr: "3e (de nouveau B)", ar: "3 (من B مرة أخرى)" },
  third: { en: "4th", fr: "4e", ar: "4" },
};

/** a graft's result is known once the scene shows it (rejected: fallen off; accepted: past day 9) */
function decided(s: GraftStep, t: number): boolean {
  const sp = span(s);
  if (t >= sp.end) return true;
  if (t < sp.start) return false;
  const g = GRAFTS[s];
  const { day } = graftAt(t);
  return g.rejectDay === null ? day > 9 : graftState(g.rejectDay, day) >= 1.9;
}
/** the grafts begun, and those whose result is known */
const doneSnap = () => {
  const t = clock.get().t;
  return `${GRAFT_STEPS.filter((s) => t >= span(s).start).length}|${GRAFT_STEPS.filter((s) => decided(s, t)).length}`;
};

function row(s: GraftStep, lang: Lang, blank: boolean): string[] {
  return [tx(NTH[s], lang), `${tx(H.strain, lang)} ${GRAFTS[s].donor}`, `${tx(H.strain, lang)} A`, blank ? "" : tx(RESULT[s], lang)];
}

export function GraftPanel() {
  const lang = useLang();
  const [begun, n] = useSyncExternalStore(clock.subscribe, doneSnap, () => "1|0").split("|").map(Number);
  return (
    <div className="px-3 pb-3" data-testid="bio-grafts">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="text-(--b-soft)">
            {[H.graft, H.donor, H.receiver, H.result].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold" dir="auto">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {GRAFT_STEPS.slice(0, Math.max(1, begun)).map((s, i) => (
            <tr key={s} className="border-t border-(--b-sep)">
              {row(s, lang, i >= n).map((c, j) => (
                <td key={j} className="py-1 pe-1" dir="auto" style={j === 3 ? { color: GRAFTS[s].rejectDay === null ? "#30d158" : "#ff453a" } : undefined}>
                  {c || "…"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the results for an exam (blank: what became of each graft, left for the students) */
export function graftsOut(lang: Lang, blank: boolean) {
  return { id: "bio-self-grafts", name: tx(GRAFTS_TITLE, lang), cells: [[H.graft, H.donor, H.receiver, H.result].map((h) => tx(h, lang)), ...GRAFT_STEPS.map((s) => row(s, lang, blank))] };
}
