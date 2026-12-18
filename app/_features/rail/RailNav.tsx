"use client";

import type { Ctx } from "@/app/_features/core/types";
import { railShown, shownRail } from "./items";

// The far-left rail: one button per item (its icon over its name). Pressing one opens its panel on the left; pressing the one open
// again closes the left panel.
export default function RailNav({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const leftOpen = !shell.hiddenBars.includes("bar.left-panel");
  const current = shownRail(ctx).id;
  return (
    <nav aria-label={t("Tools")} className="flex flex-col items-center gap-1.5">
      {railShown(ctx).map((item) => {
        const on = leftOpen && current === item.id;
        return (
          <button
            key={item.id}
            type="button"
            data-rail={item.id}
            aria-pressed={on}
            onClick={() => shell.setRail(item.id)}
            className={`flex w-[76px] flex-col items-center gap-1 rounded-[12px] px-1 pt-2 pb-1.5 text-[12px] leading-tight tracking-[-0.005em] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              on ? "bg-accent-soft font-medium text-accent-strong" : "text-muted hover:bg-hover hover:text-ink"
            }`}
          >
            <span aria-hidden className={on ? "text-accent" : ""}>
              {item.icon}
            </span>
            <span className="max-w-full text-center text-balance">{t(item.label)}</span>
          </button>
        );
      })}
    </nav>
  );
}
