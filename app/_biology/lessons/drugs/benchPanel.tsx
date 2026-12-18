"use client";
// The dose bench's window: the doses of morphine and naloxone chosen, Run plays a pain impulse on the synapse with them,
// Keep adds the run to the results. Under the controls, what the run gives once the impulse has passed: the Ca²⁺
// channels open, the substance P released, the relay neuron's EPSP and its impulses for one second, the pain felt. Off the
// bench it shows the lesson's own runs. The results can go to an exam (blank: the answers).

import { Check, Play, Trash2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { useView } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { CA_COLOR, SP_COLOR } from "../synapse/synapseScene";
import { doseEffect, MAX_RATE, MORPH_MAX, NALOX_MAX } from "./dose";
import { DOSE_BENCH, type DoseRun, doseRunAt, doseStore, LESSON_DOSE_RUNS, subscribeRun, useDose } from "./doseState";
import { MORPHINE_COLOR, NALOXONE_COLOR } from "./enkScene";
import { RELAY_COLOR } from "./painScene";
import { RUN_RESULT } from "./timing";

type Lang = "en" | "fr" | "ar";
export const BENCH_TITLE: Tx = { en: "Dose bench", fr: "Banc des doses", ar: "منصة الجرعات" };
const W = {
  morphine: { en: "Morphine", fr: "Morphine", ar: "المورفين" },
  naloxone: { en: "Naloxone", fr: "Naloxone", ar: "النالوكسون" },
  go: { en: "Run a pain impulse", fr: "Lancer un influx de douleur", ar: "إطلاق سيالة ألم" },
  keep: { en: "Keep", fr: "Garder", ar: "الاحتفاظ" },
  ca: { en: "Ca²⁺ channels open", fr: "Canaux Ca²⁺ ouverts", ar: "قنوات ⁦Ca²⁺⁩ المفتوحة" },
  sp: { en: "Substance P released", fr: "Substance P libérée", ar: "المادة ⁦P⁩ المحررة" },
  epsp: { en: "EPSP of the relay neuron", fr: "PPSE du neurone relais", ar: "الكمون بعد المشبكي للعصبون الناقل" },
  rate: { en: "Impulses to the brain (1 s)", fr: "Influx vers le cerveau (1 s)", ar: "السيالات نحو الدماغ (⁦1 s⁩)" },
  pain: { en: "Pain felt", fr: "Douleur ressentie", ar: "الألم المحسوس" },
  wait: { en: "the impulse is on its way…", fr: "l'influx arrive…", ar: "السيالة في الطريق…" },
  results: { en: "Dose bench results", fr: "Résultats du banc des doses", ar: "نتائج منصة الجرعات" },
  ves: { en: "vesicles", fr: "vésicules", ar: "حويصلات" },
  perS: { en: "impulses/s", fr: "influx/s", ar: "سيالة/ثا" },
} satisfies Record<string, Tx>;

const snapLocal = () => {
  const t = clock.get().t;
  const r = doseRunAt(t);
  return r ? `${r.m}:${r.n}:${t - r.at >= RUN_RESULT ? 1 : 0}` : "";
};
/** a share in percent (isolated in Arabic, so the sign stays after the number) */
const pct = (v: number, lang: Lang) => (lang === "ar" ? `⁦${Math.round(v * 100)} %⁩` : `${Math.round(v * 100)} %`);
const iso = (s: string, lang: Lang) => (lang === "ar" ? `⁦${s}⁩` : s);

function Picker({ label, max, value, color, tag, onPick }: { label: string; max: number; value: number; color: string; tag: string; onPick: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-[12px] font-semibold" style={{ color }}>
        {label}
      </span>
      <div className="flex flex-1 gap-1" role="radiogroup" aria-label={label}>
        {Array.from({ length: max + 1 }, (_, v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onPick(v)}
            className={`h-7 flex-1 rounded-md text-[12px] font-semibold tabular-nums ${value === v ? "text-black" : "bg-(--b-field) hover:bg-(--b-field-hover)"}`}
            style={value === v ? { background: color } : undefined}
            data-testid={`bio-dose-${tag}-${v}`}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function Bar({ label, value, text, color }: { label: string; value: number; text: string; color: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-[42%] shrink-0 text-(--b-soft)">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} />
      </div>
      <span className="w-16 shrink-0 text-end tabular-nums" dir="auto">
        {text}
      </span>
    </div>
  );
}

export function BenchPanel() {
  const lang = useLang();
  const { m, n, runs, results } = useDose();
  const onBench = useView((v) => v.bench === DOSE_BENCH);
  const key = useSyncExternalStore(subscribeRun, snapLocal, () => "");
  const [rm, rn, done] = key ? key.split(":").map(Number) : [m, n, 0];
  const e = doseEffect(rm, rn);
  const last = runs[runs.length - 1];
  const kept = !!last && results.some((x) => x.id === last.id);
  const rtl = lang === "ar";
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-drugs-bench">
      <Picker label={tx(W.morphine, lang)} max={MORPH_MAX} value={m} color={MORPHINE_COLOR} tag="m" onPick={(v) => doseStore.set({ m: v })} />
      <Picker label={tx(W.naloxone, lang)} max={NALOX_MAX} value={n} color={NALOXONE_COLOR} tag="n" onPick={(v) => doseStore.set({ n: v })} />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => doseStore.run()}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0a84ff] text-[13px] font-semibold text-white hover:bg-[#0077ed]"
          data-testid="bio-dose-go"
        >
          <Play size={13} strokeWidth={2.6} />
          {tx(W.go, lang)}
        </button>
        <button
          type="button"
          disabled={!last || kept || !onBench}
          onClick={() => doseStore.keep()}
          className="flex h-8 items-center justify-center gap-1.5 rounded-full bg-(--b-field) px-4 text-[12.5px] font-semibold hover:bg-(--b-field-hover) disabled:opacity-50"
          data-testid="bio-dose-keep"
        >
          {kept ? <Check size={13} strokeWidth={2.6} /> : null}
          {tx(W.keep, lang)}
        </button>
      </div>
      {key && (
        <div className="flex flex-col gap-1.5 rounded-lg bg-[#0d0a02] p-2.5" dir={rtl ? "rtl" : "ltr"} data-testid="bio-dose-out">
          <div className="text-[11.5px] font-semibold" dir="auto">
            {tx(W.morphine, lang)} {rm} · {tx(W.naloxone, lang)} {rn}
          </div>
          {done ? (
            <>
              <Bar label={tx(W.ca, lang)} value={e.ca} text={pct(e.ca, lang)} color={CA_COLOR} />
              <Bar label={tx(W.sp, lang)} value={e.ves / 5} text={`${e.ves} / 5`} color={SP_COLOR} />
              <Bar label={tx(W.epsp, lang)} value={e.rec / 4} text={lang === "ar" ? `⁦${e.epsp} mV⁩` : `${e.epsp} mV`} color={RELAY_COLOR} />
              <svg viewBox="0 0 300 26" className="w-full" role="img" aria-label={tx(W.rate, lang)}>
                <line x1={0} x2={300} y1={22} y2={22} stroke={RELAY_COLOR} strokeOpacity={0.4} />
                {Array.from({ length: e.rate }, (_, i) => {
                  const x = 4 + ((i + 0.5) / MAX_RATE) * 292 + 2 * Math.sin(i * 2.3);
                  return <line key={i} x1={x} x2={x} y1={22} y2={3} stroke={RELAY_COLOR} strokeWidth={1.4} />;
                })}
              </svg>
              <Bar label={tx(W.rate, lang)} value={e.rate / MAX_RATE} text={`${e.rate}`} color={RELAY_COLOR} />
              <Bar label={tx(W.pain, lang)} value={e.pain} text={pct(e.pain, lang)} color="#ff453a" />
            </>
          ) : (
            <div className="py-3 text-center text-[11px] text-(--b-soft)">{tx(W.wait, lang)}</div>
          )}
        </div>
      )}
      {results.length > 0 && <Results rows={results} lang={lang} />}
    </div>
  );
}

const cellsOf = (r: DoseRun, lang: Lang) => {
  const e = doseEffect(r.m, r.n);
  return [`${iso(`${e.ves} / 5`, lang)} ${tx(W.ves, lang)}`, `${iso(String(e.rate), lang)} ${tx(W.perS, lang)}`, pct(e.pain, lang)];
};

function Results({ rows, lang }: { rows: DoseRun[]; lang: Lang }) {
  return (
    <table className="w-full border-collapse text-[11px]" dir={lang === "ar" ? "rtl" : "ltr"}>
      <thead>
        <tr className="text-(--b-soft)">
          <th className="px-1 py-1 text-start font-semibold">№</th>
          <th className="px-1 py-1 text-start font-semibold" style={{ color: MORPHINE_COLOR }}>
            {tx(W.morphine, lang)}
          </th>
          <th className="px-1 py-1 text-start font-semibold" style={{ color: NALOXONE_COLOR }}>
            {tx(W.naloxone, lang)}
          </th>
          <th className="px-1 py-1 text-start font-semibold">{tx(W.sp, lang)}</th>
          <th className="px-1 py-1 text-start font-semibold">{tx(W.pain, lang)}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const c = cellsOf(r, lang);
          return (
            <tr key={r.id} className="border-t border-(--b-sep)">
              <td className="px-1 py-1 tabular-nums">{i + 1}</td>
              <td className="px-1 py-1 tabular-nums">{r.m}</td>
              <td className="px-1 py-1 tabular-nums">{r.n}</td>
              <td className="px-1 py-1" dir="auto">
                {c[0]}
              </td>
              <td className="px-1 py-1 tabular-nums">{c[2]}</td>
              <td className="w-6 text-end">
                <button type="button" aria-label="×" onClick={() => doseStore.remove(r.id)} className="grid h-5 w-5 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)">
                  <Trash2 size={11} />
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** the results for an exam: the kept runs, or the lesson's own if none was kept (blank: what each run gives) */
export function benchOut(lang: Lang, blank: boolean) {
  const kept = doseStore.get().results;
  const rows = kept.length ? kept : LESSON_DOSE_RUNS;
  return {
    id: "bio-drugs-bench",
    name: tx(W.results, lang),
    cells: [
      ["№", tx(W.morphine, lang), tx(W.naloxone, lang), tx(W.sp, lang), tx(W.rate, lang), tx(W.pain, lang)],
      ...rows.map((r, i) => [String(i + 1), String(r.m), String(r.n), ...(blank ? ["", "", ""] : cellsOf(r, lang))]),
    ],
  };
}
