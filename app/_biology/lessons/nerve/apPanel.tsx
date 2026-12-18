"use client";
// The action potential at the side: the curve drawn as the lesson goes (5 ms across, slowed right down in the membrane
// steps), its phases marked, and a table of the phases: the potential, the channels open, the ions moving (the row of
// the phase the lesson is in lit). The table can go to an exam (blank: the channels and the ions, for the students).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { SCOPE_GREEN } from "./bench";
import { GK_COLOR, GNA_COLOR } from "./membrane";
import { apMsAt, apMv, artefact, SHOCK_AT } from "./timing";

type Lang = "en" | "fr" | "ar";
export const AP_TITLE: Tx = { en: "Action potential", fr: "Potentiel d'action", ar: "كمون العمل" };
const H = {
  phase: { en: "Phase", fr: "Phase", ar: "المرحلة" },
  mv: { en: "Potential", fr: "Potentiel", ar: "الكمون" },
  ch: { en: "Channels open", fr: "Canaux ouverts", ar: "القنوات المفتوحة" },
  ions: { en: "Ions", fr: "Ions", ar: "الشوارد" },
  threshold: { en: "threshold", fr: "seuil", ar: "العتبة" },
} satisfies Record<string, Tx>;
interface Row {
  name: Tx;
  from: number;
  to: number;
  color: string;
  mv: string;
  ch: Tx;
  ions: Tx;
}
export const AP_ROWS: Row[] = [
  { name: { en: "Resting potential", fr: "Potentiel de repos", ar: "كمون الراحة" }, from: 0, to: 0.5, color: "#9fd8ff", mv: "−70 mV", ch: { en: "leak channels (mostly K⁺)", fr: "canaux de fuite (surtout K⁺)", ar: "قنوات التسرب (خاصة ⁦K⁺⁩)" }, ions: { en: "a little K⁺ out; the pump", fr: "un peu de K⁺ sort ; la pompe", ar: "يخرج قليل من ⁦K⁺⁩؛ المضخة" } },
  { name: { en: "Depolarisation", fr: "Dépolarisation", ar: "زوال الاستقطاب" }, from: 0.5, to: 1.0, color: GNA_COLOR, mv: "−70 → +30 mV", ch: { en: "voltage-gated Na⁺", fr: "Na⁺ voltage-dépendants", ar: "قنوات ⁦Na⁺⁩ المرتبطة بالفولطية" }, ions: { en: "Na⁺ rushes in", fr: "Na⁺ entre en masse", ar: "يدخل ⁦Na⁺⁩ بكثرة" } },
  { name: { en: "Repolarisation", fr: "Repolarisation", ar: "عودة الاستقطاب" }, from: 1.0, to: 1.9, color: GK_COLOR, mv: "+30 → −70 mV", ch: { en: "voltage-gated K⁺ (Na⁺ blocked)", fr: "K⁺ voltage-dépendants (Na⁺ bloqués)", ar: "قنوات ⁦K⁺⁩ المرتبطة بالفولطية (⁦Na⁺⁩ معطلة)" }, ions: { en: "K⁺ goes out", fr: "K⁺ sort", ar: "يخرج ⁦K⁺⁩" } },
  { name: { en: "Hyperpolarisation", fr: "Hyperpolarisation", ar: "فرط الاستقطاب" }, from: 1.9, to: 4.2, color: "#64d2ff", mv: "≈ −80 mV", ch: { en: "K⁺ still open, closing slowly", fr: "K⁺ encore ouverts, se fermant lentement", ar: "قنوات ⁦K⁺⁩ ما زالت مفتوحة وتنغلق ببطء" }, ions: { en: "a little more K⁺ out", fr: "encore un peu de K⁺ sort", ar: "يخرج قليل إضافي من ⁦K⁺⁩" } },
];

const W = 330;
const HT = 170;
const L = 34;
const TOP = 16;
const BOT = HT - 26;
const TOPV = 40;
const BOTV = -95;
const xOf = (ms: number) => L + (ms / 5) * (W - 8 - L);
const yOf = (mv: number) => TOP + ((TOPV - mv) / (TOPV - BOTV)) * (BOT - TOP);
const snap = () => Math.round(apMsAt(clock.get().t) * 100);
const after = () => (clock.get().t >= SHOCK_AT ? 1 : 0);

