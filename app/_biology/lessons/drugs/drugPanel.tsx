"use client";
// Morphine and heroin at the side: the drug in the brain after an injection — morphine, then heroin (faster, more of it),
// drawn as the lesson goes — and enkephalin, morphine and heroin compared (to an exam, blank: the answers).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { ramp } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { MORPHINE_COLOR } from "./enkScene";
import { ENK_COLOR } from "./painScene";
import { heroinBrain, morphineBrain, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const DRUG_TITLE: Tx = { en: "Morphine and heroin", fr: "Morphine et héroïne", ar: "المورفين والهيروين" };
const HEROIN_LINE = "#ff9f0a";
const H = {
  brain: { en: "Drug in the brain after an injection", fr: "Drogue dans le cerveau après une injection", ar: "المخدر في الدماغ بعد الحقن" },
  min: { en: "min", fr: "min", ar: "د" },
  morphine: { en: "morphine", fr: "morphine", ar: "المورفين" },
  heroin: { en: "heroin", fr: "héroïne", ar: "الهيروين" },
} satisfies Record<string, Tx>;
export const DRUG_COLS: Tx[] = [
  { en: "Enkephalin", fr: "Enképhaline", ar: "الإنكيفالين" },
  { en: "Morphine", fr: "Morphine", ar: "المورفين" },
  { en: "Heroin", fr: "Héroïne", ar: "الهيروين" },
];
export const DRUG_ROWS: { row: Tx; is: [Tx, Tx, Tx] }[] = [
  {
    row: { en: "Origin", fr: "Origine", ar: "المصدر" },
    is: [
      { en: "made by neurons", fr: "fabriquée par des neurones", ar: "تركبه عصبونات" },
      { en: "from the opium poppy", fr: "tirée du pavot", ar: "يستخلص من الخشخاش" },
      { en: "made from morphine", fr: "fabriquée à partir de la morphine", ar: "يصنع من المورفين" },
    ],
  },
  {
    row: { en: "Binds", fr: "Se fixe sur", ar: "يتثبت على" },
    is: [
      { en: "opioid receptors", fr: "récepteurs opioïdes", ar: "المستقبلات الأفيونية" },
      { en: "the same receptors", fr: "les mêmes récepteurs", ar: "نفس المستقبلات" },
      { en: "the same, once become morphine", fr: "les mêmes, une fois redevenue morphine", ar: "نفسها بعد تحوله إلى مورفين" },
    ],
  },
  {
    row: { en: "Removal", fr: "Élimination", ar: "الإزالة" },
    is: [
      { en: "broken down in seconds", fr: "dégradée en quelques secondes", ar: "يفكك في ثوان" },
      { en: "slowly (hours)", fr: "lentement (des heures)", ar: "ببطء (ساعات)" },
      { en: "becomes morphine", fr: "devient morphine", ar: "يتحول إلى مورفين" },
    ],
  },
  {
    row: { en: "Effect", fr: "Effet", ar: "التأثير" },
    is: [
      { en: "dampens pain briefly", fr: "atténue brièvement la douleur", ar: "يخفف الألم لمدة قصيرة" },
      { en: "strong, long relief of pain", fr: "soulagement fort et long", ar: "تسكين قوي وطويل للألم" },
      { en: "faster, stronger; euphoria", fr: "plus rapide, plus fort ; euphorie", ar: "أسرع وأقوى؛ نشوة" },
    ],
  },
  {
    row: { en: "Danger", fr: "Danger", ar: "الخطر" },
    is: [
      { en: "none", fr: "aucun", ar: "لا خطر" },
      { en: "dependence (used only under medical care)", fr: "dépendance (utilisée sous contrôle médical)", ar: "الإدمان (يستعمل تحت المراقبة الطبية فقط)" },
      { en: "strong dependence, overdose", fr: "forte dépendance, overdose", ar: "إدمان شديد، جرعة زائدة قاتلة" },
    ],
  },
];

const W = 330;
const L = 30;
const R = W - 10;
const TOP = 26;
const BOT = 120;
const HT = 138;
const MAX_MIN = 60;
const xOf = (min: number) => L + (min / MAX_MIN) * (R - L);
const yOf = (v: number) => BOT - (v / 1.5) * (BOT - TOP);
const snap = () => {
  const t = clock.get().t;
  const m = ramp(t, span("drugarrive").start, span("drugpain").end);
  const h = ramp(t, span("heroin").start + 1, span("heroin").end - 2);
  return `${Math.round(m * 120)}:${Math.round(h * 120)}`;
};
const line = (f: (min: number) => number, upTo: number) => {
  const pts: string[] = [];
  for (let m = 0; m <= upTo + 1e-6; m += 0.5) pts.push(`${xOf(m).toFixed(1)},${yOf(f(m)).toFixed(1)}`);
  return pts.join(" ");
};

export function DrugPanel() {
  const lang = useLang();
  const [m, h] = useSyncExternalStore(clock.subscribe, snap, () => "120:120")
    .split(":")
    .map((v) => Number(v) / 120);
  const rtl = lang === "ar";
  const label = (text: string, x: number, y: number, color: string) => (
    <text x={x} y={y} fill={color} fontSize={9} fontWeight={600} textAnchor={rtl ? "end" : "start"} direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-drugs-drug">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#0a0d02]" role="img" aria-label={tx(DRUG_TITLE, lang)}>
        <text x={rtl ? R : L} y={13} fill="#f5f5f7" fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
          {tx(H.brain, lang)}
        </text>
        <line x1={L} x2={R} y1={BOT} y2={BOT} stroke="#8e8e93" strokeOpacity={0.6} />
        <line x1={L} x2={L} y1={TOP - 4} y2={BOT} stroke="#8e8e93" strokeOpacity={0.6} />
        {[0, 15, 30, 45, 60].map((v) => (
          <text key={v} x={xOf(v)} y={BOT + 11} fill="#8e8e93" fontSize={9} textAnchor="middle">
            {v}
          </text>
        ))}
        <text x={R} y={HT - 1} fill="#8e8e93" fontSize={9} textAnchor="end">
          {tx(H.min, lang)}
        </text>
        {m > 0 && <polyline points={line(morphineBrain, m * MAX_MIN)} fill="none" stroke={MORPHINE_COLOR} strokeWidth={1.8} strokeLinejoin="round" />}
        {m > 0.4 && label(tx(H.morphine, lang), xOf(rtl ? 46 : 30), yOf(morphineBrain(30)) - 6, MORPHINE_COLOR)}
        {h > 0 && <polyline points={line(heroinBrain, h * MAX_MIN)} fill="none" stroke={HEROIN_LINE} strokeWidth={1.8} strokeLinejoin="round" />}
        {h > 0.15 && label(tx(H.heroin, lang), xOf(rtl ? 15 : 7), yOf(heroinBrain(5)) - 5, HEROIN_LINE)}
      </svg>
      <table className="w-full border-collapse text-[10.5px]" dir={rtl ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th />
            {DRUG_COLS.map((c, i) => (
              <th key={i} className="py-1 px-1 text-start font-semibold" style={{ color: [ENK_COLOR, MORPHINE_COLOR, HEROIN_LINE][i] }}>
                {tx(c, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DRUG_ROWS.map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep) align-top">
              <td className="py-1 px-1 font-semibold text-(--b-soft)">{tx(r.row, lang)}</td>
              {r.is.map((c, j) => (
                <td key={j} className="py-1 px-1" dir="auto">
                  {tx(c, lang)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the answers) */
export function drugOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-drugs-drug",
    name: tx(DRUG_TITLE, lang),
    cells: [["", ...DRUG_COLS.map((c) => tx(c, lang))], ...DRUG_ROWS.map((r) => [tx(r.row, lang), ...r.is.map((c) => (blank ? "" : tx(c, lang)))])],
  };
}
