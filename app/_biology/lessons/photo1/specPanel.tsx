"use client";
// Photosynthesis, lesson 1 — the spectrum bench's window. Absorption: what is in the cuvette (the solvent, the crude
// extract, or one pigment of the chromatogram), the wavelength read; Measure adds the absorbance there, Whole curve draws
// it all, both on the graph and the board of the optical bench. Engelmann: the light on the alga (the whole spectrum,
// white, red, green or blue); Light on plays the bacteria gathering again, Count keeps how many are in each band of
// colour. The table for an exam: each band's absorbance and bacteria (blank: the answers).

import { Play, ScanLine, Trash2, Hash, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { useView } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { CURVE_COLOR } from "./specBoard";
import { absorbance, countFor, L_MAX, L_MIN, type Light, LIGHTS, meanAbsorbance, type Pigment, PIGMENT_IDS, REGIONS, wavelengthHex } from "./spectra";
import { type Experiment, SPEC_BENCH, specStore, useSpec } from "./specState";
import { span } from "./timing";

type Lang = "en" | "fr" | "ar";
export const SPEC_TITLE: Tx = { en: "Spectrum bench", fr: "Banc des spectres", ar: "منصة الأطياف" };
const W = {
  exp: { en: "Experiment", fr: "Expérience", ar: "التجربة" },
  absorb: { en: "Absorption", fr: "Absorption", ar: "الامتصاص" },
  engelmann: { en: "Engelmann", fr: "Engelmann", ar: "إنجلمان" },
  cuvette: { en: "In the cuvette", fr: "Dans la cuve", ar: "في الحوض" },
  lambda: { en: "Wavelength", fr: "Longueur d'onde", ar: "طول الموجة" },
  measure: { en: "Measure", fr: "Mesurer", ar: "قياس" },
  scan: { en: "Whole curve", fr: "Courbe entière", ar: "المنحنى كاملاً" },
  light: { en: "Light", fr: "Lumière", ar: "الضوء" },
  on: { en: "Light on", fr: "Allumer", ar: "تشغيل الضوء" },
  count: { en: "Count", fr: "Compter", ar: "عدّ" },
  band: { en: "Band", fr: "Bande", ar: "المجال" },
  absorbance: { en: "Absorbance", fr: "Absorbance", ar: "الامتصاص" },
  bacteria: { en: "Bacteria", fr: "Bactéries", ar: "البكتيريا" },
  table: { en: "Absorption and Engelmann's bacteria", fr: "Absorption et bactéries d'Engelmann", ar: "الامتصاص وبكتيريا إنجلمان" },
} satisfies Record<string, Tx>;
export const PIGMENT_NAME: Record<Pigment, Tx> = {
  solvent: { en: "Solvent", fr: "Solvant", ar: "المذيب" },
  extract: { en: "Extract", fr: "Extrait", ar: "المستخلص" },
  chla: { en: "Chl a", fr: "Chl a", ar: "يخضور أ" },
  chlb: { en: "Chl b", fr: "Chl b", ar: "يخضور ب" },
  caro: { en: "Carotenoids", fr: "Caroténoïdes", ar: "الكاروتينات" },
};
export const LIGHT_NAME: Record<Light, Tx> = {
  spectrum: { en: "Spectrum", fr: "Spectre", ar: "طيف" },
  white: { en: "White", fr: "Blanche", ar: "أبيض" },
  red: { en: "Red", fr: "Rouge", ar: "أحمر" },
  green: { en: "Green", fr: "Verte", ar: "أخضر" },
  blue: { en: "Blue", fr: "Bleue", ar: "أزرق" },
};

function Seg<T extends string>({ value, options, onChange, testid }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; testid: string }) {
  return (
    <div className="flex rounded-full bg-(--b-field) p-0.5" role="radiogroup" data-testid={testid}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded-full px-1.5 py-0.5 text-[11.5px] font-semibold whitespace-nowrap ${value === o.v ? "bg-[#0a84ff] text-white" : "text-(--b-ink-2) hover:text-(--b-ink)"}`}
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
      <span className="w-[86px] shrink-0 text-(--b-ink-2)">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
function Btn({ onClick, children, primary, testid, disabled }: { onClick: () => void; children: React.ReactNode; primary?: boolean; testid: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testid}
      className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold disabled:opacity-50 ${primary ? "bg-[#0a84ff] text-white hover:bg-[#0077ed]" : "bg-(--b-field) hover:bg-(--b-field-hover)"}`}
    >
      {children}
    </button>
  );
}

const GW = 330;
const GH = 140;
const GL = 30;
const GR = GW - 8;
const GT = 10;
const GB = GH - 28;
const gx = (l: number) => GL + ((l - L_MIN) / (L_MAX - L_MIN)) * (GR - GL);
const gy = (a: number) => GB - a * (GB - GT) * 0.92;

