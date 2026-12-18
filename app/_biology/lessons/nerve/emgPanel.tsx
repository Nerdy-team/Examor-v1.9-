"use client";
// The reflex's recordings at the side, drawn as the lesson goes: the impulses on the sensory fibre (from the spindles),
// the electrical activity of the quadriceps and of the hamstring (electromyograms). After each tap: a burst on the
// sensory fibre, a burst in the quadriceps, and silence in the hamstring, which had a little steady activity (its tone).
// Its table can go to an exam (blank: what each recording does after the tap, for the students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { MOTORH_COLOR, QUAD_COLOR, SENSORY_COLOR } from "./reflex";
import { HAM_EVERY, HAM_TRIP, hamQuietAt, RUNS, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const EMG_TITLE: Tx = { en: "Recordings of the reflex", fr: "Enregistrements du réflexe", ar: "تسجيلات المنعكس" };
const ROWS = [
  { id: "sensory", name: { en: "Sensory fibre (spindles)", fr: "Fibre sensitive (fuseaux)", ar: "الليف الحسي (المغازل)" }, color: SENSORY_COLOR },
  { id: "quad", name: { en: "Quadriceps (extensor)", fr: "Quadriceps (extenseur)", ar: "رباعية الرؤوس (باسطة)" }, color: QUAD_COLOR },
  { id: "ham", name: { en: "Hamstring (flexor)", fr: "Ischio-jambiers (fléchisseurs)", ar: "العضلة المثنية (قابضة)" }, color: MOTORH_COLOR },
] as const;
const H = {
  rec: { en: "Recording", fr: "Enregistrement", ar: "التسجيل" },
  before: { en: "Before the tap", fr: "Avant le choc", ar: "قبل الطرقة" },
  after: { en: "After the tap", fr: "Après le choc", ar: "بعد الطرقة" },
  time: { en: "time (slowed down)", fr: "temps (ralenti)", ar: "الزمن (مبطأ)" },
  tap: { en: "tap", fr: "choc", ar: "طرقة" },
} satisfies Record<string, Tx>;
const BEFORE: Tx[] = [
  { en: "a few impulses", fr: "quelques influx", ar: "بعض السيالات" },
  { en: "almost silent", fr: "presque silencieux", ar: "شبه صامت" },
  { en: "a little steady activity (tone)", fr: "une faible activité permanente (tonus)", ar: "نشاط ضعيف دائم (توتر)" },
];
const AFTER: Tx[] = [
  { en: "a burst of impulses", fr: "une salve d'influx", ar: "دفعة من السيالات" },
  { en: "a burst of activity: it contracts", fr: "une bouffée d'activité : il se contracte", ar: "نشاط قوي: تتقلص" },
  { en: "silent: it relaxes", fr: "silence : ils se relâchent", ar: "صمت: ترتخي" },
];

const W = 330;
const ROW_H = 54;
const LEFT = 0;
const DT = 0.02;
const T0 = span("reflex").start;
const T1 = span("reflex").end;
const xOf = (t: number) => LEFT + ((t - T0) / (T1 - T0)) * (W - LEFT);
/** a steady small noise (the same every time) */
const noise = (t: number, k: number) => Math.sin(t * 91.7 + k) * Math.sin(t * 37.3 + 2 * k) * Math.sin(t * 13.1 + 3 * k);
/** a spike at time e (an action potential seen from outside: up, then a little down) */
const spike = (t: number, e: number) => {
  const d = (t - e) / 0.03;
  return d < 0 || d > 3 ? 0 : d < 1 ? d : d < 2 ? 1 - 1.6 * (d - 1) : -0.6 + 0.6 * (d - 2);
};
const SENSORY_SPIKES: number[] = (() => {
  const out: number[] = [];
  for (let e = T0 + 0.9; e < T1; e += 1.7) out.push(e);
  for (const r of RUNS) for (let k = 0; k < 7; k++) out.push(r.sIn + k * 0.13);
  return out;
})();
const HAM_SPIKES: number[] = (() => {
  const out: number[] = [];
  for (let e = 0; e < T1; e += HAM_EVERY) if (!hamQuietAt(e)) out.push(e + HAM_TRIP);
  return out;
})();
function value(row: (typeof ROWS)[number]["id"], t: number): number {
  if (row === "sensory") return SENSORY_SPIKES.reduce((v, e) => v + spike(t, e), 0) * 0.9;
  if (row === "quad") {
    const burst = RUNS.reduce((v, r) => Math.max(v, t >= r.mOut && t < r.mOut + 1.1 ? Math.sin((Math.PI * (t - r.mOut)) / 1.1) : 0), 0);
    return 0.06 * noise(t, 1) + burst * 0.95 * noise(t * 1.7, 4) * 1.6;
  }
  return 0.05 * noise(t, 7) + HAM_SPIKES.reduce((v, e) => v + spike(t, e), 0) * 0.5;
}
/** each row's points, once */
let traces: Record<string, [number, number][]> | null = null;
function allTraces() {
  if (traces) return traces;
  traces = {};
  for (const r of ROWS) {
    const pts: [number, number][] = [];
    for (let t = T0; t <= T1; t += DT) pts.push([xOf(t), Math.max(-1, Math.min(1, value(r.id, t)))]);
    traces[r.id] = pts;
  }
  return traces;
}

const snap = () => Math.round(clock.get().t * 10);

export function EmgPanel() {
  const lang = useLang();
  const t = useSyncExternalStore(clock.subscribe, snap, () => T1 * 10) / 10;
  const now = Math.min(T1, t);
  const n = Math.max(0, Math.floor((now - T0) / DT));
  const all = allTraces();
  const height = ROWS.length * ROW_H + 30;
  return (
    <div className="flex flex-col gap-1 px-3 pb-3" data-testid="bio-nerve-emg">
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={tx(EMG_TITLE, lang)}>
        {RUNS.filter((r) => r.strike <= now).map((r, i) => (
          <g key={i}>
            <line x1={xOf(r.strike)} x2={xOf(r.strike)} y1={12} y2={height - 16} stroke="#ffffff" strokeOpacity={0.22} strokeDasharray="2 3" />
            <path d={`M${xOf(r.strike) - 3.5} 3 L${xOf(r.strike) + 3.5} 3 L${xOf(r.strike)} 9 Z`} fill="#ffffff" fillOpacity={0.75} />
          </g>
        ))}
        {ROWS.map((r, i) => {
          const top = 14 + i * ROW_H;
          const y0 = top + 33;
          const pts = all[r.id].slice(0, n + 1);
          return (
            <g key={r.id}>
              <line x1={0} x2={W} y1={y0} y2={y0} stroke="#ffffff" strokeOpacity={0.08} />
              <text x={lang === "ar" ? W - 2 : 2} y={top + 10} fill={r.color} fontSize={9.5} fontWeight={600} direction={lang === "ar" ? "rtl" : "ltr"} textAnchor="start">
                {tx(r.name, lang)}
              </text>
              {pts.length > 1 && <polyline points={pts.map(([x, v]) => `${x.toFixed(1)},${(y0 - v * 17).toFixed(1)}`).join(" ")} fill="none" stroke={r.color} strokeWidth={1.1} strokeLinejoin="round" />}
            </g>
          );
        })}
        <line x1={xOf(now)} x2={xOf(now)} y1={12} y2={height - 16} stroke="#ffffff" strokeOpacity={0.5} />
        <text x={W - 2} y={height - 3} fill="#8e8e93" fontSize={9} textAnchor="end">
          {tx(H.time, lang)} →
        </text>
      </svg>
    </div>
  );
}

/** the table for an exam (blank: after the tap) */
export function emgOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-nerve-reflex",
    name: tx(EMG_TITLE, lang),
    cells: [[H.rec, H.before, H.after].map((h) => tx(h, lang)), ...ROWS.map((r, i) => [tx(r.name, lang), tx(BEFORE[i], lang), blank ? "" : tx(AFTER[i], lang)])],
  };
}
