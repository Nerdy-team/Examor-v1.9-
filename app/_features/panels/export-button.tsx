import { Printer } from "lucide-react";
import type { Feature } from "@/app/_features/core/types";

// Export always goes through the print preview.
export const exportButtonPanel: Feature = {
  id: "panel.export",
  kind: "panel",
  label: "Export & Print",
  hotkey: "Ctrl+P",
  render: ({ ctx }) => (
    <button
      disabled={ctx.shell.busy}
      onClick={ctx.shell.showPreview}
      title={`${ctx.t("Print preview & export…")} (Ctrl+P)`}
      className="ui-icon flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-accent px-3 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgb(0_0_0/0.14)] transition outline-none hover:brightness-110 active:scale-95 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 disabled:opacity-60"
    >
      <Printer size={15} strokeWidth={2} aria-hidden /> {ctx.shell.busy ? ctx.t("Exporting…") : ctx.t("Export & Print")}
    </button>
  ),
};
