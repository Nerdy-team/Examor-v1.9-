"use client";
// The neuromuscular junction at the side: the terminal's action potential and the muscle fibre's potential under the end
// plate — the end-plate potential reaching the threshold, then the muscle action potential — drawn as the lesson goes;
// and what is special about this synapse (to an exam, blank: the answers).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { SOMA_COLOR } from "./motoneuron";
import { MYOFIBRIL_COLOR } from "./synapseScene";
import { MUSCLE_AP, muscleMv, nmjTime, preMv, span, SYN_MS, synMsAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const NMJ_TITLE: Tx = { en: "Neuromuscular junction", fr: "Jonction neuromusculaire", ar: "الموصل العصبي العضلي" };
const H = {
  pre: { en: "Axon terminal", fr: "Terminaison axonique", ar: "نهاية المحور" },
  post: { en: "Muscle fibre (end plate)", fr: "Fibre musculaire (plaque)", ar: "الليف العضلي (اللوحة)" },
  threshold: { en: "threshold", fr: "seuil", ar: "العتبة" },
  epp: { en: "end-plate potential", fr: "potentiel de plaque", ar: "كمون اللوحة" },
  ap: { en: "muscle action potential", fr: "potentiel d'action musculaire", ar: "كمون عمل عضلي" },
  item: { en: "At the junction", fr: "À la jonction", ar: "في الموصل" },
} satisfies Record<string, Tx>;
export const NMJ_ROWS: { row: Tx; is: Tx }[] = [
  { row: { en: "Neurotransmitter", fr: "Neurotransmetteur", ar: "المبلغ العصبي" }, is: { en: "acetylcholine (ACh)", fr: "acétylcholine (ACh)", ar: "الأستيل كولين ⁦(ACh)⁩" } },
  { row: { en: "Receptors", fr: "Récepteurs", ar: "المستقبلات" }, is: { en: "ACh receptor-channels: Na⁺ enters", fr: "récepteurs-canaux à ACh : Na⁺ entre", ar: "قنوات مستقبلة لـ ⁦ACh⁩: يدخل ⁦Na⁺⁩" } },
  { row: { en: "Postsynaptic potential", fr: "Potentiel postsynaptique", ar: "الكمون بعد المشبكي" }, is: { en: "the end-plate potential, big enough to reach the threshold", fr: "le potentiel de plaque, assez grand pour atteindre le seuil", ar: "كمون اللوحة المحركة، كبير بما يكفي لبلوغ العتبة" } },
  { row: { en: "Answer of the fibre", fr: "Réponse de la fibre", ar: "استجابة الليف" }, is: { en: "a muscle action potential, then contraction", fr: "un potentiel d'action musculaire, puis la contraction", ar: "كمون عمل عضلي ثم التقلص" } },
  { row: { en: "Removal of ACh", fr: "Élimination de l'ACh", ar: "إزالة ⁦ACh⁩" }, is: { en: "acetylcholinesterase: ACh → choline + acetate", fr: "acétylcholinestérase : ACh → choline + acétate", ar: "إنزيم الأستيل كولين أستراز: الأستيل كولين ← كولين + أسيتات" } },
  { row: { en: "Choline", fr: "Choline", ar: "الكولين" }, is: { en: "taken back into the terminal to make new ACh", fr: "recaptée par la terminaison pour refaire de l'ACh", ar: "يعاد امتصاصه إلى النهاية لتركيب ⁦ACh⁩ جديد" } },
];

const W = 330;
const L = 34;
const R = W - 8;
const A = { top: 18, bot: 74, hi: 40, lo: -85 };
const B = { top: 98, bot: 176, hi: 40, lo: -85 };
const HT = 198;
const xOf = (ms: number) => L + (ms / SYN_MS) * (R - L);
const yA = (mv: number) => A.top + ((A.hi - mv) / (A.hi - A.lo)) * (A.bot - A.top);
const yB = (mv: number) => B.top + ((B.hi - mv) / (B.hi - B.lo)) * (B.bot - B.top);
const snapMs = () => Math.round(synMsAt(nmjTime(clock.get().t)) * 100);
const started = () => (clock.get().t >= span("achrelease").start + 1 ? 1 : 0);
const fmt = (v: number) => (v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`);

export function NmjPanel() {
  const lang = useLang();
  const ms = useSyncExternalStore(clock.subscribe, snapMs, () => SYN_MS * 100) / 100;
  const on = useSyncExternalStore(clock.subscribe, started, () => 1) === 1;
  const rtl = lang === "ar";
  const pre: string[] = [];
  const post: string[] = [];
  for (let m = 0; m <= ms + 1e-6; m += 0.04) {
    pre.push(`${xOf(m).toFixed(1)},${yA(preMv(m)).toFixed(1)}`);
    post.push(`${xOf(m).toFixed(1)},${yB(muscleMv(m)).toFixed(1)}`);
  }
  const head = (text: string, y: number, color: string) => (
    <text x={rtl ? R : L} y={y} fill={color} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-synapse-nmj">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(NMJ_TITLE, lang)}>
        {head(tx(H.pre, lang), 11, SOMA_COLOR)}
        {head(tx(H.post, lang), B.top - 8, MYOFIBRIL_COLOR)}
        {[30, -70].map((mv) => (
          <g key={mv}>
            <line x1={L} x2={R} y1={yA(mv)} y2={yA(mv)} stroke={SOMA_COLOR} strokeOpacity={0.2} strokeDasharray="4 4" />
            <text x={L - 4} y={yA(mv) + 3.5} fill={SOMA_COLOR} fillOpacity={0.8} fontSize={9.5} textAnchor="end">
              {fmt(mv)}
            </text>
            <line x1={L} x2={R} y1={yB(mv)} y2={yB(mv)} stroke={MYOFIBRIL_COLOR} strokeOpacity={0.2} strokeDasharray="4 4" />
            <text x={L - 4} y={yB(mv) + 3.5} fill={MYOFIBRIL_COLOR} fillOpacity={0.8} fontSize={9.5} textAnchor="end">
              {fmt(mv)}
            </text>
          </g>
        ))}
        <line x1={L} x2={R} y1={yB(-55)} y2={yB(-55)} stroke="#ffd60a" strokeOpacity={0.45} strokeDasharray="2 3" />
        <text x={rtl ? L + 2 : R - 2} y={yB(-55) - 3} fill="#ffd60a" fillOpacity={0.8} fontSize={8.5} textAnchor="end" direction={rtl ? "rtl" : "ltr"}>
          {tx(H.threshold, lang)}
        </text>
        {on && ms > MUSCLE_AP && (
          <>
            <text x={xOf(MUSCLE_AP) + 8} y={yB(-55) + 13} fill={MYOFIBRIL_COLOR} fontSize={8.5} textAnchor={rtl ? "end" : "start"} direction={rtl ? "rtl" : "ltr"}>
              {tx(H.epp, lang)}
            </text>
            <text x={xOf(MUSCLE_AP + 1.2) + 4} y={yB(30) + 4} fill={MYOFIBRIL_COLOR} fontSize={8.5} textAnchor={rtl ? "end" : "start"} direction={rtl ? "rtl" : "ltr"}>
              {tx(H.ap, lang)}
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
        {on && pre.length > 1 && <polyline points={pre.join(" ")} fill="none" stroke={SOMA_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && post.length > 1 && <polyline points={post.join(" ")} fill="none" stroke={MYOFIBRIL_COLOR} strokeWidth={1.7} strokeLinejoin="round" />}
        {on && <circle cx={xOf(ms)} cy={yB(muscleMv(ms))} r={2.4} fill="#ffd1dc" />}
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <tbody>
          {NMJ_ROWS.map((r, i) => (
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
export function nmjOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-synapse-nmj",
    name: tx(NMJ_TITLE, lang),
    cells: [["", tx(H.item, lang)], ...NMJ_ROWS.map((r) => [tx(r.row, lang), blank ? "" : tx(r.is, lang)])],
  };
}
