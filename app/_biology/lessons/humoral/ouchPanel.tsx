"use client";
// The Ouchterlony bench's window: the serum for the centre well, the antigen of each of the six wells, run; reset to
// the lesson's plate. Under it, the plate shown read well by well (its arc, how it meets the next well's): a table that
// can go to an exam (blank: the arcs and relations left for the students).

import { Play, RotateCcw } from "lucide-react";
import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { useView } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { ANTIGEN_COLOR, ANTIGEN_NAME, ANTIGENS, type Antigen, type Plate, recognised, relation, RELATION_NAME, SERA, type Serum, SERUM_NAME } from "./ouch";
import { ouchStore, plateShown, useOuch } from "./ouchState";
import { plateAt } from "./timing";

type Lang = "en" | "fr" | "ar";
const W = {
  title: { en: "Ouchterlony plate", fr: "Boîte d'Ouchterlony", ar: "طبق أوشترلوني" },
  serum: { en: "Centre", fr: "Centre", ar: "المركز" },
  well: { en: "Well", fr: "Puits", ar: "الحفرة" },
  run: { en: "Run", fr: "Lancer", ar: "تشغيل" },
  reset: { en: "Lesson's plate", fr: "Boîte de la leçon", ar: "طبق الدرس" },
  antigen: { en: "Antigen", fr: "Antigène", ar: "مولد الضد" },
  arc: { en: "Arc", fr: "Arc", ar: "القوس" },
  next: { en: "With the next well", fr: "Avec le puits suivant", ar: "مع الحفرة الموالية" },
  yes: { en: "yes", fr: "oui", ar: "نعم" },
  no: { en: "no", fr: "non", ar: "لا" },
  results: { en: "Ouchterlony test: reading", fr: "Test d'Ouchterlony : lecture", ar: "اختبار أوشترلوني: القراءة" },
} satisfies Record<string, Tx>;
export const OUCH_TITLE = W.title;

const select = "w-full rounded-lg border border-(--b-sep) bg-(--b-field) px-1.5 py-1 text-[11.5px] text-(--b-ink)";

/** the plate read well by well: antigen, arc, relation with the next well */
function rows(p: Plate, lang: Lang, blank: boolean): string[][] {
  return p.wells.map((w, i) => {
    const arc = recognised(p.serum, w).length > 0;
    const rel = relation(p.serum, w, p.wells[(i + 1) % 6]).rel;
    return [String(i + 1), tx(ANTIGEN_NAME[w], lang), blank ? "" : tx(arc ? W.yes : W.no, lang), blank ? "" : rel ? tx(RELATION_NAME[rel], lang) : "—"];
  });
}

const readSnap = () => (plateAt(clock.get().t).read > 0.5 ? 1 : 0);

export function OuchPanel() {
  const lang = useLang();
  const { draft } = useOuch();
  const bench = useView((v) => v.bench);
  const read = useSyncExternalStore(clock.subscribe, readSnap, () => 0);
  void bench;
  const shown = plateShown();
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-ouch">
      <label className="flex items-center gap-2 text-[12px]">
        <span className="w-[52px] shrink-0 text-(--b-ink-2)" dir="auto">
          {tx(W.serum, lang)}
        </span>
        <select value={draft.serum} onChange={(e) => ouchStore.setSerum(e.target.value as Serum)} className={select} data-testid="bio-ouch-serum" dir="auto">
          {SERA.map((s) => (
            <option key={s} value={s}>
              {tx(SERUM_NAME[s], lang)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-1.5">
        {draft.wells.map((w, i) => (
          <label key={i} className="flex items-center gap-1.5 text-[11.5px]">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-semibold text-black" style={{ background: w === "empty" ? "#8e8e93" : ANTIGEN_COLOR[w] }}>
              {i + 1}
            </span>
            <select value={w} onChange={(e) => ouchStore.setWell(i, e.target.value as Antigen)} className={select} data-testid={`bio-ouch-well${i + 1}`} dir="auto">
              {ANTIGENS.map((a) => (
                <option key={a} value={a}>
                  {tx(ANTIGEN_NAME[a], lang)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => ouchStore.run()} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0a84ff] text-[13px] font-semibold text-white hover:bg-[#0077ed]" data-testid="bio-ouch-run">
          <Play size={13} strokeWidth={2.6} />
          {tx(W.run, lang)}
        </button>
        <button type="button" onClick={() => ouchStore.reset()} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-(--b-field) text-[12.5px] font-semibold hover:bg-(--b-field-hover)" data-testid="bio-ouch-reset">
          <RotateCcw size={12} strokeWidth={2.4} />
          {tx(W.reset, lang)}
        </button>
      </div>
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="text-(--b-soft)">
            {[W.well, W.antigen, W.arc, W.next].map((h, i) => (
              <th key={i} className="py-1 pe-1 text-start font-semibold" dir="auto">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows(shown, lang, !read).map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              {r.map((c, j) => (
                <td key={j} className="py-0.5 pe-1" dir="auto">
                  {c || "…"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the plate shown, read, as an exam table */
export function ouchOut(lang: Lang, blank: boolean) {
  const p = plateShown();
  return { id: "bio-humoral-ouch", name: `${tx(W.results, lang)} — ${tx(SERUM_NAME[p.serum], lang)}`, cells: [[W.well, W.antigen, W.arc, W.next].map((h) => tx(h, lang)), ...rows(p, lang, blank)] };
}
