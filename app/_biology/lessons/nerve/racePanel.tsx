"use client";
// The conduction speed at the side: the race's two fibres, each with its two recording electrodes 30 mm apart, the
// delay between them once the impulse has passed both, and the speed (distance ÷ delay); then a table of fibres
// (diameter, myelin, speed) — the thicker and the myelinated, the faster. The table can go to an exam (blank: the speeds).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { BARE_COLOR, NODE_COLOR } from "./race";
import { ARRIVE, raceMsAt, span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const RACE_TITLE: Tx = { en: "Conduction speed", fr: "Vitesse de conduction", ar: "سرعة الانتقال" };
const H = {
  fibre: { en: "Fibre", fr: "Fibre", ar: "الليف" },
  diameter: { en: "Diameter", fr: "Diamètre", ar: "القطر" },
  myelin: { en: "Myelin", fr: "Myéline", ar: "النخاعين" },
  speed: { en: "Speed", fr: "Vitesse", ar: "السرعة" },
  d: { en: "R1 → R2", fr: "R1 → R2", ar: "المسافة" },
} satisfies Record<string, Tx>;
const YES: Tx = { en: "yes", fr: "oui", ar: "نعم" };
const NO: Tx = { en: "no", fr: "non", ar: "لا" };
const LANES: { name: Tx; color: string; dt: string; v: string; key: "bare" | "myel" }[] = [
  { name: { en: "Bare fibre", fr: "Fibre amyélinisée", ar: "ليف عديم النخاعين" }, color: BARE_COLOR, dt: "30 ms", v: "1 m/s", key: "bare" },
  { name: { en: "Myelinated fibre", fr: "Fibre myélinisée", ar: "ليف نخاعيني" }, color: NODE_COLOR, dt: "0.3 ms", v: "100 m/s", key: "myel" },
];
/** classic values (human fibres and the squid's giant axon) */
export const FIBRES: { name: Tx; diameter: string; myelin: boolean; speed: string }[] = [
  { name: { en: "Thin bare fibre (pain, C)", fr: "Fibre amyélinisée fine (douleur, C)", ar: "ليف رفيع عديم النخاعين (الألم، C)" }, diameter: "0.5–1.5 µm", myelin: false, speed: "0.5–2 m/s" },
  { name: { en: "Squid giant axon", fr: "Axone géant de calmar", ar: "المحور العملاق للحبار" }, diameter: "500 µm", myelin: false, speed: "≈ 25 m/s" },
  { name: { en: "Thin myelinated fibre (Aδ)", fr: "Fibre myélinisée fine (Aδ)", ar: "ليف نخاعيني رفيع (Aδ)" }, diameter: "1–5 µm", myelin: true, speed: "5–30 m/s" },
  { name: { en: "Thick myelinated fibre (motor, Aα)", fr: "Fibre myélinisée épaisse (motrice, Aα)", ar: "ليف نخاعيني سميك (حركي، Aα)" }, diameter: "12–20 µm", myelin: true, speed: "70–120 m/s" },
];

const snap = () => Math.round(clock.get().t * 20);

export function RacePanel() {
  const lang = useLang();
  const t = useSyncExternalStore(clock.subscribe, snap, () => span("propagation").end * 20) / 20;
  const ms = raceMsAt(t);
  const done = { bare: t >= ARRIVE.bare[1], myel: t >= ARRIVE.myel[1] };
  const started = t >= span("race").start;
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-nerve-race">
      <table className="w-full border-collapse rounded-lg bg-[#0b0b10] text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            <th className="px-1.5 py-1 text-start font-semibold" />
            <th className="px-1.5 py-1 text-start font-semibold">{tx(H.d, lang)}</th>
            <th className="px-1.5 py-1 text-start font-semibold">t</th>
            <th className="px-1.5 py-1 text-start font-semibold">Δt</th>
            <th className="px-1.5 py-1 text-start font-semibold">v</th>
          </tr>
        </thead>
        <tbody>
          {LANES.map((l) => (
            <tr key={l.key} className="border-t border-(--b-sep)">
              <td className="px-1.5 py-1.5 font-semibold" style={{ color: l.color }}>
                {tx(l.name, lang)}
              </td>
              <td className="px-1.5 py-1.5 whitespace-nowrap" dir="ltr">
                30 mm
              </td>
              <td className="px-1.5 py-1.5 whitespace-nowrap tabular-nums" dir="ltr">
                {ms ? (l.key === "bare" ? `${ms.bare.toFixed(0)} ms` : `${ms.myel.toFixed(2)} ms`) : "—"}
              </td>
              <td className="px-1.5 py-1.5 font-semibold whitespace-nowrap" dir="ltr">
                {started && done[l.key] ? l.dt : "…"}
              </td>
              <td className="px-1.5 py-1.5 text-[13px] font-bold whitespace-nowrap" dir="ltr" style={{ color: l.color }}>
                {started && done[l.key] ? l.v : "…"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="w-full border-collapse text-[11px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.fibre, H.diameter, H.myelin, H.speed].map((h, i) => (
              <th key={i} className="px-1 py-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FIBRES.map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)">
              <td className="px-1 py-1 font-semibold" style={{ color: r.myelin ? NODE_COLOR : BARE_COLOR }}>
                {tx(r.name, lang)}
              </td>
              <td className="px-1 py-1 whitespace-nowrap" dir="ltr">
                {r.diameter}
              </td>
              <td className="px-1 py-1">{tx(r.myelin ? YES : NO, lang)}</td>
              <td className="px-1 py-1 whitespace-nowrap" dir="ltr">
                {r.speed}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the speeds) */
export function raceOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-nerve-race",
    name: tx(RACE_TITLE, lang),
    cells: [[H.fibre, H.diameter, H.myelin, H.speed].map((h) => tx(h, lang)), ...FIBRES.map((r) => [tx(r.name, lang), r.diameter, tx(r.myelin ? YES : NO, lang), blank ? "" : r.speed])],
  };
}
