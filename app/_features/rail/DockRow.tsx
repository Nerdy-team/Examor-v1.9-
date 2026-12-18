"use client";

import { CornerDownRight } from "lucide-react";
import FeatureRenderer, { resolveLabel } from "@/app/_features/core/FeatureRenderer";
import type { Ctx, Feature } from "@/app/_features/core/types";
import { goesInText } from "@/app/_lib/textSnippets";
import { DRAG_MIME } from "@/app/_lib/tools";
import { hasGallery, templatesForBlock } from "./galleries";
import { hasLookChoices } from "./lookTab";

// Tools that work as they always did on a click, with no Templates step: the Studios (they open their window), the drawing tools
// (Text box, Free table: the tool comes in hand), the picture from the computer and the diagrams (the Library), and the graph of
// a function (the Function Studio's block). What they put on the page is then selected, and Properties opens.
const GRAPH_TOOLS = ["tool.insert.graph", "tool.math.graph"];
export function worksDirectly(f: Feature) {
  if (f.checked || !f.dragPayload || GRAPH_TOOLS.includes(f.id)) return true;
  return !["block", "blocks", "asset"].includes(f.dragPayload.kind);
}

// The fields put straight on the page by a click (the question types and the separator): their default, selected and ready to type in,
// its settings in Properties; their templates wait in the Templates tab, to change it. Task title opens its designs first instead.
export const insertsDirectly = (f: Feature) => f.id.startsWith("tool.question.") || f.id === "tool.insert.divider";

// One feature of the left panel. A click:
//  · a question type or the separator (insertsDirectly): its default on the page, Properties open, its templates in the Templates tab;
//  · another tool that puts a block on the page (Task title): its models open in the Templates tab of the right panel;
//  · Page borders, Header and footer: their designs in the Templates tab; Page format, Margins: their settings in Properties;
//  · the rest (worksDirectly): runs it, as before.
// Tools can still be dragged onto the page (their default model). While a text box is being typed in, a question type goes inside
// it: the press keeps the box open (data-text-format, no default), so the model picked next lands at its cursor.
export default function DockRow({ feature, ctx }: { feature: Feature; ctx: Ctx }) {
  const inspector = feature.target === "inspector";
  if (!inspector && !feature.run) return <FeatureRenderer feature={feature} ctx={ctx} />;

  const { shell, t } = ctx;
  const label = resolveLabel(feature.label, t);
  const drag = inspector ? undefined : feature.dragPayload;
  const gallery = hasGallery(feature.id);
  const direct = !inspector && worksDirectly(feature);
  const rightOpen = !shell.hiddenBars.includes("bar.right-panel");
  const open = inspector
    ? rightOpen && (shell.rightTab === "templates" ? gallery && shell.templatesFor === feature.id : ctx.activeInspectorId === feature.id)
    : direct
      ? !!feature.checked?.(ctx)
      : shell.templatesFor === feature.id &&
        rightOpen &&
        // (a question type: also while one of its kind is selected, its settings in Properties)
        (shell.rightTab === "templates" || (insertsDirectly(feature) && templatesForBlock(ctx.doc.blocks.find((b) => b.id === ctx.selection)) === feature.id));
  const intoText = !!shell.textEditor && goesInText(drag);
  const intoTextTip = t("Adds it in the text box");

  const onClick = () => {
    if (inspector) return gallery ? shell.showTemplates(feature.id) : ctx.openInspector(feature.id);
    if (direct) return void feature.run?.(ctx);
    // (nothing to choose in Look, a lone "Default": straight on the page, as a question type)
    if (!insertsDirectly(feature) && !hasLookChoices(feature)) return void feature.run?.(ctx);
    shell.showTemplates(feature.id);
    // (then the block put on the page turns the panel to Properties)
    if (insertsDirectly(feature)) void feature.run?.(ctx);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      data-feature={feature.id}
      data-text-format={intoText ? "" : undefined}
      onMouseDown={(e) => {
        if (intoText) e.preventDefault();
      }}
      aria-pressed={open}
      draggable={!!drag}
      onDragStart={(e) => {
        if (!drag) return;
        e.dataTransfer.setData(DRAG_MIME, JSON.stringify(drag));
        e.dataTransfer.effectAllowed = "copy";
      }}
      title={intoText ? `${label} — ${intoTextTip}` : drag ? t("{label} — click or drag onto the page", { label }) : label}
      className={`group flex h-9 w-full items-center gap-2.5 rounded-[9px] px-2 text-start text-[13px] tracking-[-0.01em] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        open ? "bg-accent-soft font-medium text-accent-strong" : "text-ink hover:bg-hover"
      }`}
    >
      <span
        className={`grid size-6 shrink-0 place-items-center rounded-[7px] bg-surface text-accent ring-1 transition-colors [&_svg]:size-[15px] ${
          open ? "ring-accent/40" : "ring-line group-hover:ring-accent/30"
        }`}
      >
        {feature.icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {intoText && <CornerDownRight size={12} strokeWidth={2} aria-label={intoTextTip} className="shrink-0 text-accent" />}
      {/* (no keyboard shortcut letters here: the people this is made for click) */}
    </button>
  );
}
