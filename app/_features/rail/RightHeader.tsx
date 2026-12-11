"use client";

import { X } from "lucide-react";
import SlideIndicator from "@/app/_features/core/SlideIndicator";
import { TabButton, iconBtn } from "@/app/_features/core/ui";
import type { Ctx } from "@/app/_features/core/types";

// The top of the right panel: the Templates tab (only once a feature was chosen in the left panel), the Properties tab, and the
// button that closes the panel (as Ctrl+] does; choosing a feature or a block opens it again).
export default function RightHeader({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const templates = !!shell.templatesFor;
  return (
    <div className="flex shrink-0 items-center gap-1.5 px-2.5 pt-2.5 pb-1.5">
      <div className="relative flex h-7 min-w-0 flex-1 items-center rounded-[9px] bg-track p-0.5">
        <SlideIndicator variant="knob" />
        {templates && <TabButton text={t("Templates")} active={shell.rightTab === "templates"} onClick={() => shell.setRightTab("templates")} />}
        <TabButton text={t("Properties")} active={shell.rightTab === "properties" || !templates} onClick={() => shell.setRightTab("properties")} />
      </div>
      <button type="button" onClick={() => shell.toggleBar("bar.right-panel")} title={`${t("Close panel")} (Ctrl+])`} aria-label={t("Close panel")} className={iconBtn}>
        <X aria-hidden />
      </button>
    </div>
  );
}
