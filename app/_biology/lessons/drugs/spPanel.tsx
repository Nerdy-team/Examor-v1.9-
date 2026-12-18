"use client";
// The substance P synapse at the side: the pain fibre's button (an action potential) and the relay neuron under the
// synapse (an EPSP, after the synaptic delay), drawn as the lesson goes; and what this synapse is made of (to an exam,
// blank: the answers).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { PAINBUTTON_COLOR } from "../synapse/synapseScene";
import { EPSP_AT, epspMv, preMv, SYN_MS, synMsAt } from "../synapse/timing";
import { RELAY_COLOR } from "./painScene";
import { span, spTime } from "./timing";

type Lang = "en" | "fr" | "ar";
export const SP_TITLE: Tx = { en: "Substance P synapse", fr: "Synapse à substance P", ar: "المشبك ذو المادة ⁦P⁩" };
const H = {
  pre: { en: "Pain fibre's button", fr: "Bouton de la fibre de la douleur", ar: "زر ليف الألم" },
  post: { en: "Relay neuron (under the synapse)", fr: "Neurone relais (sous la synapse)", ar: "العصبون الناقل (تحت المشبك)" },
  delay: { en: "synaptic delay", fr: "délai synaptique", ar: "التأخر المشبكي" },
  epsp: { en: "EPSP", fr: "PPSE", ar: "كمون بعد مشبكي تنبيهي" },
  item: { en: "At this synapse", fr: "À cette synapse", ar: "في هذا المشبك" },
} satisfies Record<string, Tx>;
export const SP_ROWS: { row: Tx; is: Tx }[] = [
  { row: { en: "Presynaptic neuron", fr: "Neurone présynaptique", ar: "العصبون قبل المشبكي" }, is: { en: "the pain fibre (sensory neuron)", fr: "la fibre de la douleur (neurone sensitif)", ar: "ليف الألم (عصبون حسي)" } },
  { row: { en: "Postsynaptic neuron", fr: "Neurone postsynaptique", ar: "العصبون بعد المشبكي" }, is: { en: "the relay neuron, going up to the brain", fr: "le neurone relais, qui monte au cerveau", ar: "العصبون الناقل الصاعد إلى الدماغ" } },
  { row: { en: "Neurotransmitter", fr: "Neurotransmetteur", ar: "المبلغ العصبي" }, is: { en: "substance P", fr: "la substance P", ar: "المادة ⁦P⁩" } },
  { row: { en: "Receptors", fr: "Récepteurs", ar: "المستقبلات" }, is: { en: "substance P receptors on the relay neuron", fr: "récepteurs de la substance P sur le neurone relais", ar: "مستقبلات المادة ⁦P⁩ على العصبون الناقل" } },
  { row: { en: "Effect", fr: "Effet", ar: "التأثير" }, is: { en: "a depolarisation (EPSP): the pain message goes on to the brain", fr: "une dépolarisation (PPSE) : le message de la douleur continue vers le cerveau", ar: "زوال استقطاب (كمون بعد مشبكي تنبيهي): تستمر رسالة الألم نحو الدماغ" } },
  { row: { en: "End of its action", fr: "Fin de son action", ar: "نهاية تأثيرها" }, is: { en: "broken down by an enzyme in the cleft", fr: "dégradée par une enzyme de la fente", ar: "تفكك بإنزيم في الشق المشبكي" } },
];

