"use client";
// Photosynthesis, lesson 2 — the Hill bench's window: Start runs the cell's 12 minutes again (dark, nothing added);
// while it runs, the light is switched on or off and Fe³⁺ or CO₂ added at the moment they are clicked; the O₂ curve
// is drawn as it goes. Keep puts the run's parts (each with its conditions and the O₂ given off) in the table, which
// goes to an exam (blank: the O₂ column).

import { Check, Droplet, Lightbulb, LightbulbOff, Play, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { useView } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { FILM_EVENTS, hillAt, type Segment, segments } from "./hill";
import { drawHill } from "./hillScene";
import { HILL_BENCH, hillStore, hillView, useHill } from "./hillState";

type Lang = "en" | "fr" | "ar";
export const HILL_TITLE: Tx = { en: "Hill bench", fr: "Banc de Hill", ar: "منصة هيل" };
const W = {
  start: { en: "Start", fr: "Démarrer", ar: "بدء" },
  on: { en: "Light on", fr: "Allumer", ar: "إضاءة" },
  off: { en: "Light off", fr: "Éteindre", ar: "إطفاء" },
  fe: { en: "Fe³⁺", fr: "Fe³⁺", ar: "⁦Fe³⁺⁩" },
  co2: { en: "CO₂", fr: "CO₂", ar: "⁦CO₂⁩" },
  keep: { en: "Keep", fr: "Garder", ar: "الاحتفاظ" },
  light: { en: "Light", fr: "Lumière", ar: "الضوء" },
  o2: { en: "O₂ given off (mg/L)", fr: "O₂ dégagé (mg/L)", ar: "⁦O₂⁩ المطروح (⁦mg/L⁩)" },
  yes: { en: "yes", fr: "oui", ar: "نعم" },
  no: { en: "no", fr: "non", ar: "لا" },
  table: { en: "Hill's experiment: O₂ given off", fr: "Expérience de Hill : O₂ dégagé", ar: "تجربة هيل: ⁦O₂⁩ المطروح" },
  minutes: { en: "min", fr: "min", ar: "د" },
} satisfies Record<string, Tx>;

const snap = () => Math.round(clock.get().t * 8);

function Curve() {
  const ref = useRef<HTMLCanvasElement>(null);
  const t = useSyncExternalStore(clock.subscribe, snap, () => 0) / 8;
  useHill();
  useView((v) => v.bench);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const v = hillView(t);
    drawHill(c.getContext("2d")!, c.width, c.height, v.events, v.min);
  });
  return <canvas ref={ref} width={660} height={380} className="w-full rounded-lg" data-testid="bio-hill-curve" />;
}

const yesNo = (b: boolean, lang: Lang) => tx(b ? W.yes : W.no, lang);
const rowCells = (r: Segment, lang: Lang, blank: boolean) => [`${r.from}–${r.to} ${tx(W.minutes, lang)}`, yesNo(r.light, lang), yesNo(r.fe, lang), yesNo(r.co2, lang), blank ? "" : r.dO2.toFixed(2)];
const head = (lang: Lang) => ["t", tx(W.light, lang), "Fe³⁺", "CO₂", tx(W.o2, lang)];

export function HillPanel() {
  const lang = useLang();
  const s = useHill();
  const onBench = useView((v) => v.bench === HILL_BENCH);
  const min = useSyncExternalStore(clock.subscribe, () => Math.round(hillView(clock.get().t).min * 10) / 10, () => 0);
  const now = hillAt(onBench ? s.events : FILM_EVENTS, min);
  const btn = "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold";
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-photo-hill">
      <div className="flex gap-2">
        <button type="button" onClick={() => hillStore.start()} className={`${btn} bg-[#0a84ff] text-white hover:bg-[#0077ed]`} data-testid="bio-hill-start">
          <Play size={13} strokeWidth={2.6} />
          {tx(W.start, lang)}
        </button>
        <button type="button" onClick={() => hillStore.act(now.light ? "dark" : "light")} className={`${btn} bg-(--b-field) hover:bg-(--b-field-hover)`} data-testid="bio-hill-light">
          {now.light ? <LightbulbOff size={13} strokeWidth={2.4} /> : <Lightbulb size={13} strokeWidth={2.4} />}
          {tx(now.light ? W.off : W.on, lang)}
        </button>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => hillStore.act("fe")} className={`${btn} bg-(--b-field) hover:bg-(--b-field-hover)`} data-testid="bio-hill-fe">
          <Plus size={13} strokeWidth={2.6} />
          <span dir="ltr">{tx(W.fe, lang)}</span>
        </button>
        <button type="button" onClick={() => hillStore.act("co2")} className={`${btn} bg-(--b-field) hover:bg-(--b-field-hover)`} data-testid="bio-hill-co2">
          <Droplet size={13} strokeWidth={2.4} />
          <span dir="ltr">{tx(W.co2, lang)}</span>
        </button>
        <button type="button" onClick={() => hillStore.keep()} disabled={!onBench || !s.events.length} className={`${btn} bg-(--b-field) hover:bg-(--b-field-hover) disabled:opacity-50`} data-testid="bio-hill-keep">
          <Check size={13} strokeWidth={2.6} />
          {tx(W.keep, lang)}
        </button>
      </div>
      <Curve />
      {s.kept.length > 0 && (
        <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
          <thead>
            <tr className="text-(--b-soft)">
              {head(lang).map((h) => (
                <th key={h} className="px-1 py-1 text-start font-semibold">
                  {h}
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {s.kept.map((r) => (
              <tr key={r.id} className="border-t border-(--b-sep)">
                {rowCells(r, lang, false).map((c, j) => (
                  <td key={j} className={`px-1 py-1 tabular-nums ${j === 4 && r.dO2 > 0 ? "font-semibold text-[#3ddc6e]" : ""}`}>
                    {c}
                  </td>
                ))}
                <td className="w-6 text-end">
                  <button type="button" aria-label="×" onClick={() => hillStore.remove(r.id)} className="grid h-5 w-5 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)">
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

/** the table for an exam: the parts kept, or the lesson's own run's parts if none (blank: the O₂ column) */
export function hillOut(lang: Lang, blank: boolean) {
  const kept = hillStore.get().kept;
  const rows = kept.length ? kept : segments(FILM_EVENTS);
  return { id: "bio-photo-hill", name: tx(W.table, lang), cells: [head(lang), ...rows.map((r) => rowCells(r, lang, blank))] };
}
