"use client";

import { SlotPortal } from "@/app/_components/slots";
import Dropdown from "./Dropdown";
import SlideIndicator from "./SlideIndicator";
import FeatureRenderer, { resolveLabel } from "./FeatureRenderer";
import type { Ctx, Feature, Group } from "./types";

// Search filter (left toolbox): tools match on their English name or their translation.
function matches(feature: Feature, ctx: Ctx) {
  const q = ctx.shell.query.trim().toLowerCase();
  if (!q || feature.kind !== "tool") return true;
  const english = typeof feature.label === "string" ? feature.label : "";
  return english.toLowerCase().includes(q) || resolveLabel(feature.label, ctx.t).toLowerCase().includes(q);
}

// An ordered group of features. Hidden when its `when` is false or when a search leaves nothing. A group with a `slot` is drawn there.
export default function GroupRenderer({ group, ctx }: { group: Group; ctx: Ctx }) {
  if (group.when && !group.when(ctx)) return null;
  if (group.slot) {
    return (
      <SlotPortal name={group.slot}>
        <GroupRenderer group={{ ...group, slot: undefined }} ctx={ctx} />
      </SlotPortal>
    );
  }
  const features = group.features.filter((f) => matches(f, ctx)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (features.length === 0 && group.features.length > 0) return null;
  const label = group.label ? resolveLabel(group.label, ctx.t) : null;

  if (group.menu) {
    return (
      <Dropdown
        trigger={group.header?.(ctx) ?? label}
        alignEnd={group.menuAlignEnd}
        className={group.className}
        items={features.map((f) => ({
          label: resolveLabel(f.label, ctx.t),
          hint: f.hotkey,
          checked: f.checked?.(ctx),
          separator: f.separatorBefore,
          heading: f.heading ? ctx.t(f.heading) : undefined,
          submenu: f.submenu ? ctx.t(f.submenu) : undefined,
          switch: f.switch,
          onClick: () => void f.run?.(ctx),
        }))}
      />
    );
  }

  const list = (
    <div className={`${group.indicator ? "relative " : ""}${group.className ?? ""}`}>
      {group.indicator && <SlideIndicator variant={group.indicator} />}
      {features.map((f) => <FeatureRenderer key={f.id} feature={f} ctx={ctx} />)}
    </div>
  );
  if (!label) return list;
  return (
    <section aria-label={label} className="border-b border-line px-2 pt-2.5 pb-2">
      <h3 className="flex h-6 items-center px-1.5 text-xs font-semibold text-ink">{label}</h3>
      {list}
    </section>
  );
}
