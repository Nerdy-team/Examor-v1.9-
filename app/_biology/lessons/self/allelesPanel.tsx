"use client";
// The alleles of the HLA genes in a window at the side (the course's table): each gene, its class, its number of
// alleles (IMGT/HLA, 2012), filled as each bar rises; it can go to an exam (blank: the numbers left for the students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { CMH1_COLOR, CMH2_COLOR } from "../immunity/cells";
import { fmt } from "./alleles";
import { ALLELES, barAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const ALLELES_TITLE: Tx = { en: "Alleles of the HLA genes", fr: "Allèles des gènes HLA", ar: "أليلات مورثات HLA" };
const H = {
  gene: { en: "Gene", fr: "Gène", ar: "المورثة" },
  cls: { en: "Class", fr: "Classe", ar: "الصنف" },
  n: { en: "Number of alleles", fr: "Nombre d'allèles", ar: "عدد الأليلات" },
  source: { en: "IMGT/HLA database, 2012.", fr: "Base IMGT/HLA, 2012.", ar: "قاعدة IMGT/HLA، 2012." },
} satisfies Record<string, Tx>;

const snap = () => ALLELES.filter((_, i) => barAt(i, clock.get().t) > 0.95).length;
const row = (i: number, blank: boolean) => {
  const a = ALLELES[i];
  return [`HLA-${a.gene}`, a.classII ? "II" : "I", blank ? "" : fmt(a.n)];
};

export function AllelesPanel() {
  const lang = useLang();
  const n = useSyncExternalStore(clock.subscribe, snap, () => ALLELES.length);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-alleles">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="text-(--b-soft)">
            {[H.gene, H.cls, H.n].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold" dir="auto">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ALLELES.map((a, i) => (
            <tr key={a.gene} className="border-t border-(--b-sep)">
              <td className="py-1 pe-1 font-semibold" dir="ltr" style={{ color: a.classII ? CMH2_COLOR : CMH1_COLOR }}>
                HLA-{a.gene}
              </td>
              <td className="py-1 pe-1">{a.classII ? "II" : "I"}</td>
              <td className="py-1 pe-1 tabular-nums" dir="ltr">
                {i < n ? fmt(a.n) : "…"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[11px] text-(--b-soft)" dir="auto">
        {tx(H.source, lang)}
      </p>
    </div>
  );
}

/** the table for an exam (blank: the numbers left for the students) */
export function allelesOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-self-alleles",
    name: tx(ALLELES_TITLE, lang),
    cells: [[H.gene, H.cls, H.n].map((h) => tx(h, lang)), ...ALLELES.map((_, i) => row(i, blank))],
  };
}
