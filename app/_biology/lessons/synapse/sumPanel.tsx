"use client";
// The summation bench's window: the three fibres' time lines (E1, E2, I) where the shocks are placed (a click puts one,
// a click on one takes it away); Stimulate plays them on the bench, Keep adds the run to the results. The screen shows
// what the electrode in the cell body records — the postsynaptic potentials adding up, the threshold, the action
// potentials (their tops cut off: the screen is magnified) — with the runs before kept faint. Off the bench, the time
// lines and the screen follow the lesson's own run. The results can go to an exam (blank: the answers).

import { Check, Eraser, Play, Trash2 } from "lucide-react";
import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { useView } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { SOMA_COLOR } from "./motoneuron";
import { type Fibre, FIBRES, firesOf, LESSON_SUM, MS_PER_S, peakMv, somaMv, type SumShock, SUM_MS, sumStepAt, THRESH } from "./sum";
import { FIBRE } from "./sumScene";
import { LESSON_RUNS, runAt, SUM_BENCH, type SumRun, sumStore, useSum } from "./sumState";

type Lang = "en" | "fr" | "ar";
export const SUM_TITLE: Tx = { en: "Summation bench", fr: "Banc de sommation", ar: "منصة التجميع" };
const W = {
  go: { en: "Stimulate", fr: "Stimuler", ar: "تنبيه" },
  keep: { en: "Keep", fr: "Garder", ar: "الاحتفاظ" },
  clear: { en: "Clear", fr: "Effacer", ar: "مسح" },
  shocks: { en: "Shocks (ms)", fr: "Chocs (ms)", ar: "الصدمات (ms)" },
  answer: { en: "Motor neuron", fr: "Motoneurone", ar: "العصبون الحركي" },
  cell: { en: "Cell body", fr: "Corps cellulaire", ar: "الجسم الخلوي" },
  threshold: { en: "threshold", fr: "seuil", ar: "العتبة" },
  ap: { en: "action potential", fr: "potentiel d'action", ar: "كمون عمل" },
  aps: { en: "action potentials", fr: "potentiels d'action", ar: "كمونات عمل" },
  none: { en: "no action potential", fr: "pas de potentiel d'action", ar: "لا كمون عمل" },
  max: { en: "max", fr: "max", ar: "الأقصى" },
  results: { en: "Summation results", fr: "Résultats de la sommation", ar: "نتائج التجميع" },
} satisfies Record<string, Tx>;

const Wd = 330;
const L = 28;
const R = Wd - 8;
const xOf = (ms: number) => L + (ms / SUM_MS) * (R - L);
const ROW_Y: Record<Fibre, number> = { e1: 6, e2: 26, i: 46 };
const ROW_H = 16;
const ED_H = 78;
/** the screen: magnified (−82 … −40 mV), the action potentials' tops cut off */
const S = { top: 16, bot: 132, hi: -40, lo: -82 };
const HT = 160;
const yOf = (mv: number) => S.top + ((S.hi - mv) / (S.hi - S.lo)) * (S.bot - S.top);
const fmt = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
const snapT = () => Math.round(clock.get().t * 20);

/** a run's shocks, fibre by fibre */
export const shocksOf = (shocks: SumShock[], f: Fibre) =>
  shocks
    .filter((s) => s.fibre === f)
    .map((s) => s.ms)
    .join(", ");
/** a run's outcome in words */
export function outcomeOf(shocks: SumShock[], lang: Lang): string {
  const n = firesOf(shocks).length;
  if (n === 1) return tx(W.ap, lang);
  if (n > 1) return lang === "ar" ? `${tx(W.aps, lang)}: ⁦${n}⁩` : `${n} ${tx(W.aps, lang)}`;
  const m = Math.round(peakMv(shocks));
  return `${tx(W.none, lang)} (${tx(W.max, lang)} ${lang === "ar" ? `⁦${fmt(m)} mV⁩` : `${fmt(m)} mV`})`;
}

function trace(shocks: SumShock[], upTo: number): string {
  const pts: string[] = [];
  for (let m = 0; m <= upTo + 1e-6; m += 0.05) pts.push(`${xOf(m).toFixed(1)},${yOf(Math.min(S.hi + 6, somaMv(shocks, m))).toFixed(1)}`);
  return pts.join(" ");
}

