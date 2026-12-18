"use client";
// The stimulation bench's window: what is in the chamber (one fibre, a nerve, a receptor), the shock (intensity,
// length, one or two shocks and the gap between them) or the weight; Stimulate plays it on the bench, Keep adds it to the
// results. A small graph of the answers for what is in the chamber (the fibre's step: all or none; the nerve's curve:
// recruitment; the receptor's line: frequency), with the lesson's own points once played, and the results kept. The
// results can go to an exam (blank: the answers).

import { Check, Play, Trash2 } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { SCOPE_GREEN } from "./bench";
import { DURATIONS, frequency, nerveAnswer, NERVE_MAX_MV, type Prep, responseOf, type Shock, threshold, V_MAX, WEIGHTS } from "./stim";
import { useView } from "../../core/view";
import { BENCH, lessonRows, prepAt, type StimRow, stimStore, useStim } from "./stimState";

type Lang = "en" | "fr" | "ar";
export const STIM_TITLE: Tx = { en: "Stimulation bench", fr: "Banc de stimulation", ar: "منصة التنبيه" };
const W = {
  prep: { en: "In the chamber", fr: "Dans la cuve", ar: "في الحوض" },
  fibre: { en: "One fibre", fr: "Une fibre", ar: "ليف واحد" },
  nerve: { en: "Nerve", fr: "Nerf", ar: "عصب" },
  receptor: { en: "Receptor", fr: "Récepteur", ar: "مستقبل" },
  volts: { en: "Intensity", fr: "Intensité", ar: "الشدة" },
  dur: { en: "Length", fr: "Durée", ar: "المدة" },
  shocks: { en: "Shocks", fr: "Chocs", ar: "الصدمات" },
  gap: { en: "Gap", fr: "Intervalle", ar: "الفاصل" },
  weight: { en: "Stretch", fr: "Étirement", ar: "التمطيط" },
  go: { en: "Stimulate", fr: "Stimuler", ar: "تنبيه" },
  keep: { en: "Keep", fr: "Garder", ar: "الاحتفاظ" },
  answer: { en: "Answer", fr: "Réponse", ar: "الاستجابة" },
  settings: { en: "Stimulus", fr: "Stimulus", ar: "المنبه" },
  none: { en: "none", fr: "aucune", ar: "لا شيء" },
  ap: { en: "AP +30 mV", fr: "PA +30 mV", ar: "كمون عمل ‎+30 mV" },
  small: { en: "smaller AP", fr: "PA plus petit", ar: "كمون عمل أصغر" },
  second: { en: "2nd", fr: "2e", ar: "الثانية" },
  results: { en: "Stimulation results", fr: "Résultats des stimulations", ar: "نتائج التنبيهات" },
  lesson: { en: "lesson", fr: "leçon", ar: "الدرس" },
  threshold: { en: "threshold", fr: "seuil", ar: "العتبة" },
} satisfies Record<string, Tx>;