const W = 330;
const L = 34;
const R = W - 8;
const A = { top: 18, bot: 74, hi: 40, lo: -85 };
const B = { top: 98, bot: 176, hi: -60, lo: -73 };
const HT = 198;
const xOf = (ms: number) => L + (ms / SYN_MS) * (R - L);
const yA = (mv: number) => A.top + ((A.hi - mv) / (A.hi - A.lo)) * (A.bot - A.top);
const yB = (mv: number) => B.top + ((B.hi - mv) / (B.hi - B.lo)) * (B.bot - B.top);
const snapMs = () => Math.round(synMsAt(spTime(clock.get().t)) * 100);
const started = () => (clock.get().t >= span("sprelease").start ? 1 : 0);
const fmt = (v: number) => (v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`);

export function SpPanel() {
  const lang = useLang();
  const ms = useSyncExternalStore(clock.subscribe, snapMs, () => SYN_MS * 100) / 100;
  const on = useSyncExternalStore(clock.subscribe, started, () => 1) === 1;
  const rtl = lang === "ar";
  const pre: string[] = [];
  const post: string[] = [];
  for (let m = 0; m <= ms + 1e-6; m += 0.04) {
    pre.push(`${xOf(m).toFixed(1)},${yA(preMv(m)).toFixed(1)}`);
    post.push(`${xOf(m).toFixed(1)},${yB(epspMv(m)).toFixed(1)}`);
  }
  const head = (text: string, y: number, color: string) => (
    <text x={rtl ? R : L} y={y} fill={color} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  const axis = (y: (mv: number) => number, mv: number, color: string) => (
    <g key={`${color}${mv}`}>
      <line x1={L} x2={R} y1={y(mv)} y2={y(mv)} stroke={color} strokeOpacity={0.2} strokeDasharray="4 4" />
      <text x={L - 4} y={y(mv) + 3.5} fill={color} fillOpacity={0.8} fontSize={9.5} textAnchor="end">
        {fmt(mv)}
      </text>
    </g>
  );
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-drugs-sp">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#0d0a02]" role="img" aria-label={tx(SP_TITLE, lang)}>
        {head(tx(H.pre, lang), 11, PAINBUTTON_COLOR)}
        {head(tx(H.post, lang), B.top - 8, RELAY_COLOR)}
        {axis(yA, 30, PAINBUTTON_COLOR)}
        {axis(yA, -70, PAINBUTTON_COLOR)}
        {axis(yB, -62, RELAY_COLOR)}
        {axis(yB, -70, RELAY_COLOR)}
        {on && ms > EPSP_AT + 0.4 && (
          <>
            <line x1={xOf(0.9)} x2={xOf(EPSP_AT)} y1={B.bot - 4} y2={B.bot - 4} stroke="#8e8e93" strokeWidth={1} />
            <text x={xOf(1.45)} y={B.bot - 8} fill="#8e8e93" fontSize={8} textAnchor="middle" direction={rtl ? "rtl" : "ltr"}>
              {tx(H.delay, lang)}
            </text>
            <text x={xOf(EPSP_AT + 2.4)} y={yB(-62) - 4} fill={RELAY_COLOR} fontSize={8.5} textAnchor={rtl ? "end" : "start"} direction={rtl ? "rtl" : "ltr"}>
              {tx(H.epsp, lang)}
            </text>
          </>
        )}
        {[0, 5, 10, 15].map((m) => (
          <text key={m} x={xOf(m)} y={B.bot + 12} fill="#8e8e93" fontSize={9} textAnchor="middle">
            {m}
          </text>
        ))}
        <text x={R} y={HT - 3} fill="#8e8e93" fontSize={9} textAnchor="end">
          ms
        </text>
        <text x={4} y={A.top - 4} fill="#8e8e93" fontSize={8.5}>
          mV
        </text>
        {on && pre.length > 1 && <polyline points={pre.join(" ")} fill="none" stroke={PAINBUTTON_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && post.length > 1 && <polyline points={post.join(" ")} fill="none" stroke={RELAY_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && <circle cx={xOf(ms)} cy={yB(epspMv(ms))} r={2.4} fill="#ead6ff" />}
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <tbody>
          {SP_ROWS.map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              <td className="py-1 px-1 font-semibold text-(--b-soft)">{tx(r.row, lang)}</td>
              <td className="py-1 px-1" dir="auto">
                {tx(r.is, lang)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the answers) */
export function spOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-drugs-sp",
    name: tx(SP_TITLE, lang),
    cells: [["", tx(H.item, lang)], ...SP_ROWS.map((r) => [tx(r.row, lang), blank ? "" : tx(r.is, lang)])],
  };
}
