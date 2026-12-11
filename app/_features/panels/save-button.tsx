import { Download } from "lucide-react";
import type { Feature } from "@/app/_features/core/types";
import { iconBtn } from "@/app/_features/core/ui";

// The icon next to File: saves the exam, as File → Save and Ctrl+S do.
export const saveButtonPanel: Feature = {
  id: "panel.save-button",
  kind: "panel",
  label: "Save",
  hotkey: "Ctrl+S",
  render: ({ ctx }) => (
    <button type="button" onClick={ctx.shell.saveExam} title={`${ctx.t("Save")} (Ctrl+S)`} aria-label={ctx.t("Save")} className={iconBtn}>
      <Download aria-hidden />
    </button>
  ),
};
