"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import HeaderFooterInspector from "@/app/_features/inspectors/header-footer/HeaderFooterInspector";
import MarginsInspector from "@/app/_features/inspectors/margins/MarginsInspector";
import PageBorderInspector from "@/app/_features/inspectors/page-border/PageBorderInspector";
import PageFormatInspector from "@/app/_features/inspectors/page-format/PageFormatInspector";

type Part = "header" | "format" | "margins" | "border";

// Page → Page settings: the four page settings on one screen, each a section that opens under its name (one at a time, so the panel
// stays short). Each section is the settings it always had; Margins mounts only while open, so the margin guides show on the page
// only then (MarginsInspector turns them on and off).
export default function PageSettingsInspector({ ctx }: { ctx: Ctx }) {
  const { t } = ctx;
  const [open, setOpen] = useState<Part | null>("header");
  const parts: { id: Part; label: string; body: () => ReactNode }[] = [
    { id: "header", label: t("Header and footer"), body: () => <HeaderFooterInspector ctx={ctx} /> },
    { id: "format", label: t("Paper size"), body: () => <PageFormatInspector ctx={ctx} /> },
    { id: "margins", label: t("Margins"), body: () => <MarginsInspector ctx={ctx} /> },
    { id: "border", label: t("Page borders"), body: () => <PageBorderInspector ctx={ctx} /> },
  ];
  return (
    <div data-testid="page-settings" className="flex flex-col gap-2">
      {parts.map((p) => {
        const on = open === p.id;
        return (
          <section key={p.id} className="rounded-[12px] bg-subtle">
            <button
              type="button"
              aria-expanded={on}
              onClick={() => setOpen(on ? null : p.id)}
              className="flex h-11 w-full items-center justify-between gap-2 rounded-[12px] px-3.5 text-start text-sm font-semibold text-ink outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent"
            >
              {p.label}
              <ChevronDown size={16} strokeWidth={2} aria-hidden className={`text-muted transition-transform duration-200 motion-reduce:transition-none ${on ? "rotate-180" : ""}`} />
            </button>
            {on && <div className="px-2.5 pt-1 pb-3">{p.body()}</div>}
          </section>
        );
      })}
    </div>
  );
}