function Seg<T extends string | number>({ value, options, onChange, testid }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; testid: string }) {
  return (
    <div className="flex rounded-full bg-(--b-field) p-0.5" role="radiogroup" data-testid={testid}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${value === o.v ? "bg-[#0a84ff] text-white" : "text-(--b-ink-2) hover:text-(--b-ink)"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <span className="w-[78px] shrink-0 text-(--b-ink-2)">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
function Slider({ value, min, max, step, onChange, unit, testid }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; unit: string; testid: string }) {
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="min-w-0 flex-1 accent-[#0a84ff]" data-testid={testid} />
      <span className="w-[54px] text-end text-[12px] font-semibold tabular-nums">
        {value.toFixed(step < 1 ? 1 : 0)} {unit}
      </span>
    </div>
  );
}

/** a run's stimulus in a few words */
export function settingsOf(s: Shock): string {
  if (s.prep === "receptor") return `${s.weight} g`;
  const base = `${s.volts.toFixed(1)} V · ${s.dur} ms`;
  return s.prep === "fibre" && s.shocks === 2 ? `${base} · 2 × (${s.gap} ms)` : base;
}
/** a run's answer in words */
export function answerOf(s: Shock, lang: Lang): string {
  const r = responseOf(s);
  if (r.kind === "hz") return `${r.value} Hz`;
  if (r.kind === "mv") return `${r.value.toFixed(1)} mV`;
  const first = tx(r.kind === "ap" ? W.ap : W.none, lang);
  if (!r.second) return first;
  return `${first} · ${tx(W.second, lang)}: ${tx(r.second === "ap" ? W.ap : r.second === "small" ? W.small : W.none, lang)}`;
}
const prepName = (p: Prep, lang: Lang) => tx(W[p], lang);

/** the graph of the answers for one kind of preparation: the points of the runs, and the law behind them */
function Graph({ prep, rows, lang }: { prep: Prep; rows: StimRow[]; lang: Lang }) {
  const Wd = 330;
  const Ht = 120;
  const L = 34;
  const B = Ht - 20;
  const T = 10;
  const R = Wd - 10;
  const xMax = prep === "receptor" ? 40 : V_MAX;
  const yMax = prep === "receptor" ? 80 : prep === "nerve" ? NERVE_MAX_MV : 100;
  const xOf = (x: number) => L + (x / xMax) * (R - L);
  const yOf = (y: number) => B - (y / yMax) * (B - T);
  const yOfRow = (s: Shock) => (s.prep === "receptor" ? frequency(s.weight) : s.prep === "nerve" ? nerveAnswer(s).amp : responseOf(s).kind === "ap" ? 100 : 0);
  const pts = rows.filter((r) => r.prep === prep && (r.prep !== "fibre" || r.shocks === 1));
  const law: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const x = (xMax * i) / 120;
    const s: Shock = { prep, volts: x, dur: 1, shocks: 1, gap: 3, weight: x };
    law.push(`${xOf(x).toFixed(1)},${yOf(yOfRow(s)).toFixed(1)}`);
  }
  const yLabel = prep === "receptor" ? "Hz" : "mV";
  const xLabel = prep === "receptor" ? "g" : "V";
  return (
    <svg viewBox={`0 0 ${Wd} ${Ht}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={prepName(prep, lang)}>
      <line x1={L} x2={R} y1={B} y2={B} stroke={SCOPE_GREEN} strokeOpacity={0.4} />
      <line x1={L} x2={L} y1={T} y2={B} stroke={SCOPE_GREEN} strokeOpacity={0.4} />
      {pts.length > 1 && <polyline points={law.join(" ")} fill="none" stroke={SCOPE_GREEN} strokeOpacity={0.25} strokeDasharray="3 3" />}
      {prep === "fibre" && (
        <>
          <line x1={xOf(threshold(1))} x2={xOf(threshold(1))} y1={T} y2={B} stroke="#ffd60a" strokeOpacity={0.5} strokeDasharray="2 3" />
          <text x={xOf(threshold(1)) + 3} y={T + 8} fill="#ffd60a" fillOpacity={0.8} fontSize={8.5}>
            {tx(W.threshold, lang)}
          </text>
        </>
      )}
      {pts.map((r) => (
        <circle key={r.id} cx={xOf(prep === "receptor" ? r.weight : r.volts)} cy={yOf(yOfRow(r))} r={3.4} fill={r.lesson ? SCOPE_GREEN : "#64d2ff"} />
      ))}
      {(prep === "receptor" ? [0, 10, 20, 30, 40] : [0, 1, 2, 3, 4, 5, 6]).map((x) => (
        <text key={x} x={xOf(x)} y={B + 12} fill="#8e8e93" fontSize={9} textAnchor="middle">
          {x}
        </text>
      ))}
      <text x={R} y={Ht - 1} fill="#8e8e93" fontSize={9} textAnchor="end">
        {xLabel}
      </text>
      <text x={L + 5} y={T + 7} fill={SCOPE_GREEN} fillOpacity={0.7} fontSize={9}>
        {yLabel}
      </text>
      <text x={L - 4} y={yOf(yMax) + 3} fill={SCOPE_GREEN} fillOpacity={0.7} fontSize={8.5} textAnchor="end">
        {prep === "fibre" ? "100" : yMax}
      </text>
    </svg>
  );
}

const snap = () => Math.round(clock.get().t * 4);

export function StimPanel() {
  const lang = useLang();
  const { draft, runs, results } = useStim();
  const t = useSyncExternalStore(clock.subscribe, snap, () => Infinity) / 4;
  const onBench = useView((v) => v.bench === BENCH);
  // the lesson's points once it has played them (all of them on the bench, to compare)
  const lesson = lessonRows(onBench ? Infinity : t);
  const lessonPrep = Number.isFinite(t) ? prepAt(t) : null;
  // off the bench, the settings follow what the lesson has in the chamber
  useEffect(() => {
    if (!onBench && lessonPrep && lessonPrep !== stimStore.get().draft.prep) stimStore.setDraft({ prep: lessonPrep });
  }, [onBench, lessonPrep]);
  const shown = draft.prep;
  const last = runs[runs.length - 1];
  const kept = !!last && results.some((r) => r.id === last.id);
  const set = (p: Partial<Shock>) => stimStore.setDraft(p);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-nerve-stim">
      <Row label={tx(W.prep, lang)}>
        <Seg value={draft.prep} onChange={(v) => set({ prep: v })} options={(["fibre", "nerve", "receptor"] as Prep[]).map((p) => ({ v: p, label: prepName(p, lang) }))} testid="bio-stim-prep" />
      </Row>
      {draft.prep !== "receptor" ? (
        <>
          <Row label={tx(W.volts, lang)}>
            <Slider value={draft.volts} min={0} max={V_MAX} step={0.1} unit="V" onChange={(v) => set({ volts: v })} testid="bio-stim-volts" />
          </Row>
          <Row label={tx(W.dur, lang)}>
            <Seg value={draft.dur} onChange={(v) => set({ dur: v })} options={DURATIONS.map((d) => ({ v: d, label: `${d} ms` }))} testid="bio-stim-dur" />
          </Row>
          {draft.prep === "fibre" && (
            <Row label={tx(W.shocks, lang)}>
              <Seg value={draft.shocks} onChange={(v) => set({ shocks: v as 1 | 2 })} options={[1, 2].map((n) => ({ v: n, label: String(n) }))} testid="bio-stim-shocks" />
            </Row>
          )}
          {draft.prep === "fibre" && draft.shocks === 2 && (
            <Row label={tx(W.gap, lang)}>
              <Slider value={draft.gap} min={0.5} max={6} step={0.1} unit="ms" onChange={(v) => set({ gap: v })} testid="bio-stim-gap" />
            </Row>
          )}
        </>
      ) : (
        <Row label={tx(W.weight, lang)}>
          <Seg value={draft.weight} onChange={(v) => set({ weight: v })} options={WEIGHTS.map((w) => ({ v: w, label: `${w} g` }))} testid="bio-stim-weight" />
        </Row>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={() => stimStore.run()} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0a84ff] text-[13px] font-semibold text-white hover:bg-[#0077ed]" data-testid="bio-stim-go">
          <Play size={13} strokeWidth={2.6} />
          {tx(W.go, lang)}
        </button>
        <button
          type="button"
          disabled={!last || kept}
          onClick={() => stimStore.keep()}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-(--b-field) text-[12.5px] font-semibold hover:bg-(--b-field-hover) disabled:opacity-50"
          data-testid="bio-stim-keep"
        >
          {kept ? <Check size={13} strokeWidth={2.6} /> : null}
          {tx(W.keep, lang)}
        </button>
      </div>
      <Graph prep={shown} rows={[...lesson, ...results]} lang={lang} />
      {results.length > 0 && (
        <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
          <thead>
            <tr className="text-(--b-soft)">
              <th className="px-1 py-1 text-start font-semibold">№</th>
              <th className="px-1 py-1 text-start font-semibold">{tx(W.settings, lang)}</th>
              <th className="px-1 py-1 text-start font-semibold">{tx(W.answer, lang)}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {results.map((r, n) => (
              <tr key={r.id} className="border-t border-(--b-sep)">
                <td className="px-1 py-1 tabular-nums">{n + 1}</td>
                <td className="px-1 py-1">
                  <span className="text-(--b-soft)">{prepName(r.prep, lang)}</span>{" "}
                  <span dir="ltr" className="whitespace-nowrap">
                    {settingsOf(r)}
                  </span>
                </td>
                <td className="px-1 py-1" dir="auto">
                  {answerOf(r, lang)}
                </td>
                <td className="w-6 text-end">
                  <button type="button" aria-label="×" onClick={() => stimStore.remove(r.id)} className="grid h-5 w-5 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)">
                    <Trash2 size={11} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** the results for an exam: the kept runs, or the lesson's own if none was kept (blank: the answers) */
export function stimOut(lang: Lang, blank: boolean) {
  const kept = stimStore.get().results;
  const rows = kept.length ? kept : lessonRows(Infinity);
  return {
    id: "bio-nerve-stim",
    name: tx(W.results, lang),
    cells: [["№", tx(W.prep, lang), tx(W.settings, lang), tx(W.answer, lang)], ...rows.map((r, n) => [String(n + 1), prepName(r.prep, lang), settingsOf(r), blank ? "" : answerOf(r, lang)])],
  };
}
