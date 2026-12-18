"use client";
// The enkephalin synapse at the side: the pain fibre's button (its action potential, unchanged) and the relay neuron under
// the synapse — its EPSP without enkephalin (faint, as in the phase before) and with it (drawn as the lesson goes,
// half as big); and what this synapse is made of (to an exam, blank: the answers).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { PAINBUTTON_COLOR } from "../synapse/synapseScene";
import { epspMv, lessEpspMv, preMv, SYN_MS, synMsAt } from "../synapse/timing";
import { ENK_COLOR, RELAY_COLOR } from "./painScene";
import { enkTime, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const ENK_TITLE: Tx = { en: "Enkephalin synapse", fr: "Synapse à enképhaline", ar: "المشبك الإنكيفاليني" };
const H = {
  pre: { en: "Pain fibre's button", fr: "Bouton de la fibre de la douleur", ar: "زر ليف الألم" },
  post: { en: "Relay neuron (under the synapse)", fr: "Neurone relais (sous la synapse)", ar: "العصبون الناقل (تحت المشبك)" },
  without: { en: "without enkephalin", fr: "sans enképhaline", ar: "دون إنكيفالين" },
  with: { en: "with enkephalin", fr: "avec enképhaline", ar: "مع الإنكيفالين" },
  item: { en: "At this synapse", fr: "À cette synapse", ar: "في هذا المشبك" },
} satisfies Record<string, Tx>;
export const ENK_ROWS: { row: Tx; is: Tx }[] = [
  { row: { en: "Presynaptic neuron", fr: "Neurone présynaptique", ar: "العصبون قبل المشبكي" }, is: { en: "the enkephalin interneuron", fr: "l'interneurone à enképhaline", ar: "العصبون الجامع الإنكيفاليني" } },
  { row: { en: "Its target", fr: "Sa cible", ar: "هدفه" }, is: { en: "the pain fibre's button (an axo-axonic synapse)", fr: "le bouton de la fibre de la douleur (une synapse axo-axonique)", ar: "زر ليف الألم (مشبك محوري-محوري)" } },
  { row: { en: "Neurotransmitter", fr: "Neurotransmetteur", ar: "المبلغ العصبي" }, is: { en: "enkephalin, a natural opioid", fr: "l'enképhaline, un opioïde naturel", ar: "الإنكيفالين، مادة أفيونية طبيعية" } },
  { row: { en: "Receptors", fr: "Récepteurs", ar: "المستقبلات" }, is: { en: "opioid receptors on the pain fibre's button", fr: "des récepteurs opioïdes sur le bouton de la fibre de la douleur", ar: "مستقبلات أفيونية على زر ليف الألم" } },
  { row: { en: "Effect on the button", fr: "Effet sur le bouton", ar: "التأثير على الزر" }, is: { en: "fewer Ca²⁺ channels open: less substance P released", fr: "moins de canaux Ca²⁺ s'ouvrent : moins de substance P libérée", ar: "تنفتح قنوات ⁦Ca²⁺⁩ أقل: تتحرر مادة ⁦P⁩ أقل" } },
  { row: { en: "Result", fr: "Résultat", ar: "النتيجة" }, is: { en: "a smaller EPSP, fewer impulses to the brain: the pain is dampened (presynaptic inhibition)", fr: "un PPSE plus petit, moins d'influx vers le cerveau : la douleur est atténuée (inhibition présynaptique)", ar: "كمون بعد مشبكي تنبيهي أصغر وسيالات أقل نحو الدماغ: يخف الألم (تثبيط قبل مشبكي)" } },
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
const snapMs = () => Math.round(synMsAt(enkTime(clock.get().t)) * 100);
const started = () => (clock.get().t >= span("enkca").start ? 1 : 0);
const fmt = (v: number) => (v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`);
const FULL = Array.from({ length: Math.round(SYN_MS / 0.04) + 1 }, (_, i) => `${xOf(i * 0.04).toFixed(1)},${yB(epspMv(i * 0.04)).toFixed(1)}`).join(" ");

export function EnkPanel() {
  const lang = useLang();
  const ms = useSyncExternalStore(clock.subscribe, snapMs, () => SYN_MS * 100) / 100;
  const on = useSyncExternalStore(clock.subscribe, started, () => 1) === 1;
  const rtl = lang === "ar";
  const pre: string[] = [];
  const post: string[] = [];
  for (let m = 0; m <= ms + 1e-6; m += 0.04) {
    pre.push(`${xOf(m).toFixed(1)},${yA(preMv(m)).toFixed(1)}`);
    post.push(`${xOf(m).toFixed(1)},${yB(lessEpspMv(m)).toFixed(1)}`);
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
  const note = (text: string, x: number, y: number, color: string) => (
    <text x={x} y={y} fill={color} fontSize={8.5} textAnchor={rtl ? "end" : "start"} direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-drugs-enk">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#020d0c]" role="img" aria-label={tx(ENK_TITLE, lang)}>
        {head(tx(H.pre, lang), 11, PAINBUTTON_COLOR)}
        {head(tx(H.post, lang), B.top - 8, RELAY_COLOR)}
        {axis(yA, 30, PAINBUTTON_COLOR)}
        {axis(yA, -70, PAINBUTTON_COLOR)}
        {axis(yB, -62, RELAY_COLOR)}
        {axis(yB, -70, RELAY_COLOR)}
        <polyline points={FULL} fill="none" stroke={RELAY_COLOR} strokeOpacity={0.35} strokeWidth={1.3} strokeDasharray="3 3" />
        {note(tx(H.without, lang), xOf(5.6), yB(-62.4), RELAY_COLOR)}
        {on && ms > 5 && note(tx(H.with, lang), xOf(6.4), yB(-66.6) + 9, ENK_COLOR)}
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
        {on && post.length > 1 && <polyline points={post.join(" ")} fill="none" stroke={ENK_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && <circle cx={xOf(ms)} cy={yB(lessEpspMv(ms))} r={2.4} fill="#c9fff8" />}
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <tbody>
          {ENK_ROWS.map((r, i) => (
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
export function enkOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-drugs-enk",
    name: tx(ENK_TITLE, lang),
    cells: [["", tx(H.item, lang)], ...ENK_ROWS.map((r) => [tx(r.row, lang), blank ? "" : tx(r.is, lang)])],
  };
}
