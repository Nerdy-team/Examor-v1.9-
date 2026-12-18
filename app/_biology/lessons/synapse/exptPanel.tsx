"use client";
// The experiments at the side: what the electrodes record in the experiment being played — the terminal's potential and
// the muscle fibre's under the end plate — or, for the fluorescent antibodies, the picture under the microscope; and the
// results table, each row filled in once its result is seen (to an exam, blank: the fibre's answer and the conclusions).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { SOMA_COLOR } from "./motoneuron";
import { ANTIBODY_COLOR, ACH_COLOR, CA_COLOR, CURARE_COLOR, ESERINE_COLOR, MYOFIBRIL_COLOR } from "./synapseScene";
import { ANTIBODY_N, antibodyAt, type Expt, exptAt, exptDone, exptMv, exptTime, EXPTS, MUSCLE_AP, span, SYN_MS, synMsAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const EXPT_TITLE: Tx = { en: "Experiments on the junction", fr: "Expériences sur la jonction", ar: "تجارب على الموصل العصبي العضلي" };
const H = {
  expt: { en: "Experiment", fr: "Expérience", ar: "التجربة" },
  pre: { en: "Terminal", fr: "Terminaison", ar: "النهاية" },
  post: { en: "Muscle fibre", fr: "Fibre musculaire", ar: "الليف العضلي" },
  conclusion: { en: "Conclusion", fr: "Conclusion", ar: "الاستنتاج" },
  threshold: { en: "threshold", fr: "seuil", ar: "العتبة" },
  photo: { en: "Under the fluorescence microscope", fr: "Au microscope à fluorescence", ar: "بالمجهر الفلوري" },
  axon: { en: "motor axon", fr: "axone moteur", ar: "محور حركي" },
  fibre: { en: "muscle fibre", fr: "fibre musculaire", ar: "ليف عضلي" },
} satisfies Record<string, Tx>;
const T = (en: string, fr: string, ar: string): Tx => ({ en, fr, ar });
export const EXPT_ROWS: Record<Expt, { name: Tx; pre: Tx; post: Tx; then: Tx; color: string }> = {
  noca: {
    name: T("No Ca²⁺ in the medium", "Sans Ca²⁺ dans le milieu", "وسط دون ⁦Ca²⁺⁩"),
    pre: T("action potential", "potentiel d'action", "كمون عمل"),
    post: T("no response", "aucune réponse", "لا استجابة"),
    then: T("Ca²⁺ entry triggers the release of ACh", "L'entrée de Ca²⁺ déclenche la libération de l'ACh", "دخول ⁦Ca²⁺⁩ ضروري لتحرير ⁦ACh⁩"),
    color: CA_COLOR,
  },
  inject: {
    name: T("ACh injected into the cleft", "ACh injectée dans la fente", "حقن ⁦ACh⁩ في الشق"),
    pre: T("at rest (not stimulated)", "au repos (non stimulée)", "في راحة (غير منبهة)"),
    post: T("end-plate potential, action potential, contraction", "potentiel de plaque, potentiel d'action, contraction", "كمون لوحة، كمون عمل، تقلص"),
    then: T("ACh alone excites the fibre: it is the neurotransmitter", "L'ACh seule excite la fibre : c'est le neurotransmetteur", "يكفي ⁦ACh⁩ وحده لتنبيه الليف: إنه المبلغ العصبي"),
    color: ACH_COLOR,
  },
  immuno: {
    name: T("Fluorescent antibodies against the ACh receptors", "Anticorps fluorescents anti-récepteurs à ACh", "أجسام مضادة مفلورة ضد مستقبلات ⁦ACh⁩"),
    pre: T("no fluorescence", "pas de fluorescence", "لا تفلور"),
    post: T("fluorescent under the terminal", "fluorescente sous la terminaison", "متفلور تحت النهاية"),
    then: T("The ACh receptors are on the postsynaptic membrane", "Les récepteurs à ACh sont sur la membrane postsynaptique", "توجد مستقبلات ⁦ACh⁩ على الغشاء بعد المشبكي"),
    color: ANTIBODY_COLOR,
  },
  curare: {
    name: T("Curare", "Curare", "الكورار"),
    pre: T("action potential", "potentiel d'action", "كمون عمل"),
    post: T("no response: paralysis", "aucune réponse : paralysie", "لا استجابة: شلل"),
    then: T("Curare blocks the ACh receptors", "Le curare bloque les récepteurs à ACh", "يثبط الكورار مستقبلات ⁦ACh⁩"),
    color: CURARE_COLOR,
  },
  eserine: {
    name: T("Eserine", "Ésérine", "الإيزيرين"),
    pre: T("one action potential", "un seul potentiel d'action", "كمون عمل واحد"),
    post: T("repeated action potentials, lasting contraction", "potentiels d'action répétés, contraction prolongée", "كمونات عمل متكررة، تقلص مستمر"),
    then: T("AChE ends the message by breaking ACh down", "L'AChE arrête le message en dégradant l'ACh", "ينهي الإنزيم الرسالة بتفكيك ⁦ACh⁩"),
    color: ESERINE_COLOR,
  },
};

const W = 330;
const L = 34;
const R = W - 8;
const A = { top: 18, bot: 74, hi: 40, lo: -85 };
const B = { top: 98, bot: 176, hi: 40, lo: -85 };
const HT = 198;
const xOf = (ms: number) => L + (ms / SYN_MS) * (R - L);
const yA = (mv: number) => A.top + ((A.hi - mv) / (A.hi - A.lo)) * (A.bot - A.top);
const yB = (mv: number) => B.top + ((B.hi - mv) / (B.hi - B.lo)) * (B.bot - B.top);
const fmt = (v: number) => (v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`);
const snapEx = () => EXPTS.indexOf(exptAt(clock.get().t)?.id ?? "noca");
const snapMs = () => Math.round(synMsAt(exptTime(clock.get().t)) * 100);
const snapDone = () => EXPTS.reduce((m, id, i) => (exptDone(id, clock.get().t) ? m | (1 << i) : m), 0);
const snapFluo = () => {
  const e = exptAt(clock.get().t);
  if (e?.id !== "immuno") return clock.get().t >= span("immuno").end ? 40 : 0;
  let s = 0;
  for (let j = 0; j < ANTIBODY_N; j++) s += antibodyAt(j, e.local);
  return Math.round((s / ANTIBODY_N) * 40);
};
const started = () => ((exptAt(clock.get().t)?.local ?? 0) >= 2 ? 1 : 0);

/** the end plate under the fluorescence microscope: a muscle fibre, the motor axon's branches on it, and where the antibodies are */
function Photo({ fluo, lang }: { fluo: number; lang: Lang }) {
  const rtl = lang === "ar";
  const branches = [
    "M150,18 C150,40 146,58 140,72 C128,82 112,88 96,90",
    "M140,72 C150,84 168,90 190,92 C204,94 214,100 222,108",
    "M140,72 C138,88 134,100 124,112",
    "M190,92 C196,104 192,116 182,124",
  ];
  return (
    <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#020604]" role="img" aria-label={tx(H.photo, lang)}>
      <defs>
        <filter id="fluo-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>
      <text x={rtl ? R : 10} y={13} fill="#8e8e93" fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
        {tx(H.photo, lang)}
      </text>
      {/* the muscle fibre, faintly striped */}
      <rect x={14} y={70} width={302} height={84} rx={36} fill={MYOFIBRIL_COLOR} fillOpacity={0.07} stroke={MYOFIBRIL_COLOR} strokeOpacity={0.35} />
      {Array.from({ length: 40 }, (_, i) => (
        <line key={i} x1={26 + i * 7.2} x2={26 + i * 7.2} y1={76} y2={148} stroke={MYOFIBRIL_COLOR} strokeOpacity={0.08} strokeWidth={2.4} />
      ))}
      {/* the motor axon and its branches (not lit: the antibodies do not bind them) */}
      {branches.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={SOMA_COLOR} strokeOpacity={0.28} strokeWidth={i ? 5 : 6} strokeLinecap="round" />
      ))}
      {/* the receptors lit under the branches */}
      <g opacity={fluo} filter="url(#fluo-blur)">
        {branches.slice(1).map((d, i) => (
          <path key={i} d={d} fill="none" stroke={ANTIBODY_COLOR} strokeWidth={11} strokeLinecap="round" />
        ))}
        <path d="M140,72 C128,82 112,88 96,90" fill="none" stroke={ANTIBODY_COLOR} strokeWidth={11} strokeLinecap="round" />
      </g>
      <g opacity={fluo}>
        {branches.slice(1).map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#f4ffb0" strokeWidth={3} strokeLinecap="round" />
        ))}
        <path d="M140,72 C128,82 112,88 96,90" fill="none" stroke="#f4ffb0" strokeWidth={3} strokeLinecap="round" />
      </g>
      <text x={162} y={34} fill={SOMA_COLOR} fillOpacity={0.8} fontSize={9} direction={rtl ? "rtl" : "ltr"} textAnchor={rtl ? "end" : "start"}>
        {tx(H.axon, lang)}
      </text>
      <text x={rtl ? 300 : 30} y={176} fill={MYOFIBRIL_COLOR} fillOpacity={0.8} fontSize={9} direction={rtl ? "rtl" : "ltr"} textAnchor="start">
        {tx(H.fibre, lang)}
      </text>
    </svg>
  );
}

export function ExptPanel() {
  const lang = useLang();
  const id = EXPTS[useSyncExternalStore(clock.subscribe, snapEx, () => 0)];
  const ms = useSyncExternalStore(clock.subscribe, snapMs, () => SYN_MS * 100) / 100;
  const done = useSyncExternalStore(clock.subscribe, snapDone, () => 31);
  const fluo = useSyncExternalStore(clock.subscribe, snapFluo, () => 40) / 40;
  const on = useSyncExternalStore(clock.subscribe, started, () => 1) === 1;
  const rtl = lang === "ar";
  const pre: string[] = [];
  const post: string[] = [];
  if (id !== "immuno")
    for (let m = 0; m <= ms + 1e-6; m += 0.04) {
      const v = exptMv(id, m)!;
      pre.push(`${xOf(m).toFixed(1)},${yA(v.pre).toFixed(1)}`);
      post.push(`${xOf(m).toFixed(1)},${yB(v.post).toFixed(1)}`);
    }
  const head = (text: string, y: number, color: string) => (
    <text x={rtl ? R : L} y={y} fill={color} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  const now = exptMv(id, ms);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-synapse-experiments">
      {id === "immuno" ? (
        <Photo fluo={fluo} lang={lang} />
      ) : (
        <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(EXPT_ROWS[id].name, lang)}>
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
          {/* the stimulus on the nerve (none with the injection) */}
          {id !== "inject" && on && <line x1={xOf(0)} x2={xOf(0)} y1={yA(-70) + 4} y2={yA(-70) - 10} stroke="#ffd60a" strokeWidth={1.6} />}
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
          {on && now && <circle cx={xOf(ms)} cy={yB(now.post)} r={2.4} fill="#ffd1dc" />}
          {on && id === "eserine" && ms > MUSCLE_AP + 5 && <rect x={xOf(MUSCLE_AP)} y={B.top - 3} width={xOf(ms) - xOf(MUSCLE_AP)} height={B.bot - B.top + 6} fill={ESERINE_COLOR} fillOpacity={0.05} />}
        </svg>
      )}
      <table className="w-full border-collapse text-[10.5px] leading-tight" dir={rtl ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.expt, H.pre, H.post, H.conclusion].map((h, i) => (
              <th key={i} className="py-1 px-1 text-start font-semibold align-bottom">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {EXPTS.map((e, i) => {
            const r = EXPT_ROWS[e];
            const shown = (done >> i) & 1;
            return (
              <tr key={e} className="border-t border-(--b-sep) align-top" style={{ background: e === id ? "rgba(255,255,255,0.07)" : undefined }}>
                <td className="py-1 px-1 font-semibold" style={{ color: r.color }}>
                  {tx(r.name, lang)}
                </td>
                <td className="py-1 px-1">{shown ? tx(r.pre, lang) : ""}</td>
                <td className="py-1 px-1">{shown ? tx(r.post, lang) : ""}</td>
                <td className="py-1 px-1">{shown ? tx(r.then, lang) : ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** the results table for an exam (blank: the fibre's answer and the conclusions) */
export function exptOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-synapse-experiments",
    name: tx(EXPT_TITLE, lang),
    cells: [
      [H.expt, H.pre, H.post, H.conclusion].map((h) => tx(h, lang)),
      ...EXPTS.map((e) => {
        const r = EXPT_ROWS[e];
        return [tx(r.name, lang), tx(r.pre, lang), blank ? "" : tx(r.post, lang), blank ? "" : tx(r.then, lang)];
      }),
    ],
  };
}