/** the graph: absorbance against wavelength over the colours, the curves scanned, the points, the wavelength read;
 *  for Engelmann, the bacteria in each band over the extract's curve */
function Graph({ exp, lang }: { exp: Experiment; lang: Lang }) {
  const s = useSpec();
  const path = (p: Pigment) => {
    const pts: string[] = [];
    for (let l = L_MIN; l <= L_MAX; l += 3) pts.push(`${gx(l).toFixed(1)},${gy(absorbance(p, l)).toFixed(1)}`);
    return pts.join(" ");
  };
  const counts = countFor(s.light);
  const max = Math.max(...counts, 1);
  return (
    <svg viewBox={`0 0 ${GW} ${GH}`} className="w-full rounded-lg bg-[#0a101c]" role="img" aria-label={tx(exp === "absorb" ? W.absorb : W.engelmann, lang)} data-testid="bio-spec-graph">
      {Array.from({ length: 60 }, (_, i) => {
        const l = L_MIN + ((L_MAX - L_MIN) * i) / 60;
        return <rect key={i} x={gx(l)} y={GB + 3} width={(GR - GL) / 60 + 0.5} height={5} fill={wavelengthHex(l)} />;
      })}
      <line x1={GL} x2={GR} y1={GB} y2={GB} stroke="#ffffff" strokeOpacity={0.45} />
      <line x1={GL} x2={GL} y1={GT} y2={GB} stroke="#ffffff" strokeOpacity={0.45} />
      {[400, 500, 600, 700].map((l) => (
        <text key={l} x={gx(l)} y={GH - 6} fill="#8e8e93" fontSize={9} textAnchor="middle">
          {l}
        </text>
      ))}
      <text x={GR} y={GH - 16} fill="#8e8e93" fontSize={8.5} textAnchor="end">
        nm
      </text>
      {exp === "absorb" ? (
        <>
          {s.scans.map((p) => (
            <polyline key={p} points={path(p)} fill="none" stroke={CURVE_COLOR[p]} strokeWidth={2} />
          ))}
          <line x1={gx(s.lambda)} x2={gx(s.lambda)} y1={GT} y2={GB} stroke="#ffffff" strokeOpacity={0.6} strokeDasharray="3 3" />
          {s.measures.map((m) => (
            <circle key={m.id} cx={gx(m.lambda)} cy={gy(m.a)} r={3.4} fill={CURVE_COLOR[m.pigment]} stroke="#fff" strokeWidth={1} />
          ))}
        </>
      ) : (
        <>
          {REGIONS.map((r, i) => {
            const v = counts[i] / max;
            return <rect key={r.id} x={gx(r.from) + 2} y={gy(v)} width={gx(r.to) - gx(r.from) - 4} height={GB - gy(v)} fill={wavelengthHex((r.from + r.to) / 2)} fillOpacity={0.5} />;
          })}
          <polyline points={path("extract")} fill="none" stroke={CURVE_COLOR.extract} strokeWidth={1.6} strokeDasharray="4 3" />
        </>
      )}
    </svg>
  );
}

/** the experiment the lesson is showing at t (Engelmann from his step on) */
const lessonExp = (): Experiment => (clock.get().t >= span("engelmann").start ? "engelmann" : "absorb");

