"use client";
// The HLA family in a window at the side (as the course's table): each child, its two haplotypes, how many it shares
// with child 1; and what that means for a graft.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { HAPLO_COLOR } from "./family";
import { CHILDREN, childAt, compareAt, shared } from "./timing";

type Lang = "en" | "fr" | "ar";
export const FAMILY_TITLE: Tx = { en: "HLA in the family", fr: "Le HLA dans la famille", ar: "الـ HLA في العائلة" };
const H = {
  child: { en: "Child", fr: "Enfant", ar: "الابن" },
  haplo: { en: "Haplotypes", fr: "Haplotypes", ar: "الأنماط الفردانية" },
  common: { en: "Shared with child 1", fr: "En commun avec l'enfant 1", ar: "المشترك مع الابن 1" },
  note: {
    en: "Father a/b, mother c/d. A child gets one haplotype from each: ac, ad, bc or bd, each 1 time in 4.",
    fr: "Père a/b, mère c/d. Un enfant reçoit un haplotype de chacun : ac, ad, bc ou bd, chacun 1 fois sur 4.",
    ar: "الأب a/b، الأم c/d. يتلقى الابن نمطا فردانيا من كل منهما: ac أو ad أو bc أو bd، كل منها باحتمال 1 من 4.",
  },
} satisfies Record<string, Tx>;

const snap = () => {
  const t = clock.get().t;
  return `${CHILDREN.filter((_, i) => childAt(i, t) > 0.95).length}|${compareAt(t) > 0.5 ? 1 : 0}`;
};
const cell = (i: number, blank: boolean) => (blank || i === 0 ? (i === 0 ? "—" : "") : `${shared(CHILDREN[0], CHILDREN[i])} / 2`);

export function FamilyPanel() {
  const lang = useLang();
  const [n, cmp] = useSyncExternalStore(clock.subscribe, snap, () => "0|0").split("|").map(Number);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-family">
      <p className="text-[12px] text-(--b-ink-2)" dir="auto">
        {tx(H.note, lang)}
      </p>
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="text-(--b-soft)">
            {[H.child, H.haplo, H.common].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold" dir="auto">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CHILDREN.slice(0, Math.max(n, 1)).map((pair, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              <td className="py-1 pe-1">{i + 1}</td>
              <td className="py-1 pe-1 font-semibold" dir="ltr">
                {pair.map((h) => (
                  <span key={h} style={{ color: HAPLO_COLOR[h] }}>
                    {h}
                  </span>
                ))}
              </td>
              <td className="py-1 pe-1 tabular-nums">{cell(i, !cmp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: what each shares with child 1, left for the students) */
export function familyOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-self-family",
    name: tx(FAMILY_TITLE, lang),
    cells: [[H.child, H.haplo, H.common].map((h) => tx(h, lang)), ...CHILDREN.map((pair, i) => [String(i + 1), pair.join(""), cell(i, blank)])],
  };
}
