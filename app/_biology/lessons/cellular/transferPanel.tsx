"use client";
// The transfer experiment in a window at the side (the course's table): each mouse, what it received, what became of it
// after the virulent bacillus; filled as the experiment goes. It can go to an exam (blank: the results left for the
// students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { resultAt } from "./bench";
import { MICE, type MouseId, stepU } from "./timing";

type Lang = "en" | "fr" | "ar";
export const TRANSFER_TITLE: Tx = { en: "Lymphocyte transfer", fr: "Transfert de lymphocytes", ar: "نقل اللمفاويات" };
const H = {
  mouse: { en: "Mouse", fr: "Souris", ar: "الفأر" },
  got: { en: "Received", fr: "A reçu", ar: "تلقى" },
  after: { en: "After the virulent bacillus", fr: "Après le bacille virulent", ar: "بعد العصية الممرضة" },
} satisfies Record<string, Tx>;
const GOT: Record<MouseId, Tx> = {
  A: { en: "BCG", fr: "BCG", ar: "لقاح BCG" },
  B: { en: "serum of A", fr: "sérum de A", ar: "مصل A" },
  C: { en: "T lymphocytes of A", fr: "lymphocytes T de A", ar: "لمفاويات T من A" },
};
const AFTER: Record<MouseId, Tx> = {
  A: { en: "—", fr: "—", ar: "—" },
  B: { en: "tuberculosis", fr: "tuberculose", ar: "السل" },
  C: { en: "healthy (protected)", fr: "en bonne santé (protégée)", ar: "سليم (محمي)" },
};
/** how far the experiment has gone: 0 nothing, 1 A given the BCG, 2 B and C given A's serum and cells, 3 the results */
const stageAt = (t: number) => (resultAt(t).ill > 0.7 ? 3 : stepU("split", t) >= 12.4 ? 2 : stepU("bcg", t) >= 5.2 ? 1 : 0);
const snap = () => stageAt(clock.get().t);
const shown = (m: MouseId, stage: number) => (m === "A" ? stage >= 1 : stage >= 2);

export function TransferPanel() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, snap, () => 3);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-cell-transfer">
      <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.mouse, H.got, H.after].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MICE.map((m) => (
            <tr key={m} className="border-t border-(--b-sep)">
              <td className="py-1 pe-1 font-semibold">{m}</td>
              <td className="py-1 pe-1">
                {shown(m, stage) ? tx(GOT[m], lang) : "…"}
              </td>
              <td className="py-1 pe-1" style={{ color: stage >= 3 ? (m === "B" ? "#ff6b62" : m === "C" ? "#30d158" : undefined) : undefined }}>
                {stage >= 3 ? tx(AFTER[m], lang) : "…"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: what became of each mouse) */
export function transferOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-cellular-transfer",
    name: tx(TRANSFER_TITLE, lang),
    cells: [[H.mouse, H.got, H.after].map((h) => tx(h, lang)), ...MICE.map((m) => [m, tx(GOT[m], lang), blank && m !== "A" ? "" : tx(AFTER[m], lang)])],
  };
}