export function SpecPanel() {
  const lang = useLang();
  const s = useSpec();
  const onBench = useView((v) => v.bench === SPEC_BENCH);
  const shownExp = useSyncExternalStore(clock.subscribe, lessonExp, () => "absorb" as Experiment);
  // off the bench, the window follows what the lesson shows
  useEffect(() => {
    if (!onBench && specStore.get().exp !== shownExp) specStore.set({ exp: shownExp });
  }, [onBench, shownExp]);
  const a = absorbance(s.pigment, s.lambda);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-photo-spec">
      <Row label={tx(W.exp, lang)}>
        <Seg value={s.exp} onChange={(v) => specStore.choose({ exp: v })} options={(["absorb", "engelmann"] as Experiment[]).map((e) => ({ v: e, label: tx(W[e], lang) }))} testid="bio-spec-exp" />
      </Row>
      {s.exp === "absorb" ? (
        <>
          <Row label={tx(W.cuvette, lang)}>
            <Seg value={s.pigment} onChange={(v) => specStore.choose({ pigment: v })} options={PIGMENT_IDS.map((p) => ({ v: p, label: tx(PIGMENT_NAME[p], lang) }))} testid="bio-spec-pigment" />
          </Row>
          <Row label={tx(W.lambda, lang)}>
            <div className="flex items-center gap-2" dir="ltr">
              <input
                type="range"
                min={L_MIN}
                max={L_MAX}
                step={5}
                value={s.lambda}
                onChange={(e) => specStore.choose({ lambda: Number(e.target.value) })}
                className="min-w-0 flex-1 accent-[#0a84ff]"
                data-testid="bio-spec-lambda"
              />
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: wavelengthHex(s.lambda) }} />
              <span className="w-[86px] text-end text-[12px] font-semibold tabular-nums">
                {s.lambda} nm · {a.toFixed(2)}
              </span>
            </div>
          </Row>
          <div className="flex gap-2">
            <Btn primary onClick={() => specStore.measure()} testid="bio-spec-measure">
              <Play size={13} strokeWidth={2.6} />
              {tx(W.measure, lang)}
            </Btn>
            <Btn onClick={() => specStore.scan()} testid="bio-spec-scan">
              <ScanLine size={13} strokeWidth={2.4} />
              {tx(W.scan, lang)}
            </Btn>
            <button
              type="button"
              aria-label="×"
              onClick={() => specStore.clearAbsorb()}
              disabled={!s.measures.length && !s.scans.length}
              className="grid h-8 w-8 place-items-center rounded-full bg-(--b-field) hover:bg-(--b-field-hover) disabled:opacity-50"
              data-testid="bio-spec-clear"
            >
              <Trash2 size={12} />
            </button>
          </div>
          <Graph exp="absorb" lang={lang} />
          {s.measures.length > 0 && (
            <table className="w-full border-collapse text-[11.5px]" dir={lang === "ar" ? "rtl" : "ltr"}>
              <thead>
                <tr className="text-(--b-soft)">
                  <th className="px-1 py-1 text-start font-semibold">№</th>
                  <th className="px-1 py-1 text-start font-semibold">{tx(W.cuvette, lang)}</th>
                  <th className="px-1 py-1 text-start font-semibold">λ (nm)</th>
                  <th className="px-1 py-1 text-start font-semibold">{tx(W.absorbance, lang)}</th>
                </tr>
              </thead>
              <tbody>
                {s.measures.map((m, n) => (
                  <tr key={m.id} className="border-t border-(--b-sep)">
                    <td className="px-1 py-1 tabular-nums">{n + 1}</td>
                    <td className="px-1 py-1">{tx(PIGMENT_NAME[m.pigment], lang)}</td>
                    <td className="px-1 py-1 tabular-nums">{m.lambda}</td>
                    <td className="px-1 py-1 tabular-nums">{m.a.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      ) : (
        <>
          <Row label={tx(W.light, lang)}>
            <Seg value={s.light} onChange={(v) => specStore.choose({ light: v })} options={LIGHTS.map((l) => ({ v: l, label: tx(LIGHT_NAME[l], lang) }))} testid="bio-spec-light" />
          </Row>
          <div className="flex gap-2">
            <Btn primary onClick={() => specStore.lightOn()} testid="bio-spec-on">
              <Sun size={13} strokeWidth={2.4} />
              {tx(W.on, lang)}
            </Btn>
            <Btn onClick={() => specStore.count()} testid="bio-spec-count">
              <Hash size={13} strokeWidth={2.4} />
              {tx(W.count, lang)}
            </Btn>
          </div>
          <Graph exp="engelmann" lang={lang} />
          {s.counts.length > 0 && (
            <table className="w-full border-collapse text-[11px]" dir={lang === "ar" ? "rtl" : "ltr"}>
              <thead>
                <tr className="text-(--b-soft)">
                  <th className="px-1 py-1 text-start font-semibold">{tx(W.light, lang)}</th>
                  {REGIONS.map((r) => (
                    <th key={r.id} className="px-0.5 py-1 text-center" title={tx(r.name, lang)}>
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: wavelengthHex((r.from + r.to) / 2) }} />
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {s.counts.map((c) => (
                  <tr key={c.id} className="border-t border-(--b-sep)">
                    <td className="px-1 py-1">{tx(LIGHT_NAME[c.light], lang)}</td>
                    {c.counts.map((n, i) => (
                      <td key={i} className="px-0.5 py-1 text-center tabular-nums">
                        {n}
                      </td>
                    ))}
                    <td className="w-6 text-end">
                      <button type="button" aria-label="×" onClick={() => specStore.removeCount(c.id)} className="grid h-5 w-5 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)">
                        <Trash2 size={11} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}

/** the table for an exam: each band of colour, the extract's mean absorbance there and Engelmann's bacteria counted
 *  under the spectrum (the student's own count if kept; blank: the answers) */
export function specOut(lang: Lang, blank: boolean) {
  const kept = specStore.get().counts.filter((c) => c.light === "spectrum");
  const counts = kept.length ? kept[kept.length - 1].counts : countFor("spectrum");
  return {
    id: "bio-photo-spec",
    name: tx(W.table, lang),
    cells: [
      [tx(W.band, lang), "λ (nm)", tx(W.absorbance, lang), tx(W.bacteria, lang)],
      ...REGIONS.map((r, i) => [tx(r.name, lang), `${r.from}–${r.to}`, blank ? "" : meanAbsorbance("extract", r.from, r.to).toFixed(2), blank ? "" : String(counts[i])]),
    ],
  };
}
