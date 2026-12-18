"use client";
// The resting potential at the side: the oscilloscope's trace drawn as the lesson goes (0 mV with both electrodes
// outside, −70 mV once one is inside, steady while the membrane is shown), and the ions' concentrations on either side
// of the squid axon's membrane (mmol/L). The table can go to an exam (blank: which side each ion is more concentrated).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { SCOPE_GREEN } from "./bench";
import { ANION_COLOR, CL_COLOR, K_COLOR, NA_COLOR } from "./membrane";
import { PIERCE_AT, potentialAt, SWEEP } from "./timing";

type Lang = "en" | "fr" | "ar";
export const REST_TITLE: Tx = { en: "Membrane potential", fr: "Potentiel de membrane", ar: "كمون الغشاء" };
const H = {
  ion: { en: "Ion", fr: "Ion", ar: "الشاردة" },
  inside: { en: "Inside (mmol/L)", fr: "Intérieur (mmol/L)", ar: "الداخل (mmol/L)" },
  outside: { en: "Outside (mmol/L)", fr: "Extérieur (mmol/L)", ar: "الخارج (mmol/L)" },
  more: { en: "More concentrated", fr: "Plus concentré", ar: "الأكثر تركيزا" },
  time: { en: "time", fr: "temps", ar: "الزمن" },
  outsideBoth: { en: "both outside", fr: "les deux dehors", ar: "كلاهما في الخارج" },
  inserted: { en: "one inside", fr: "une dedans", ar: "واحد في الداخل" },
} satisfies Record<string, Tx>;
const IN: Tx = { en: "inside", fr: "à l'intérieur", ar: "في الداخل" };
const OUT: Tx = { en: "outside", fr: "à l'extérieur", ar: "في الخارج" };
/** the squid giant axon's classic values */
const IONS: { name: Tx; color: string; inside: string; outside: string; more: Tx }[] = [
  { name: { en: "K⁺", fr: "K⁺", ar: "شاردة ⁦K⁺⁩" }, color: K_COLOR, inside: "400", outside: "20", more: IN },
  { name: { en: "Na⁺", fr: "Na⁺", ar: "شاردة ⁦Na⁺⁩" }, color: NA_COLOR, inside: "50", outside: "440", more: OUT },
  { name: { en: "Cl⁻", fr: "Cl⁻", ar: "شاردة ⁦Cl⁻⁩" }, color: CL_COLOR, inside: "52", outside: "560", more: OUT },
  { name: { en: "Organic anions (A⁻)", fr: "Anions organiques (A⁻)", ar: "الشوارد العضوية السالبة (⁦A⁻⁩)" }, color: ANION_COLOR, inside: "385", outside: "≈ 0", more: IN },
];

const W = 330;
const HT = 150;
const L = 34;
const TOP = 14;
const BOT = HT - 22;
const MV_TOP = 20;
const MV_BOT = -90;
const xOf = (t: number) => L + ((t - SWEEP.t0) / (SWEEP.t1 - SWEEP.t0)) * (W - 6 - L);
const yOf = (mv: number) => TOP + ((MV_TOP - mv) / (MV_TOP - MV_BOT)) * (BOT - TOP);
const snap = () => Math.round(clock.get().t * 10);

export function RestPanel() {
  const lang = useLang();
  const t = useSyncExternalStore(clock.subscribe, snap, () => SWEEP.t1 * 10) / 10;
  const now = Math.min(SWEEP.t1, t);
  const pts: string[] = [];
  if (now > SWEEP.t0) for (let s = SWEEP.t0; s <= now + 1e-6; s += 0.1) pts.push(`${xOf(s).toFixed(1)},${yOf(potentialAt(s)).toFixed(1)}`);
  const v = Math.round(potentialAt(t));
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-nerve-rest">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(REST_TITLE, lang)}>
        {[0, -70].map((mv) => (
          <g key={mv}>
            <line x1={L} x2={W - 6} y1={yOf(mv)} y2={yOf(mv)} stroke={SCOPE_GREEN} strokeOpacity={mv === 0 ? 0.4 : 0.3} strokeDasharray={mv === 0 ? undefined : "4 4"} />
            <text x={L - 4} y={yOf(mv) + 3.5} fill={SCOPE_GREEN} fillOpacity={0.8} fontSize={10} textAnchor="end">
              {mv === 0 ? "0" : "−70"}
            </text>
          </g>
        ))}
        <text x={6} y={11} fill={SCOPE_GREEN} fillOpacity={0.7} fontSize={9}>
          mV
        </text>
        {now >= PIERCE_AT && <line x1={xOf(PIERCE_AT)} x2={xOf(PIERCE_AT)} y1={TOP} y2={BOT} stroke="#ffffff" strokeOpacity={0.25} strokeDasharray="2 3" />}
        <text x={L + 4} y={yOf(0) - 6} fill="#ffffff" fillOpacity={0.6} fontSize={9}>
          {tx(H.outsideBoth, lang)}
        </text>
        {now >= PIERCE_AT && (
          <text x={xOf(PIERCE_AT) + 4} y={yOf(-70) + 13} fill="#ffffff" fillOpacity={0.6} fontSize={9}>
            {tx(H.inserted, lang)}
          </text>
        )}
        {pts.length > 1 && <polyline points={pts.join(" ")} fill="none" stroke={SCOPE_GREEN} strokeWidth={1.8} strokeLinejoin="round" />}
        <text x={W - 8} y={12} fill={SCOPE_GREEN} fontSize={13} fontWeight={700} textAnchor="end">
          {v === 0 ? "0" : `−${-v}`} mV
        </text>
        <text x={W - 8} y={HT - 6} fill="#8e8e93" fontSize={9} textAnchor="end">
          {tx(H.time, lang)} →
        </text>
      </svg>
      <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.ion, H.inside, H.outside, H.more].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {IONS.map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              <td className="py-1 pe-1 font-semibold" style={{ color: r.color }}>
                {tx(r.name, lang)}
              </td>
              <td className="py-1 pe-1">{r.inside}</td>
              <td className="py-1 pe-1">{r.outside}</td>
              <td className="py-1 pe-1 whitespace-nowrap">{tx(r.more, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: where each ion is more concentrated) */
export function restOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-nerve-rest",
    name: tx(REST_TITLE, lang),
    cells: [[H.ion, H.inside, H.outside, H.more].map((h) => tx(h, lang)), ...IONS.map((r) => [tx(r.name, lang), r.inside, r.outside, blank ? "" : tx(r.more, lang)])],
  };
}
