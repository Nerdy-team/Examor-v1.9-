"use client";

import type { ReactNode } from "react";
import { resolveLabel } from "@/app/_features/core/FeatureRenderer";
import type { Ctx, Feature } from "@/app/_features/core/types";
import { goesInText } from "@/app/_lib/textSnippets";
import { DRAG_MIME, type ToolAction } from "@/app/_lib/tools";
import { galleryFor } from "./galleries";
import { findRailFeature } from "./items";
import { placeFromTemplates } from "./QuestionStyleTemplates";

// The Templates tab: the models of the feature chosen in the left panel. Page borders and Header and footer show their designs;
// a tool shows its templates, or one "Default" card (what it always put on the page) while it has none. Picking a card puts it on
// the page, selected, and the panel stays on Templates (Properties is the tab next to it); a card can also be dragged onto the page.
export default function TemplatesView({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const feature = findRailFeature(shell.templatesFor, ctx);
  if (!feature) return null;
  const gallery = galleryFor(feature.id);

  return (
    // (no heading with the feature's name: the teacher just picked it, the cards show what it is)
    <div data-templates={feature.id} aria-label={resolveLabel(feature.label, t)} className="flex flex-col gap-3 px-3.5 pt-2 pb-4">
      {gallery ? gallery(ctx, () => ctx.openInspector(feature.id)) : <Models ctx={ctx} feature={feature} />}
    </div>
  );
}

function Models({ ctx, feature }: { ctx: Ctx; feature: Feature }) {
  const { t } = ctx;
  const templates = feature.library?.templates ?? [];
  if (templates.length) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {templates.map((tpl) => {
          const item = tpl.item(ctx);
          const action: ToolAction = { kind: "block", ...item };
          return <Card key={tpl.id} ctx={ctx} label={resolveLabel(tpl.label, t)} icon={feature.icon} action={action} onPick={() => placeFromTemplates(ctx, action)} />;
        })}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      <Card ctx={ctx} label={t("Default")} icon={feature.icon} action={feature.dragPayload} onPick={() => placeFromTemplates(ctx, undefined, () => void feature.run?.(ctx))} />
    </div>
  );
}

// One model: a small sketch of what it puts on the page, its name under it.
function Card({ ctx, label, icon, action, onPick }: { ctx: Ctx; label: string; icon: ReactNode; action?: ToolAction; onPick: () => void }) {
  const intoText = !!ctx.shell.textEditor && goesInText(action);
  return (
    <button
      type="button"
      data-model={label}
      onClick={onPick}
      data-text-format={intoText ? "" : undefined}
      onMouseDown={(e) => {
        if (intoText) e.preventDefault();
      }}
      draggable={!!action}
      onDragStart={(e) => {
        if (!action) return;
        e.dataTransfer.setData(DRAG_MIME, JSON.stringify(action));
        e.dataTransfer.effectAllowed = "copy";
      }}
      title={action ? ctx.t("{label} — click or drag onto the page", { label }) : label}
      className="group flex min-w-0 flex-col gap-1.5 text-center outline-none"
    >
      <span className="flex aspect-[4/3] w-full flex-col gap-1.5 rounded-[12px] bg-surface p-2.5 ring-1 ring-line transition-[box-shadow,transform] duration-150 group-hover:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-focus-visible:shadow-[0_0_0_2px_var(--color-accent,#0071e3)] group-active:scale-[0.97]">
        <span className="flex items-center gap-1.5">
          <span className="grid size-5 shrink-0 place-items-center rounded-[6px] bg-accent-soft text-accent [&_svg]:size-3">{icon}</span>
          <span className="h-1.5 w-3/5 rounded-full bg-slate-300" />
        </span>
        <span className="h-1 w-full rounded-full bg-slate-200" />
        <span className="h-1 w-4/5 rounded-full bg-slate-200" />
        <span className="h-1 w-11/12 rounded-full bg-slate-200" />
      </span>
      <span className="truncate text-xs text-ink">{label}</span>
    </button>
  );
}
