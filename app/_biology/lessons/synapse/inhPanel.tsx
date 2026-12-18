"use client";
// The two synapses compared at the side: the motor neuron's potential under each — the EPSP (the excitatory synapse's,
// already seen, faint) and the IPSP drawn as the lesson goes — on one scale with the resting potential and the threshold
// far above; and a table comparing the two synapses (to an exam, blank: the inhibitory synapse's column).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { CL_COLOR } from "../nerve/membrane";
import { EXC_COLOR, INH_COLOR, SOMA_COLOR } from "./motoneuron";
import { EPSP_AT, epspMv, inhTime, ipspMv, span, SYN_MS, synMsAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const INH_TITLE: Tx = { en: "EPSP and IPSP", fr: "PPSE et PPSI", ar: "الكمونان بعد المشبكيان" };
const H = {
  exc: { en: "Excitatory synapse", fr: "Synapse excitatrice", ar: "المشبك المنبه" },
  inh: { en: "Inhibitory synapse", fr: "Synapse inhibitrice", ar: "المشبك المثبط" },
  epsp: { en: "EPSP", fr: "PPSE", ar: "تنبيهي" },
  ipsp: { en: "IPSP", fr: "PPSI", ar: "تثبيطي" },
  rest: { en: "rest", fr: "repos", ar: "الراحة" },
} satisfies Record<string, Tx>;
export const COMPARE: { row: Tx; exc: Tx; inh: Tx }[] = [
  {
    row: { en: "Presynaptic neuron", fr: "Neurone présynaptique", ar: "العصبون قبل المشبكي" },
    exc: { en: "sensory neuron", fr: "neurone sensitif", ar: "عصبون حسي" },
    inh: { en: "interneuron", fr: "interneurone", ar: "عصبون جامع" },
  },
  {
    row: { en: "Neurotransmitter", fr: "Neurotransmetteur", ar: "المبلغ العصبي" },
    exc: { en: "glutamate", fr: "glutamate", ar: "الغلوتامات" },
    inh: { en: "GABA", fr: "GABA", ar: "الغابا ⁦(GABA)⁩" },
  },
  {
    row: { en: "Channels opened", fr: "Canaux ouverts", ar: "القنوات المفتوحة" },
    exc: { en: "Na⁺ channels", fr: "canaux Na⁺", ar: "قنوات ⁦Na⁺⁩" },
    inh: { en: "Cl⁻ channels", fr: "canaux Cl⁻", ar: "قنوات ⁦Cl⁻⁩" },
  },
  {
    row: { en: "Ions", fr: "Ions", ar: "الشوارد" },
    exc: { en: "Na⁺ enters", fr: "Na⁺ entre", ar: "يدخل ⁦Na⁺⁩" },
    inh: { en: "Cl⁻ enters", fr: "Cl⁻ entre", ar: "يدخل ⁦Cl⁻⁩" },
  },
  {
    row: { en: "Postsynaptic membrane", fr: "Membrane postsynaptique", ar: "الغشاء بعد المشبكي" },
    exc: { en: "depolarised: EPSP", fr: "dépolarisée : PPSE", ar: "زوال استقطاب: كمون تنبيهي" },
    inh: { en: "hyperpolarised: IPSP", fr: "hyperpolarisée : PPSI", ar: "فرط استقطاب: كمون تثبيطي" },
  },
  {
    row: { en: "Effect on the motor neuron", fr: "Effet sur le motoneurone", ar: "التأثير على العصبون الحركي" },
    exc: { en: "brought closer to its threshold", fr: "rapproché de son seuil", ar: "يقترب من عتبته" },
    inh: { en: "taken further from its threshold", fr: "éloigné de son seuil", ar: "يبتعد عن عتبته" },
  },
];

const W = 330;
const L = 34;
const R = W - 8;
const TOP = 14;
const BOT = 150;
const HT = 172;
const HI = -52;
const LO = -78;
const xOf = (ms: number) => L + (ms / SYN_MS) * (R - L);
const yOf = (mv: number) => TOP + ((HI - mv) / (HI - LO)) * (BOT - TOP);
const snapMs = () => Math.round(synMsAt(inhTime(clock.get().t)) * 100);
const started = () => (clock.get().t >= span("inhrelease").start + 3 ? 1 : 0);
const fmt = (v: number) => (v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`);

export function InhPanel() {
  const lang = useLang();
  const ms = useSyncExternalStore(clock.subscribe, snapMs, () => SYN_MS * 100) / 100;
  const on = useSyncExternalStore(clock.subscribe, started, () => 1) === 1;
  const rtl = lang === "ar";
  const epsp: string[] = [];
  const ipsp: string[] = [];
  for (let m = 0; m <= SYN_MS + 1e-6; m += 0.05) epsp.push(`${xOf(m).toFixed(1)},${yOf(epspMv(m)).toFixed(1)}`);
  for (let m = 0; m <= ms + 1e-6; m += 0.05) ipsp.push(`${xOf(m).toFixed(1)},${yOf(ipspMv(m)).toFixed(1)}`);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-synapse-compare">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(INH_TITLE, lang)}>
        <text x={rtl ? R : L} y={10} fill={SOMA_COLOR} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
          {tx({ en: "Motor neuron (postsynaptic)", fr: "Motoneurone (postsynaptique)", ar: "العصبون الحركي (بعد مشبكي)" }, lang)}
        </text>
        <line x1={L} x2={R} y1={yOf(-55)} y2={yOf(-55)} stroke="#ffd60a" strokeOpacity={0.45} strokeDasharray="2 3" />
        <text x={rtl ? L + 2 : R - 2} y={yOf(-55) - 3} fill="#ffd60a" fillOpacity={0.8} fontSize={8.5} textAnchor="end" direction={rtl ? "rtl" : "ltr"}>
          {tx({ en: "threshold", fr: "seuil", ar: "العتبة" }, lang)}
        </text>
        {[-55, -62, -70, -75].map((mv) => (
          <g key={mv}>
            {mv !== -55 && <line x1={L} x2={R} y1={yOf(mv)} y2={yOf(mv)} stroke={SOMA_COLOR} strokeOpacity={mv === -70 ? 0.35 : 0.18} strokeDasharray={mv === -70 ? undefined : "4 4"} />}
            <text x={L - 4} y={yOf(mv) + 3.5} fill={SOMA_COLOR} fillOpacity={0.8} fontSize={9.5} textAnchor="end">
              {fmt(mv)}
            </text>
          </g>
        ))}
        <polyline points={epsp.join(" ")} fill="none" stroke={EXC_COLOR} strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="5 3" strokeLinejoin="round" />
        <text x={xOf(EPSP_AT + 2)} y={yOf(-62) - 4} fill={EXC_COLOR} fontSize={9} fontWeight={700} textAnchor="middle">
          {tx(H.epsp, lang)}
        </text>
        {on && ipsp.length > 1 && <polyline points={ipsp.join(" ")} fill="none" stroke={CL_COLOR} strokeWidth={1.8} strokeLinejoin="round" />}
        {on && <circle cx={xOf(ms)} cy={yOf(ipspMv(ms))} r={2.4} fill="#c8ffd6" />}
        {on && ms > EPSP_AT + 1 && (
          <text x={xOf(EPSP_AT + 2)} y={yOf(-75) + 12} fill={CL_COLOR} fontSize={9} fontWeight={700} textAnchor="middle">
            {tx(H.ipsp, lang)}
          </text>
        )}
        {[0, 5, 10, 15].map((m) => (
          <text key={m} x={xOf(m)} y={BOT + 12} fill="#8e8e93" fontSize={9} textAnchor="middle">
            {m}
          </text>
        ))}
        <text x={R} y={HT - 3} fill="#8e8e93" fontSize={9} textAnchor="end">
          ms
        </text>
        <text x={4} y={TOP + 2} fill="#8e8e93" fontSize={8.5}>
          mV
        </text>
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            <th className="py-1 px-1" />
            <th className="py-1 px-1 text-start font-semibold" style={{ color: EXC_COLOR }}>
              {tx(H.exc, lang)}
            </th>
            <th className="py-1 px-1 text-start font-semibold" style={{ color: INH_COLOR }}>
              {tx(H.inh, lang)}
            </th>
          </tr>
        </thead>
        <tbody>
          {COMPARE.map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              <td className="py-1 px-1 font-semibold text-(--b-soft)">{tx(r.row, lang)}</td>
              <td className="py-1 px-1">{tx(r.exc, lang)}</td>
              <td className="py-1 px-1">{tx(r.inh, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the inhibitory synapse's column) */
export function inhOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-synapse-compare",
    name: tx(INH_TITLE, lang),
    cells: [["", tx(H.exc, lang), tx(H.inh, lang)], ...COMPARE.map((r) => [tx(r.row, lang), tx(r.exc, lang), blank ? "" : tx(r.inh, lang)])],
  };
}
