"use client";

import { X } from "lucide-react";
import SlideIndicator from "@/app/_features/core/SlideIndicator";
import { TabButton, iconBtn } from "@/app/_features/core/ui";
import type { Ctx } from "@/app/_features/core/types";
import { hasActiveInspector } from "@/app/_features/groups/group-active-inspector";
import { lookShown } from "./lookTab";

// The top of the right panel: the Templates tab (once a field was chosen in the left panel or a block with templates selected), the Properties tab, and the
// button that closes the panel (as Ctrl+] does; choosing a feature or a block opens it again).
export default function RightHeader({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const templates = lookShown(ctx);
  const typing = !!shell.textEditor; // (only then: a field of Properties being typed in still saves as it loses the focus)
  // One tab only (no Look): no tab bar. An open setting (Page settings…) has its own title and × under it; else just the ×.
  if (!templates) {
    if (hasActiveInspector(ctx)) return null;
    return (
      <div className="flex shrink-0 justify-end px-2.5 pt-2.5">
        <button type="button" onClick={() => shell.toggleBar("bar.right-panel")} title={`${t("Close panel")} (Ctrl+])`} aria-label={t("Close panel")} className={iconBtn}>
          <X aria-hidden />
        </button>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-1.5 px-2.5 pt-2.5 pb-1.5">
      {/* (switching tabs keeps the text being typed in open: a question type picked next in Templates still goes inside a text box) */}
      <div
        data-text-format={typing ? "" : undefined}
        onMouseDown={(e) => {
          if (typing) e.preventDefault();
        }}
        className="relative flex h-7 min-w-0 flex-1 items-center rounded-[9px] bg-track p-0.5"
      >
        <SlideIndicator variant="knob" />
        {/* (plain names: "Content" is what the block says and holds, "Look" how it is drawn; the tabs are Properties and Templates in the code) */}
        {templates && <TabButton text={t("Look")} active={shell.rightTab === "templates"} onClick={() => shell.setRightTab("templates")} />}
        <TabButton text={t("Content")} active={shell.rightTab === "properties" || !templates} onClick={() => shell.setRightTab("properties")} />
      </div>
      <button type="button" onClick={() => shell.toggleBar("bar.right-panel")} title={`${t("Close panel")} (Ctrl+])`} aria-label={t("Close panel")} className={iconBtn}>
        <X aria-hidden />
      </button>
    </div>
  );
}