export function SumPanel() {
  const lang = useLang();
  const { draft, runs, results } = useSum();
  const t = useSyncExternalStore(clock.subscribe, snapT, () => Infinity) / 20;
  const onBench = useView((v) => v.bench === SUM_BENCH);
  const r = Number.isFinite(t) ? runAt(t) : null;
  const ms = r ? Math.min(SUM_MS, (t - r.at) * MS_PER_S) : Number.isFinite(t) ? 0 : SUM_MS;
  const step = Number.isFinite(t) ? sumStepAt(t) : null;
  // off the bench, the time lines show the lesson's run
  useEffect(() => {
    if (!onBench && step) sumStore.setDraft(LESSON_SUM[step]);
  }, [onBench, step]);
  const shown = r?.shocks ?? draft;
  const last = runs[runs.length - 1];
  const kept = !!last && results.some((x) => x.id === last.id);
  const fires = ms >= 0 ? firesOf(shown).filter((f) => f <= ms) : [];
  const rtl = lang === "ar";
  const click = (f: Fibre) => (e: MouseEvent<SVGRectElement>) => {
    const box = (e.currentTarget.ownerSVGElement ?? e.currentTarget).getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * Wd;
    sumStore.toggle(f, ((x - L) / (R - L)) * SUM_MS);
  };
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-synapse-sum">
      {/* the time lines: where the shocks are placed */}
      <svg viewBox={`0 0 ${Wd} ${ED_H}`} className="w-full select-none" role="group" aria-label={tx(W.shocks, lang)} data-testid="bio-sum-editor">
        {FIBRES.map((f) => (
          <g key={f}>
            <text x={4} y={ROW_Y[f] + 12} fill={FIBRE[f].color} fontSize={11} fontWeight={700}>
              {FIBRE[f].name}
            </text>
            <rect x={L} y={ROW_Y[f]} width={R - L} height={ROW_H} rx={5} fill="#ffffff" fillOpacity={0.06} className="cursor-pointer" onClick={click(f)} data-testid={`bio-sum-row-${f}`} />
            <rect x={xOf(SUM_MS - 4)} y={ROW_Y[f]} width={R - xOf(SUM_MS - 4)} height={ROW_H} rx={5} fill="#000000" fillOpacity={0.35} pointerEvents="none" />
            {draft
              .filter((s) => s.fibre === f)
              .map((s, i) => (
                <path key={i} d={`M${xOf(s.ms) + 1.5},${ROW_Y[f] + 2} l-4,7 h3 l-2,6 l6,-8 h-3 l2,-5 z`} fill={FIBRE[f].color} pointerEvents="none" />
              ))}
          </g>
        ))}
        {[0, 5, 10, 15, 20, 25, 30].map((m) => (
          <text key={m} x={xOf(m)} y={ED_H - 2} fill="#8e8e93" fontSize={9} textAnchor="middle">
            {m}
          </text>
        ))}
      </svg>
      <div className="flex gap-2">
        <button type="button" onClick={() => sumStore.run()} disabled={!draft.length} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0a84ff] text-[13px] font-semibold text-white hover:bg-[#0077ed] disabled:opacity-50" data-testid="bio-sum-go">
          <Play size={13} strokeWidth={2.6} />
          {tx(W.go, lang)}
        </button>
        <button
          type="button"
          disabled={!last || kept}
          onClick={() => sumStore.keep()}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-(--b-field) text-[12.5px] font-semibold hover:bg-(--b-field-hover) disabled:opacity-50"
          data-testid="bio-sum-keep"
        >
          {kept ? <Check size={13} strokeWidth={2.6} /> : null}
          {tx(W.keep, lang)}
        </button>
        <button type="button" aria-label={tx(W.clear, lang)} title={tx(W.clear, lang)} onClick={() => sumStore.clear()} className="grid h-8 w-8 place-items-center rounded-full bg-(--b-field) hover:bg-(--b-field-hover)" data-testid="bio-sum-clear">
          <Eraser size={14} />
        </button>
      </div>
      {/* the screen */}
      <svg viewBox={`0 0 ${Wd} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(W.cell, lang)}>
        <defs>
          <clipPath id="sum-screen">
            <rect x={L} y={S.top - 6} width={R - L} height={S.bot - S.top + 12} />
          </clipPath>
        </defs>
        <text x={rtl ? R : L} y={10} fill={SOMA_COLOR} fontSize={9.5} fontWeight={700} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>
          {tx(W.cell, lang)}
        </text>
        {[-70, -55].map((mv) => (
          <g key={mv}>
            <line x1={L} x2={R} y1={yOf(mv)} y2={yOf(mv)} stroke={mv === THRESH ? "#ffd60a" : SOMA_COLOR} strokeOpacity={mv === THRESH ? 0.5 : 0.22} strokeDasharray={mv === THRESH ? "2 3" : "4 4"} />
            <text x={L - 3} y={yOf(mv) + 3.5} fill={mv === THRESH ? "#ffd60a" : SOMA_COLOR} fillOpacity={0.8} fontSize={9} textAnchor="end">
              {fmt(mv)}
            </text>
          </g>
        ))}
        <text x={rtl ? L + 2 : R - 2} y={yOf(THRESH) - 3} fill="#ffd60a" fillOpacity={0.8} fontSize={8.5} textAnchor="end" direction={rtl ? "rtl" : "ltr"}>
          {tx(W.threshold, lang)}
        </text>
        <g clipPath="url(#sum-screen)">
          {(r?.past ?? []).map((p, i) => (
            <polyline key={i} points={trace(p, SUM_MS)} fill="none" stroke={SOMA_COLOR} strokeOpacity={0.22} strokeWidth={1.3} strokeLinejoin="round" />
          ))}
          {ms > 0 && <polyline points={trace(shown, ms)} fill="none" stroke={SOMA_COLOR} strokeWidth={1.8} strokeLinejoin="round" />}
        </g>
        {ms > 0 && ms < SUM_MS && <circle cx={xOf(ms)} cy={yOf(Math.min(S.hi + 6, somaMv(shown, ms)))} r={2.4} fill="#c8ffd6" />}
        {fires.map((f) => (
          <text key={f} x={xOf(f + 0.4)} y={S.top - 3} fill="#c8ffd6" fontSize={8.5} fontWeight={700} textAnchor="middle">
            AP
          </text>
        ))}
        {/* the shocks under the trace */}
        {shown.map((s, i) => (
          <line key={i} x1={xOf(s.ms)} x2={xOf(s.ms)} y1={S.bot + 4} y2={S.bot + 11} stroke={FIBRE[s.fibre].color} strokeWidth={2} strokeOpacity={ms >= s.ms ? 1 : 0.35} />
        ))}
        {[0, 5, 10, 15, 20, 25, 30].map((m) => (
          <text key={m} x={xOf(m)} y={HT - 4} fill="#8e8e93" fontSize={9} textAnchor="middle">
            {m}
          </text>
        ))}
        <text x={R} y={HT - 14} fill="#8e8e93" fontSize={8.5} textAnchor="end">
          ms
        </text>
        <text x={3} y={S.top + 2} fill="#8e8e93" fontSize={8.5}>
          mV
        </text>
      </svg>
      {results.length > 0 && <Results rows={results} lang={lang} />}
    </div>
  );
}

function Results({ rows, lang }: { rows: SumRun[]; lang: Lang }) {
  return (
    <table className="w-full border-collapse text-[11px]" dir={lang === "ar" ? "rtl" : "ltr"}>
      <thead>
        <tr className="text-(--b-soft)">
          <th className="px-1 py-1 text-start font-semibold">№</th>
          {FIBRES.map((f) => (
            <th key={f} className="px-1 py-1 text-start font-semibold" style={{ color: FIBRE[f].color }}>
              {FIBRE[f].name}
            </th>
          ))}
          <th className="px-1 py-1 text-start font-semibold">{tx(W.answer, lang)}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {rows.map((r, n) => (
          <tr key={r.id} className="border-t border-(--b-sep) align-top">
            <td className="px-1 py-1 tabular-nums">{n + 1}</td>
            {FIBRES.map((f) => (
              <td key={f} className="px-1 py-1 tabular-nums" dir="ltr">
                {shocksOf(r.shocks, f)}
              </td>
            ))}
            <td className="px-1 py-1" dir="auto">
              {outcomeOf(r.shocks, lang)}
            </td>
            <td className="w-6 text-end">
              <button type="button" aria-label="×" onClick={() => sumStore.remove(r.id)} className="grid h-5 w-5 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)">
                <Trash2 size={11} />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** the results for an exam: the kept runs, or the lesson's own if none was kept (blank: the motor neuron's answer) */
export function sumOut(lang: Lang, blank: boolean) {
  const kept = sumStore.get().results;
  const rows = kept.length ? kept : LESSON_RUNS;
  return {
    id: "bio-synapse-sum",
    name: tx(W.results, lang),
    cells: [
      ["№", ...FIBRES.map((f) => `${FIBRE[f].name} (ms)`), tx(W.answer, lang)],
      ...rows.map((r, n) => [String(n + 1), ...FIBRES.map((f) => shocksOf(r.shocks, f)), blank ? "" : outcomeOf(r.shocks, lang)]),
    ],
  };
}
