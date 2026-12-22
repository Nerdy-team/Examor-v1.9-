"use client";
// The body's side window: the view (see-through, half open, one system alone), the organs to look at closely, the systems
// shown.

import type { ReactNode } from "react";
import type { Tx } from "../core/lesson";
import { tx, useLang } from "../i18n";
import { lookAt } from "../lessons/self/body";
import { type Organ, ORGANS } from "../lessons/self/timing";
import { body, type BodyView, type System, SYSTEM_NAMES, useBody, VIEW_NAMES } from "./state";

export const HUMAN_TITLE: Tx = { en: "The body", fr: "L'organisme", ar: "العضوية" };
/** asked for by the licence of the scans (CC BY 4.0); kept as written, in every language */
const CREDIT = "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International · lungs, tonsils: HuBMAP, CC BY 4.0 (adapted)";
const WHOLE: Tx = { en: "Whole body", fr: "Corps entier", ar: "الجسم كاملا" };
const ORGAN_NAMES: Record<Organ, Tx> = {
  bonemarrow: { en: "Bone marrow", fr: "Moelle osseuse", ar: "نقي العظام" },
  thymus: { en: "Thymus", fr: "Thymus", ar: "الغدة السعترية" },
  lymphnodes: { en: "Lymph nodes", fr: "Ganglions", ar: "العقد اللمفاوية" },
  spleen: { en: "Spleen", fr: "Rate", ar: "الطحال" },
  tonsils: { en: "Tonsils", fr: "Amygdales", ar: "اللوزتان" },
};

export function HumanPanel() {
  const lang = useLang();
  const { view: shown, focus, hidden } = useBody();
  const pick = (v: BodyView) => {
    if (focus) lookAt(null);
    body.set({ view: v, focus: null });
  };
  return (
    <div className="flex flex-col gap-2.5 px-3 pb-3 text-[13px]">
      <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label={tx(HUMAN_TITLE, lang)}>
        {(Object.keys(VIEW_NAMES) as BodyView[]).map((v) => (
          <Choice key={v} on={shown === v} onClick={() => pick(v)} testid={`bio-body-view-${v}`}>
            {tx(VIEW_NAMES[v], lang)}
          </Choice>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1 border-t border-(--b-sep) pt-2.5" role="radiogroup" aria-label={tx(SYSTEM_NAMES.lymph, lang)}>
        {[null, ...ORGANS].map((o) => (
          <Choice key={o ?? "whole"} on={shown === "glass" && focus === o} onClick={() => lookAt(o)} testid={`bio-body-organ-${o ?? "whole"}`}>
            {tx(o ? ORGAN_NAMES[o] : WHOLE, lang)}
          </Choice>
        ))}
      </div>
      <div className="flex flex-col divide-y divide-(--b-sep) overflow-hidden rounded-xl bg-(--b-group)">
        {(Object.keys(SYSTEM_NAMES) as System[]).map((s) => (
          <label key={s} className="flex cursor-pointer items-center justify-between gap-3 px-3 py-1.5 hover:bg-(--b-hover)">
            <span dir="auto">{tx(SYSTEM_NAMES[s], lang)}</span>
            <input
              type="checkbox"
              checked={!hidden.includes(s)}
              onChange={(e) => body.show(s, e.target.checked)}
              className="h-4 w-4 accent-(--b-accent)"
              data-testid={`bio-body-system-${s}`}
            />
          </label>
        ))}
      </div>
      <p className="text-[9.5px] leading-snug text-(--b-faint)" dir="ltr" data-testid="bio-body-credit">
        {CREDIT}
      </p>
    </div>
  );
}

function Choice({ on, onClick, testid, children }: { on: boolean; onClick: () => void; testid: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`h-7 truncate rounded-full px-2.5 text-[12.5px] font-medium transition-colors ${on ? "bg-(--b-accent) text-[#fff]" : "bg-(--b-field) text-(--b-ink-2) hover:bg-(--b-field-hover)"}`}
      dir="auto"
      data-testid={testid}
    >
      {children}
    </button>
  );
}
