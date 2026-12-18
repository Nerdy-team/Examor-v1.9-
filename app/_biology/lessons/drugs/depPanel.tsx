"use client";
// Dependence at the side: a calendar of the days (the dose taken each day growing, then stopped), and over the same days
// the enkephalin still made, the dose needed and the pain felt — drawn as the lesson goes; and the words of dependence
// (to an exam, blank: the meanings).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { MORPHINE_COLOR } from "./enkScene";
import { ENK_COLOR } from "./painScene";
import { CAL_DAYS, dayAt, doseOn, enkMade, LAST_DOSE_DAY, painFelt, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const DEP_TITLE: Tx = { en: "Dependence", fr: "La dépendance", ar: "الإدمان" };
const STOP_COLOR = "#ff453a";
const H = {
  day: { en: "day", fr: "jour", ar: "اليوم" },
  dose: { en: "dose of morphine", fr: "dose de morphine", ar: "جرعة المورفين" },
  enk: { en: "enkephalin made", fr: "enképhaline fabriquée", ar: "الإنكيفالين المركب" },
  pain: { en: "pain felt", fr: "douleur ressentie", ar: "الألم المحسوس" },
  term: { en: "Meaning", fr: "Sens", ar: "المعنى" },
} satisfies Record<string, Tx>;
export const DEP_ROWS: { row: Tx; is: Tx }[] = [
  { row: { en: "Less enkephalin", fr: "Moins d'enképhaline", ar: "نقص الإنكيفالين" }, is: { en: "with morphine on its receptors every day, the enkephalin neurons make less and less", fr: "avec la morphine chaque jour sur ses récepteurs, les neurones à enképhaline en fabriquent de moins en moins", ar: "مع المورفين على المستقبلات كل يوم تركب العصبونات الإنكيفالينية كمية أقل فأقل" } },
  { row: { en: "Tolerance", fr: "Tolérance", ar: "التعود" }, is: { en: "the same dose works less: bigger and bigger doses are needed", fr: "la même dose agit moins : il faut des doses de plus en plus fortes", ar: "نفس الجرعة يقل تأثيرها: تلزم جرعات متزايدة" } },
  { row: { en: "Dependence (addiction)", fr: "Dépendance (addiction)", ar: "الإدمان (التبعية)" }, is: { en: "the body can no longer do without the drug", fr: "le corps ne peut plus se passer de la drogue", ar: "لا يستطيع الجسم الاستغناء عن المخدر" } },
  { row: { en: "Withdrawal", fr: "Manque (sevrage)", ar: "أعراض الحرمان" }, is: { en: "drug stopped: no enkephalin, much substance P — strong pain and suffering", fr: "drogue arrêtée : plus d'enképhaline, beaucoup de substance P — forte douleur et souffrance", ar: "عند التوقف: لا إنكيفالين ومادة ⁦P⁩ كثيرة — ألم شديد ومعاناة" } },
];

const W = 330;
const COLS = 11;
const CELL = 28;
const CX = (W - COLS * CELL) / 2;
const ROWS = Math.ceil(CAL_DAYS / COLS);
const CAL_H = ROWS * CELL + 6;
const L = 14;
const R = W - 10;
const TOP = CAL_H + 22;
const BOT = TOP + 74;
const HT = BOT + 26;
const xOf = (d: number) => L + ((d - 1) / (CAL_DAYS - 1)) * (R - L);
const yOf = (v: number) => BOT - v * (BOT - TOP);
const DOSE_MAX = doseOn(LAST_DOSE_DAY);
const snapDay = () => {
  const t = clock.get().t;
  return t < span("dependence").start ? 0 : Math.round(dayAt(t) * 4);
};

export function DepPanel() {
  const lang = useLang();
  const d = useSyncExternalStore(clock.subscribe, snapDay, () => CAL_DAYS * 4) / 4;
  const rtl = lang === "ar";
  const curve = (f: (day: number) => number) => {
    const pts: string[] = [];
    for (let x = 1; x <= Math.max(1, d) + 1e-6; x += 0.25) pts.push(`${xOf(x).toFixed(1)},${yOf(f(x)).toFixed(1)}`);
    return pts.join(" ");
  };
  const legend = (text: string, i: number, color: string) => (
    <text key={i} x={rtl ? R - i * 104 : L + i * 104} y={TOP - 6} fill={color} fontSize={8.5} fontWeight={600} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
      {text}
    </text>
  );
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-drugs-dep">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#0b0b0d]" role="img" aria-label={tx(DEP_TITLE, lang)}>
        {Array.from({ length: CAL_DAYS }, (_, i) => {
          const day = i + 1;
          const col = rtl ? COLS - 1 - (i % COLS) : i % COLS;
          const x = CX + col * CELL;
          const y = 4 + Math.floor(i / COLS) * CELL;
          const past = day <= d;
          const now = day === Math.floor(d);
          const stopped = day > LAST_DOSE_DAY;
          const dose = doseOn(day) / DOSE_MAX;
          return (
            <g key={day} opacity={past ? 1 : 0.28}>
              <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx={4} fill={stopped && past ? "#3a0d0b" : "#1c1c1e"} stroke={now ? "#f5f5f7" : "none"} strokeWidth={1.3} />
              <text x={x + 4} y={y + 10} fill="#8e8e93" fontSize={7.5}>
                {day}
              </text>
              {!stopped && <rect x={x + CELL - 9} y={y + CELL - 4 - 18 * dose} width={4} height={18 * dose} rx={1.5} fill={MORPHINE_COLOR} />}
              {stopped && (
                <text x={x + CELL / 2 + 3} y={y + CELL - 6} fill={STOP_COLOR} fontSize={11} textAnchor="middle">
                  ✕
                </text>
              )}
            </g>
          );
        })}
        {legend(tx(H.dose, lang), 0, MORPHINE_COLOR)}
        {legend(tx(H.enk, lang), 1, ENK_COLOR)}
        {legend(tx(H.pain, lang), 2, STOP_COLOR)}
        <line x1={L} x2={R} y1={BOT} y2={BOT} stroke="#8e8e93" strokeOpacity={0.6} />
        {d > 0 && (
          <>
            <polyline points={curve((x) => doseOn(x) / DOSE_MAX)} fill="none" stroke={MORPHINE_COLOR} strokeWidth={1.7} strokeLinejoin="round" />
            <polyline points={curve(enkMade)} fill="none" stroke={ENK_COLOR} strokeWidth={1.7} strokeLinejoin="round" />
            <polyline points={curve(painFelt)} fill="none" stroke={STOP_COLOR} strokeWidth={1.7} strokeLinejoin="round" />
          </>
        )}
        {[1, 10, 20, 30].map((v) => (
          <text key={v} x={xOf(v)} y={BOT + 11} fill="#8e8e93" fontSize={8.5} textAnchor="middle">
            {v}
          </text>
        ))}
        <text x={rtl ? L : R} y={HT - 2} fill="#8e8e93" fontSize={8.5} textAnchor={rtl ? "start" : "end"} direction={rtl ? "rtl" : "ltr"}>
          {tx(H.day, lang)}
        </text>
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={rtl ? "rtl" : "ltr"}>
        <tbody>
          {DEP_ROWS.map((r, i) => (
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

/** the table for an exam (blank: the meanings) */
export function depOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-drugs-dep",
    name: tx(DEP_TITLE, lang),
    cells: [["", tx(H.term, lang)], ...DEP_ROWS.map((r) => [tx(r.row, lang), blank ? "" : tx(r.is, lang)])],
  };
}
