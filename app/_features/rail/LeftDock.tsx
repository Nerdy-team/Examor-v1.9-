"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useState } from "react";
import { ShapeGallery } from "@/app/_components/shapes/ShapeGallery";
import { SlotTarget } from "@/app/_components/slots";
import FeatureRenderer, { resolveLabel } from "@/app/_features/core/FeatureRenderer";
import GroupRenderer from "@/app/_features/core/GroupRenderer";
import type { Ctx, Feature, Option } from "@/app/_features/core/types";
import { subjectsGroup } from "@/app/_features/groups/group-subjects";
import FindReplaceInspector from "@/app/_features/inspectors/home/FindReplaceInspector";
import { libraryPanel } from "@/app/_features/panels/library-panel";
import { sheetSettingsPanel } from "@/app/_features/panels/sheet-settings";
import { stickersPanel } from "@/app/_features/panels/stickers";
import DockRow from "./DockRow";
import { shownRail, type RailItem } from "./items";

// A feature whose English or translated name, or one of its search tags, holds the search text.
function matches(feature: Feature, ctx: Ctx, q: string) {
  const english = typeof feature.label === "string" ? feature.label : "";
  return [english, resolveLabel(feature.label, ctx.t), ...(feature.tags ?? [])].some((s) => s.toLowerCase().includes(q));
}

// The left panel: the title of the rail item chosen, the search of this panel (it only looks through this panel), then its content.
// Remade for each rail item, so its search starts empty.
export default function LeftDock({ ctx }: { ctx: Ctx }) {
  const item = shownRail(ctx);
  return <Dock key={item.id} ctx={ctx} item={item} />;
}

function Dock({ ctx, item }: { ctx: Ctx; item: RailItem }) {
  const { t } = ctx;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const title = t(item.label);

  return (
    <div role="region" aria-label={title} data-dock={item.id} className="flex min-h-0 flex-1 flex-col">
      {item.view === "correction" ? (
        // (the correction sheet: its stickers, then its settings; nothing to search)
        <div data-dock-correction="" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3.5 pt-3.5 pb-3">
          {/* (no "Answer key" title: the tab on its left says it) */}
          <div className="rounded-[6px] bg-surface">
            <FeatureRenderer feature={stickersPanel} ctx={ctx} />
          </div>
          <div className="overflow-hidden rounded-[6px] border border-line bg-surface">
            <FeatureRenderer feature={sheetSettingsPanel} ctx={ctx} />
          </div>
        </div>
      ) : item.view === "find" ? (
        // (its own title, find and replace boxes: no search of the panel above it)
        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pt-3.5 pb-3">
          <FindReplaceInspector ctx={ctx} />
        </div>
      ) : (
      <>
      <div className="flex shrink-0 flex-col gap-2.5 px-3.5 pt-3.5 pb-2">
        <h2 className="px-0.5 text-[15px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>
        {item.view !== "library" && (
          <label className="flex h-8 items-center gap-2 rounded-[9px] bg-track px-2.5 text-muted focus-within:ring-2 focus-within:ring-accent">
            <Search size={14} strokeWidth={2} aria-hidden className="shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              placeholder={t("Search")}
              aria-label={t("Search in {panel}", { panel: title })}
              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label={t("Clear")} className="grid size-4 place-items-center rounded-full text-muted hover:text-ink">
                <X size={12} strokeWidth={2} />
              </button>
            )}
          </label>
        )}
      </div>

      {item.view === "library" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <FeatureRenderer feature={libraryPanel} ctx={ctx} />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {item.top === "pages" && !q && (
            <section aria-label={t("Pages")} className="flex flex-col gap-2 px-1.5 pt-1 pb-3">
              <h3 className="text-xs font-semibold text-muted">{t("Pages")}</h3>
              <SlotTarget name="pages" />
            </section>
          )}
          {item.top === "subject" && !q && (
            <div className="px-1.5 pt-1 pb-2 [&_button]:w-full">
              <GroupRenderer group={{ ...subjectsGroup, className: "flex w-full rounded-[9px] bg-surface text-[13px] ring-1 ring-line" }} ctx={ctx} />
            </div>
          )}
          {item.view === "shapes" ? (
            <div className="px-1.5 pt-1">
              <ShapeGallery query={query} current={ctx.shell.canvasTool === "shape" ? ctx.shell.shapeToDraw : null} onPick={ctx.shell.drawShape} />
            </div>
          ) : (
            <Rows ctx={ctx} options={item.options?.(ctx) ?? []} q={q} />
          )}
        </div>
      )}
      </>
      )}
    </div>
  );
}

function Rows({ ctx, options, q }: { ctx: Ctx; options: Option[]; q: string }) {
  const { t } = ctx;
  const shown = options
    .map((o) => {
      const sorted = [...o.features].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      // (a search also finds the kinds folded under a row, each as a row of its own)
      const pool = q ? sorted.flatMap((f) => [f, ...(f.subTools ?? [])]) : sorted;
      return { o, features: pool.filter((f) => (q ? (f.kind === "tool" || f.target === "inspector" ? matches(f, ctx, q) : false) : true)) };
    })
    .filter((x) => x.features.length);
  if (q && !shown.length) return <p className="px-2 py-2 text-xs text-faint">{t("Nothing matches “{q}”.", { q })}</p>;
  return (
    <div className="flex flex-col gap-2">
      {shown.map(({ o, features }) => {
        const label = o.label ? resolveLabel(o.label, t) : null;
        return (
          <section key={o.id} aria-label={label ?? undefined} className="flex flex-col gap-0.5">
            {label && <h3 className="px-2 pt-1.5 pb-0.5 text-xs font-semibold text-muted">{label}</h3>}
            {features.map((f) => (q || !f.subTools?.length ? <DockRow key={f.id} feature={f} ctx={ctx} /> : <FoldRow key={f.id} feature={f} ctx={ctx} />))}
          </section>
        );
      })}
    </div>
  );
}

// A tool with other kinds folded under it (Table → Free table, Table Studio): its row, an arrow beside it, and its kinds sliding
// open under it when the arrow is pressed.
function FoldRow({ feature, ctx }: { feature: Feature; ctx: Ctx }) {
  const { t } = ctx;
  const [open, setOpen] = useState(false);
  const label = resolveLabel(feature.label, t);
  return (
    <div>
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <DockRow feature={feature} ctx={ctx} />
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          aria-label={open ? t("Hide the other kinds of {label}", { label }) : t("Show the other kinds of {label}", { label })}
          title={open ? t("Hide the other kinds of {label}", { label }) : t("Show the other kinds of {label}", { label })}
          className="grid size-9 shrink-0 place-items-center rounded-[9px] text-muted transition-colors outline-none hover:bg-hover hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ChevronDown size={16} strokeWidth={2} aria-hidden className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {/* (grid rows 0fr → 1fr: the kinds slide open at their own height) */}
      <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="flex flex-col gap-0.5 overflow-hidden ps-5" inert={!open}>
          {feature.subTools!.map((f) => (
            <DockRow key={f.id} feature={f} ctx={ctx} />
          ))}
        </div>
      </div>
    </div>
  );
}