export function ApPanel() {
  const lang = useLang();
  const ms = useSyncExternalStore(clock.subscribe, snap, () => 440) / 100;
  const shocked = useSyncExternalStore(clock.subscribe, after, () => 1) === 1;
  const pts: string[] = [];
  for (let m = 0; m <= ms + 1e-6; m += 0.02) pts.push(`${xOf(m).toFixed(1)},${yOf(apMv(m) + artefact(m)).toFixed(1)}`);
  const v = Math.round(apMv(ms));
  const now = AP_ROWS.findIndex((r) => ms >= r.from && ms < r.to);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-nerve-ap">
      <svg viewBox={`0 0 ${W} ${HT}`} className="w-full rounded-lg bg-[#03110a]" role="img" aria-label={tx(AP_TITLE, lang)}>
        {AP_ROWS.slice(1).map((r, i) =>
          ms > r.from ? <rect key={i} x={xOf(r.from)} y={TOP} width={xOf(Math.min(ms, r.to)) - xOf(r.from)} height={BOT - TOP} fill={r.color} fillOpacity={0.09} /> : null,
        )}
        {[30, 0, -70].map((mv) => (
          <g key={mv}>
            <line x1={L} x2={W - 8} y1={yOf(mv)} y2={yOf(mv)} stroke={SCOPE_GREEN} strokeOpacity={mv === 0 ? 0.4 : 0.25} strokeDasharray={mv === 0 ? undefined : "4 4"} />
            <text x={L - 4} y={yOf(mv) + 3.5} fill={SCOPE_GREEN} fillOpacity={0.8} fontSize={10} textAnchor="end">
              {mv === 30 ? "+30" : mv === 0 ? "0" : "−70"}
            </text>
          </g>
        ))}
        <line x1={L} x2={W - 8} y1={yOf(-55)} y2={yOf(-55)} stroke="#ffd60a" strokeOpacity={0.45} strokeDasharray="2 3" />
        <text x={W - 10} y={yOf(-55) - 3} fill="#ffd60a" fillOpacity={0.75} fontSize={8.5} textAnchor="end">
          {tx(H.threshold, lang)}
        </text>
        {[0, 1, 2, 3, 4, 5].map((m) => (
          <text key={m} x={xOf(m)} y={BOT + 12} fill="#8e8e93" fontSize={9} textAnchor="middle">
            {m}
          </text>
        ))}
        <text x={W - 8} y={HT - 3} fill="#8e8e93" fontSize={9} textAnchor="end">
          ms
        </text>
        <text x={6} y={11} fill={SCOPE_GREEN} fillOpacity={0.7} fontSize={9}>
          mV
        </text>
        {shocked && pts.length > 1 && <polyline points={pts.join(" ")} fill="none" stroke={SCOPE_GREEN} strokeWidth={1.8} strokeLinejoin="round" />}
        {shocked && <circle cx={xOf(ms)} cy={yOf(apMv(ms) + artefact(ms))} r={2.6} fill="#c8ffd6" />}
        <text x={W - 8} y={12} fill={SCOPE_GREEN} fontSize={13} fontWeight={700} textAnchor="end">
          {v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`} mV
        </text>
      </svg>
      <table className="w-full border-collapse text-[11px]" dir={lang === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="text-(--b-soft)">
            {[H.phase, H.mv, H.ch, H.ions].map((h, i) => (
              <th key={i} className="py-1 px-1 text-start font-semibold">
                {tx(h, lang)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {AP_ROWS.map((r, i) => (
            <tr key={i} className="border-t border-(--b-sep)" style={{ background: shocked && i === now ? "rgba(255,255,255,0.07)" : undefined }}>
              <td className="py-1 px-1 font-semibold" style={{ color: r.color }}>
                {tx(r.name, lang)}
              </td>
              <td className="py-1 px-1 whitespace-nowrap" dir="ltr">
                {r.mv}
              </td>
              <td className="py-1 px-1">{tx(r.ch, lang)}</td>
              <td className="py-1 px-1">{tx(r.ions, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the table for an exam (blank: the channels and the ions) */
export function apOut(lang: Lang, blank: boolean) {
  return {
    id: "bio-nerve-ap",
    name: tx(AP_TITLE, lang),
    cells: [[H.phase, H.mv, H.ch, H.ions].map((h) => tx(h, lang)), ...AP_ROWS.map((r) => [tx(r.name, lang), r.mv, blank ? "" : tx(r.ch, lang), blank ? "" : tx(r.ions, lang)])],
  };
}
