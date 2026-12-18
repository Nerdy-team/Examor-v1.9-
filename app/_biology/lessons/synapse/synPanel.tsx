"use client";
// The synaptic transmission at the side: two recordings on one time axis, drawn as the lesson goes — the button's
// potential (an action potential) and the motor neuron's under the synapse (an EPSP, after the synaptic delay) — and the
// sequence of events (the one the lesson is at lit). The table can go to an exam (blank: the events, for the students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { EXC_COLOR, SOMA_COLOR } from "./motoneuron";
import { CA_COLOR, ENZYME_COLOR, NT_COLOR } from "./synapseScene";
import { NA_COLOR } from "../nerve/membrane";
import { EPSP_AT, epspMv, eventAt, preMv, span, SYN_MS, synMsAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const SYN_TITLE: Tx = { en: "Synaptic transmission", fr: "Transmission synaptique", ar: "النقل المشبكي" };
const H = {
  n: { en: "#", fr: "N°", ar: "الرقم" },
  event: { en: "What happens", fr: "Ce qui se passe", ar: "ما يحدث" },
  place: { en: "Where", fr: "Où", ar: "المكان" },
  pre: { en: "Button (presynaptic)", fr: "Bouton (présynaptique)", ar: "الزر (قبل مشبكي)" },
  post: { en: "Motor neuron (postsynaptic)", fr: "Motoneurone (postsynaptique)", ar: "العصبون الحركي (بعد مشبكي)" },
  delay: { en: "synaptic delay", fr: "délai synaptique", ar: "التأخر المشبكي" },
  epsp: { en: "EPSP", fr: "PPSE", ar: "كمون بعد مشبكي تنبيهي" },
} satisfies Record<string, Tx>;
const PLACE = {
  pre: { en: "button", fr: "bouton", ar: "الزر" },
  cleft: { en: "cleft", fr: "fente", ar: "الشق المشبكي" },
  post: { en: "motor neuron", fr: "motoneurone", ar: "العصبون الحركي" },
} satisfies Record<string, Tx>;
export const EVENTS: { what: Tx; place: Tx; color: string }[] = [
  { what: { en: "An action potential reaches the button", fr: "Un potentiel d'action arrive au bouton", ar: "يصل كمون عمل إلى الزر" }, place: PLACE.pre, color: EXC_COLOR },
  { what: { en: "Voltage-gated Ca²⁺ channels open: Ca²⁺ enters", fr: "Les canaux Ca²⁺ voltage-dépendants s'ouvrent : Ca²⁺ entre", ar: "تنفتح قنوات ⁦Ca²⁺⁩ المرتبطة بالفولطية: يدخل ⁦Ca²⁺⁩" }, place: PLACE.pre, color: CA_COLOR },
  { what: { en: "Exocytosis: the neurotransmitter is released into the cleft", fr: "Exocytose : le neurotransmetteur est libéré dans la fente", ar: "إطراح خلوي: يحرر المبلغ العصبي في الشق" }, place: PLACE.cleft, color: NT_COLOR },
  { what: { en: "It binds the receptor-channels, they open: Na⁺ enters — EPSP", fr: "Il se fixe sur les récepteurs-canaux, qui s'ouvrent : Na⁺ entre — PPSE", ar: "يتثبت على القنوات المستقبلة فتنفتح: يدخل ⁦Na⁺⁩ — كمون بعد مشبكي تنبيهي" }, place: PLACE.post, color: NA_COLOR },
  { what: { en: "It is broken down or taken back: the channels close", fr: "Il est dégradé ou recapté : les canaux se ferment", ar: "يفكك أو يعاد امتصاصه: تنغلق القنوات" }, place: PLACE.cleft, color: ENZYME_COLOR },
];

const W = 330;
const L = 34;
const R = W - 8;
/** the two plots: the button's (−80 … +40 mV) above, the motor neuron's (−72 … −60 mV, magnified) below */
const A = { top: 18, bot: 86, hi: 40, lo: -85 };
const B = { top: 112, bot: 178, hi: -60, lo: -72 };
const HT = 202;
const xOf = (ms: number) => L + (ms / SYN_MS) * (R - L);
const yA = (mv: number) => A.top + ((A.hi - mv) / (A.hi - A.lo)) * (A.bot - A.top);
const yB = (mv: number) => B.top + ((B.hi - mv) / (B.hi - B.lo)) * (B.bot - B.top);
const snapMs = () => Math.round(synMsAt(clock.get().t) * 100);
const snapEvent = () => eventAt(clock.get().t);
const started = () => (clock.get().t >= span("calcium").start + 1.5 ? 1 : 0);
const fmt = (v: number) => (v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`);

export function SynPanel() {
  const lang = useLang();
  const ms = useSyncExternalStore(clock.subscribe, snapMs, () => SYN_MS * 100) / 100;
  const now = useSyncExternalStore(clock.subscribe, snapEvent, () => -1);
  const on = useSyncExternalStore(clock.subscribe, started, () => 1) === 1;
  const pre: string[] = [];
  const post: string[] = [];
  for (let m = 0; m <= ms + 1e-6; m += 0.05) {
    pre.push(`${xOf(m).toFixed(1)},${yA(preMv(m)).toFixed(1)}`);
    post.push(`${xOf(m).toFixed(1)},${yB(epspMv(m)).toFixed(1)}`);
  }
  const rtl = lang === "ar";
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-synapse-transmission">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(SYN_TITLE, lang)}>
        {/* the button */}
        <text x={rtl ? R : L} y={11} fill={EXC_COLOR} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
          {tx(H.pre, lang)}
        </text>
        {[30, 0, -70].map((mv) => (
          <g key={mv}>
            <line x1={L} x2={R} y1={yA(mv)} y2={yA(mv)} stroke={EXC_COLOR} strokeOpacity={mv === 0 ? 0.35 : 0.2} strokeDasharray={mv === 0 ? undefined : "4 4"} />
            <text x={L - 4} y={yA(mv) + 3.5} fill={EXC_COLOR} fillOpacity={0.8} fontSize={9.5} textAnchor="end">
              {fmt(mv)}
            </text>
          </g>
        ))}
        {/* the motor neuron */}
        <text x={rtl ? R : L} y={B.top - 8} fill={SOMA_COLOR} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
          {tx(H.post, lang)}
        </text>
        {[-62, -70].map((mv) => (
          <g key={mv}>
            <line x1={L} x2={R} y1={yB(mv)} y2={yB(mv)} stroke={SOMA_COLOR} strokeOpacity={0.2} strokeDasharray="4 4" />
            <text x={L - 4} y={yB(mv) + 3.5} fill={SOMA_COLOR} fillOpacity={0.8} fontSize={9.5} textAnchor="end">
              {fmt(mv)}
            </text>
          </g>
        ))}
        {/* the synaptic delay: from the button's peak to the EPSP's start */}
        {on && ms > EPSP_AT && (
          <g>
            <line x1={xOf(1)} x2={xOf(1)} y1={yA(30)} y2={B.bot} stroke="#ffd60a" strokeOpacity={0.4} strokeDasharray="2 3" />
            <line x1={xOf(EPSP_AT)} x2={xOf(EPSP_AT)} y1={yA(30)} y2={B.bot} stroke="#ffd60a" strokeOpacity={0.4} strokeDasharray="2 3" />
            <text x={xOf(EPSP_AT) + 4} y={B.bot - 4} fill="#ffd60a" fillOpacity={0.85} fontSize={8.5} direction={rtl ? "rtl" : "ltr"} textAnchor={rtl ? "end" : "start"}>
              {tx(H.delay, lang)}
            </text>
          </g>
        )}
        {on && ms > EPSP_AT + 1 && (
          <text x={xOf(EPSP_AT + 2) + 8} y={yB(-62) - 3} fill={SOMA_COLOR} fontSize={9} fontWeight={700} direction={rtl ? "rtl" : "ltr"} textAnchor={rtl ? "end" : "start"}>
            {tx(H.epsp, lang)}
          </text>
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
        {on && pre.length > 1 && <polyline points={pre.join(" ")} fill="none" stroke={EXC_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && post.length > 1 && <polyline points={post.join(" ")} fill="none" stroke={SOMA_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && <circle cx={xOf(ms)} cy={yB(epspMv(ms))} r={2.4} fill="#c8ffd6" />}
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.n, H.event, H.place].map((h, i) => (
              <th key={i} className="py-1 px-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {EVENTS.map((e, i) => (
            <tr key={i} className="border-t border-(--b-sep)" style={{ background: i === now ? "rgba(255,255,255,0.07)" : undefined, opacity: now >= 0 && i > now ? 0.45 : 1 }}>
              <td className="py-1 px-1 font-semibold" style={{ color: e.color }}>
                {i + 1}
              </td>
              <td className="py-1 px-1">{tx(e.what, lang)}</td>
              <td className="py-1 px-1 whitespace-nowrap">{tx(e.place, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: what happens) */
export function synOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-synapse-transmission",
    name: tx(SYN_TITLE, lang),
    cells: [[H.n, H.event, H.place].map((h) => tx(h, lang)), ...EVENTS.map((e, i) => [String(i + 1), blank ? "" : tx(e.what, lang), tx(e.place, lang)])],
  };
}
