"use client";

import { useT } from "@/app/_lib/uiLang";
import ColorPopover from "./ColorPopover";

const same = (a: string | undefined, b: string | undefined) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
const ring = (color: string) => `0 0 0 1.5px var(--color-surface, #fff), 0 0 0 3px ${color}`;
const RAINBOW = "conic-gradient(#ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #5856d6, #af52de, #ff2d55, #ff3b30)";

export interface Swatch {
  color: string;
  label?: string; // its name (translated); missing = the colour's code
}

// Colours as macOS shows them: round dots, a ring round the chosen one. `auto` (its name) puts first a dot for "no colour of its own"
// (undefined); the last dot, a rainbow well, opens the custom colour picker (ColorPopover, the one of Text style) and shows the colour
// when it is none of the dots.
export default function RoundSwatches({ colors, value, onChange, auto, label, testId }: { colors: Swatch[]; value: string | undefined; onChange: (color: string | undefined) => void; auto?: string; label: string; testId?: string }) {
  const t = useT();
  const custom = !!value && !colors.some((c) => same(c.color, value));
  const dot = "size-[13px] shrink-0 rounded-full outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-accent";
  return (
    <div role="radiogroup" aria-label={label} data-testid={testId} className="flex flex-wrap items-center gap-[5px] px-1 py-1">
      {auto && (
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          aria-label={auto}
          title={auto}
          data-swatch="auto"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange(undefined)}
          className={`${dot} grid place-items-center bg-white text-[8px] font-semibold text-muted`}
          style={{ boxShadow: !value ? ring("var(--color-accent, #0071e3)") : "inset 0 0 0 1px rgb(0 0 0 / 0.18)" }}
        >
          A
        </button>
      )}
      {colors.map((c) => {
        const on = same(c.color, value);
        const name = c.label ?? c.color;
        return (
          <button
            key={c.color}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={name}
            title={name}
            data-swatch={c.color}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChange(c.color)}
            className={dot}
            style={{ background: c.color, boxShadow: on ? ring(c.color) : "inset 0 0 0 0.5px rgb(0 0 0 / 0.18)" }}
          />
        );
      })}
      <ColorPopover
        value={value ?? colors[0]?.color}
        onChange={onChange}
        label={t("Custom color")}
        testId={testId ? `${testId}-custom` : undefined}
        className={`${dot} relative grid cursor-pointer place-items-center`}
        style={{ background: RAINBOW, ...(custom && value ? { boxShadow: ring(value) } : {}) }}
      >
        {custom && <span className="size-[6px] rounded-full ring-1 ring-white" style={{ background: value }} />}
      </ColorPopover>
    </div>
  );
}
