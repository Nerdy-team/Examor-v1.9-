"use client";
// The course's table of an HIV infection at the side: at each time, the T4 count, the viral load and the antibodies,
// and the stage; filled as the curves are drawn. It can go to an exam (blank: the stage, for the students to name).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { antibodiesAt, axisAt, t4At, viralAt } from "./aids";
import { drawnAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const AIDS_TITLE: Tx = { en: "HIV infection over time", fr: "L'infection par le VIH au cours du temps", ar: "الإصابة بـ VIH عبر الزمن" };
const H = {
  time: { en: "Time", fr: "Temps", ar: "الزمن" },
  t4: { en: "T4 (per mm³)", fr: "LT4 (par mm³)", ar: "عدد LT4 (في mm³)" },
  vl: { en: "Viral load (%)", fr: "Charge virale (%)", ar: "الحمولة الفيروسية (%)" },
  ab: { en: "Antibodies (%)", fr: "Anticorps (%)", ar: "الأجسام المضادة (%)" },
  stage: { en: "Stage", fr: "Phase", ar: "المرحلة" },
} satisfies Record<string, Tx>;
/** the rows: time in years, its name */
const ROWS: { tau: number; name: Tx }[] = [
  { tau: 0, name: { en: "infection", fr: "infection", ar: "الإصابة" } },
  { tau: 6 / 52, name: { en: "6 weeks", fr: "6 semaines", ar: "6 أسابيع" } },
  { tau: 12 / 52, name: { en: "12 weeks", fr: "12 semaines", ar: "12 أسبوعا" } },
  { tau: 1, name: { en: "1 year", fr: "1 an", ar: "سنة" } },
  { tau: 4, name: { en: "4 years", fr: "4 ans", ar: "4 سنوات" } },
  { tau: 7, name: { en: "7 years", fr: "7 ans", ar: "7 سنوات" } },
  { tau: 9, name: { en: "9 years", fr: "9 ans", ar: "9 سنوات" } },
  { tau: 10, name: { en: "10 years", fr: "10 ans", ar: "10 سنوات" } },
];
const STAGE: Tx[] = [
  { en: "primary infection", fr: "primo-infection", ar: "الإصابة الأولية" },
  { en: "no signs", fr: "sans symptômes", ar: "بدون أعراض" },
  { en: "AIDS", fr: "sida", ar: "السيدا" },
];
const stageOf = (tau: number) => (tau < 0.3 ? 0 : tau < 8 ? 1 : 2);
export const aidsRow = (tau: number) => ({ t4: Math.round(t4At(tau) / 10) * 10, vl: Math.round(viralAt(tau) * 100), ab: Math.round(antibodiesAt(tau) * 100), stage: stageOf(tau) });
const snap = () => Math.round(drawnAt(clock.get().t) * 1000);

export function AidsPanel() {
  const lang = useLang();
  const drawn = useSyncExternalStore(clock.subscribe, snap, () => 1000) / 1000;
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-cell-aids">
      <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.time, H.t4, H.vl, H.ab, H.stage].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, i) => {
            const shown = axisAt(r.tau) <= drawn + 1e-6;
            const v = aidsRow(r.tau);
            return (
              <tr key={i} className="border-t border-(--b-sep)">
                <td className="py-1 pe-1 font-semibold">
                  {tx(r.name, lang)}
                </td>
                <td className="py-1 pe-1" style={{ color: shown && v.t4 <= 200 ? "#ff6b62" : undefined }}>
                  {shown ? v.t4 : "…"}
                </td>
                <td className="py-1 pe-1">{shown ? v.vl : "…"}</td>
                <td className="py-1 pe-1">{shown ? v.ab : "…"}</td>
                <td className="py-1 pe-1" style={{ color: shown && v.stage === 2 ? "#ff6b62" : undefined }}>
                  {shown ? tx(STAGE[v.stage], lang) : "…"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the stage of each time) */
export function aidsOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-cellular-aids",
    name: tx(AIDS_TITLE, lang),
    cells: [
      [H.time, H.t4, H.vl, H.ab, H.stage].map((h) => tx(h, lang)),
      ...ROWS.map((r) => {
        const v = aidsRow(r.tau);
        return [tx(r.name, lang), String(v.t4), String(v.vl), String(v.ab), blank ? "" : tx(STAGE[v.stage], lang)];
      }),
    ],
  };
}
