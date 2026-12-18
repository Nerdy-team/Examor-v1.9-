"use client";
// The pain pathway at the side: two recordings scrolling with the lesson — the pain fibre where it enters the dorsal horn
// and the relay neuron leaving it — so the dampening by the enkephalin neuron is seen as fewer impulses on the relay; and
// the pathway's links with their roles (to an exam, blank: the roles).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { ENK_COLOR, PAIN_COLOR, RELAY_COLOR } from "./painScene";
import { DESCEND_AT, enkAt, PAIN_TRIP, painEmit, PRICK_AT, relayed, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const PAIN_TITLE: Tx = { en: "Pain pathway", fr: "Voie de la douleur", ar: "مسار الألم" };
const H = {
  pain: { en: "Pain fibre (entering the cord)", fr: "Fibre de la douleur (entrée de la moelle)", ar: "ليف الألم (عند دخول النخاع)" },
  relay: { en: "Relay neuron (to the brain)", fr: "Neurone relais (vers le cerveau)", ar: "العصبون الناقل (نحو الدماغ)" },
  enk: { en: "enkephalin neuron at work", fr: "neurone à enképhaline actif", ar: "العصبون الإنكيفاليني نشط" },
  item: { en: "Role", fr: "Rôle", ar: "الدور" },
} satisfies Record<string, Tx>;
export const PAIN_ROWS: { row: Tx; is: Tx }[] = [
  { row: { en: "Pain receptors (free nerve endings)", fr: "Récepteurs de la douleur (terminaisons libres)", ar: "مستقبلات الألم (نهايات عصبية حرة)" }, is: { en: "stimulated by the prick, they start impulses", fr: "stimulés par la piqûre, ils font naître des influx", ar: "تتنبه بالوخز فتنشأ سيالات عصبية" } },
  { row: { en: "Pain fibre (sensory neuron)", fr: "Fibre de la douleur (neurone sensitif)", ar: "ليف الألم (عصبون حسي)" }, is: { en: "carries them to the dorsal horn of the cord, by the dorsal root", fr: "les conduit à la corne dorsale de la moelle, par la racine dorsale", ar: "ينقلها إلى القرن الخلفي للنخاع عبر الجذر الخلفي" } },
  { row: { en: "Synapse in the dorsal horn", fr: "Synapse de la corne dorsale", ar: "المشبك في القرن الخلفي" }, is: { en: "passes the message on, with substance P", fr: "transmet le message, par la substance P", ar: "ينقل الرسالة بواسطة المادة ⁦P⁩" } },
  { row: { en: "Relay neuron", fr: "Neurone relais", ar: "العصبون الناقل" }, is: { en: "takes the message up to the brain", fr: "conduit le message au cerveau", ar: "يصعد بالرسالة إلى الدماغ" } },
  { row: { en: "Brain (sensory cortex)", fr: "Cerveau (cortex sensoriel)", ar: "الدماغ (القشرة الحسية)" }, is: { en: "pain is felt there", fr: "la douleur y est ressentie", ar: "فيه يحس بالألم" } },
  { row: { en: "Enkephalin neuron", fr: "Neurone à enképhaline", ar: "العصبون الإنكيفاليني" }, is: { en: "driven from the brain, it dampens the message in the dorsal horn", fr: "commandé par le cerveau, il atténue le message dans la corne dorsale", ar: "يتحكم فيه الدماغ فيخفف الرسالة في القرن الخلفي" } },
];

/** the seconds of lesson shown on the screen */
const SPAN = 6;
const W = 330;
const L = 8;
const R = W - 8;
const A = { top: 20, bot: 60 };
const B = { top: 92, bot: 132 };
const HT = 146;
const N = Math.ceil((span("pain").end - PRICK_AT) / 0.6) + 2;
/** the moments the impulses pass the two electrodes */
const PAIN_AT = Array.from({ length: N }, (_, i) => painEmit(i) + PAIN_TRIP);
const RELAY_AT = PAIN_AT.map((a, i) => (relayed(i) ? a + 0.5 : -1)).filter((a) => a >= 0);
const snapT = () => Math.round(clock.get().t * 20);
const fmtT = (t: number) => Math.round(t * 20) / 20;

export function PainPanel() {
  const lang = useLang();
  const t = useSyncExternalStore(clock.subscribe, snapT, () => 0) / 20;
  const rtl = lang === "ar";
  const x0 = t - SPAN;
  const xOf = (s: number) => L + ((s - x0) / SPAN) * (R - L);
  const train = (at: number[], top: number, bot: number) => {
    const base = bot - 6;
    let d = `M${L},${base}`;
    for (const a of at) {
      if (a < x0 || a > t) continue;
      const x = xOf(a);
      d += ` L${(x - 1.6).toFixed(1)},${base} L${x.toFixed(1)},${top + 2} L${(x + 2).toFixed(1)},${base + 3} L${(x + 3.4).toFixed(1)},${base}`;
    }
    return d + ` L${xOf(t).toFixed(1)},${base}`;
  };
  const head = (text: string, y: number, color: string) => (
    <text x={rtl ? R : L} y={y} fill={color} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  // the time the enkephalin neuron works on the screen
  const e0 = DESCEND_AT + 3;
  const on = enkAt(t) > 0;
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-drugs-pain">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#0d0a02]" role="img" aria-label={tx(PAIN_TITLE, lang)}>
        {head(tx(H.pain, lang), 12, PAIN_COLOR)}
        {head(tx(H.relay, lang), B.top - 8, RELAY_COLOR)}
        {on && (
          <>
            <rect x={Math.max(L, xOf(e0))} y={B.top - 2} width={R - Math.max(L, xOf(e0))} height={B.bot - B.top + 4} fill={ENK_COLOR} fillOpacity={0.08} />
            <text x={rtl ? Math.max(L, xOf(e0)) + 3 : R - 3} y={B.bot + 11} fill={ENK_COLOR} fontSize={8.5} textAnchor={rtl ? "start" : "end"} direction={rtl ? "rtl" : "ltr"}>
              {tx(H.enk, lang)}
            </text>
          </>
        )}
        <path d={train(PAIN_AT, A.top, A.bot)} fill="none" stroke={PAIN_COLOR} strokeWidth={1.4} strokeLinejoin="round" />
        <path d={train(RELAY_AT, B.top, B.bot)} fill="none" stroke={RELAY_COLOR} strokeWidth={1.4} strokeLinejoin="round" />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => {
          const s = Math.ceil(x0) + k;
          const x = xOf(s);
          return x >= L && x <= R ? <line key={s} x1={x} x2={x} y1={A.bot + 4} y2={A.bot + 8} stroke="#8e8e93" strokeOpacity={0.6} /> : null;
        })}
        <text x={rtl ? L : R} y={A.bot + 18} fill="#8e8e93" fontSize={8.5} textAnchor={rtl ? "start" : "end"}>
          1 s
        </text>
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <tbody>
          {PAIN_ROWS.map((r, i) => (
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
/** for tests: the impulses on the two screens at t */
export const painCounts = (t: number) => ({ pain: PAIN_AT.filter((a) => a > t - SPAN && a <= t).length, relay: RELAY_AT.filter((a) => a > t - SPAN && a <= t).length, t: fmtT(t) });

/** the table for an exam (blank: the roles) */
export function painOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-drugs-pain",
    name: tx(PAIN_TITLE, lang),
    cells: [["", tx(H.item, lang)], ...PAIN_ROWS.map((r) => [tx(r.row, lang), blank ? "" : tx(r.is, lang)])],
  };
}
