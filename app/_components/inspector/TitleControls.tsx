"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { DECOR_ACCENT, DEFAULT_ACCENT, twoDigits } from "@/app/_lib/headingDesigns";
import { TITLED_COLOR } from "@/app/_lib/titledBox";
import type { TextBlock } from "@/app/_lib/types";
import { useT } from "@/app/_lib/uiLang";
import { Group, Row, Toggle } from "./fields";
import RoundSwatches from "./RoundSwatches";

// Apple's system colours (the ones that print well), after the design's own colour.
const APPLE: { label: string; color: string }[] = [
  { label: "Red", color: "#ff3b30" },
  { label: "Orange", color: "#ff9500" },
  { label: "Yellow", color: "#ffcc00" },
  { label: "Green", color: "#34c759" },
  { label: "Blue", color: "#007aff" },
  { label: "Indigo", color: "#5856d6" },
  { label: "Pink", color: "#ff2d55" },
  { label: "Graphite", color: "#1d1d1f" },
];

// The accent colour of a title, as macOS shows its accent colours (RoundSwatches): the colour the design starts in, Apple's colours,
// then the rainbow well with the custom colour picker of Text style.
export function AccentSwatches({ b, value, onChange }: { b: TextBlock; value: string; onChange: (color: string) => void }) {
  const t = useT();
  const original = DECOR_ACCENT[b.decor ?? "plain"] ?? DEFAULT_ACCENT;
  const dots = [{ label: t("Original"), color: original }, ...APPLE.filter((c) => c.color.toLowerCase() !== original.toLowerCase()).map((c) => ({ label: t(c.label), color: c.color }))];
  return <RoundSwatches colors={dots} value={value} onChange={(color) => onChange(color ?? original)} label={t("Accent color")} testId="accent" />;
}

// The colour of a titled box (Free question → Templates, a question's Style): its line, and the light shade of its band. The same dots
// as a title's accent. `value` missing = the colour it starts in.
export function BoxColorSwatches({ value, onChange }: { value: string | undefined; onChange: (color: string) => void }) {
  const t = useT();
  const dots = [{ label: t("Original"), color: TITLED_COLOR }, ...APPLE.map((c) => ({ label: t(c.label), color: c.color }))];
  return (
    <Group title={t("Accent color")} label={t("Accent color")}>
      <RoundSwatches colors={dots} value={value ?? TITLED_COLOR} onChange={(color) => onChange(color ?? TITLED_COLOR)} label={t("Accent color")} testId="box-color" />
    </Group>
  );
}

// The points of an exercise, in steps of a half point; the number can also be typed (to an eighth: 0.125).
function PointsStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.max(0, Math.min(200, Math.round(v * 8) / 8)));
  const btn = "grid size-7 place-items-center rounded-[8px] text-muted outline-none transition hover:bg-hover hover:text-ink active:scale-90 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35 disabled:hover:bg-transparent";
  const commit = () => {
    if (draft === null) return;
    const v = Number(draft.replace(",", "."));
    if (Number.isFinite(v) && draft.trim()) set(v);
    setDraft(null);
  };
  return (
    <div className="flex shrink-0 items-center rounded-[8px] bg-surface ring-1 ring-line">
      <button type="button" className={btn} aria-label={t("Decrease")} disabled={value <= 0} onClick={() => set(value - 0.5)}>
        <Minus size={12} strokeWidth={2} aria-hidden />
      </button>
      <input
        data-testid="exercise-points"
        inputMode="decimal"
        aria-label={t("Points")}
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") setDraft(null);
        }}
        className="w-10 bg-transparent text-center text-xs tabular-nums text-ink outline-none"
      />
      <button type="button" className={btn} aria-label={t("Increase")} disabled={value >= 200} onClick={() => set(value + 0.5)}>
        <Plus size={12} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}

// The points of a Task title, a section of their own: shown on the paper or not, the total of its questions (Automatic) or a number
// typed by the teacher (only what the title shows: the questions keep their points), with a warning when the two differ.
export function TitlePoints({ b, total, lang, onChange }: { b: TextBlock; total: number; lang: "fr" | "ar"; onChange: (patch: Partial<TextBlock>, field: string) => void }) {
  const t = useT();
  const auto = b.points === undefined;
  const value = b.points ?? total;
  return (
    <Group title={t("Points")} label={t("Points")}>
      <Toggle checked={!!b.showPoints} onChange={(on) => onChange({ showPoints: on || undefined }, "showPoints")} label={t("Show on the paper")} />
      <Row label={t("Points")}>
        <PointsStepper value={value} onChange={(points) => onChange({ points }, "points")} />
      </Row>
      {!auto && value !== total && (
        <p data-testid="points-mismatch" className="rounded-[8px] bg-amber-50 px-2 py-1.5 text-[11px] leading-snug text-amber-800">
          {t("The questions under this title add up to {n}.", { n: twoDigits(total, lang) })}
        </p>
      )}
    </Group>
  );
}
