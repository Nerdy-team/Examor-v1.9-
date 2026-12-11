import type { Feature } from "@/app/_features/core/types";
import { DeleteSheetButton } from "@/app/_features/rail/TopSettings";

// Top bar, left of Undo, on the correction sheet only: delete the sheet (asks first).
export const deleteSheetButtonPanel: Feature = {
  id: "panel.delete-sheet-button",
  kind: "panel",
  label: "Delete the correction sheet…",
  render: ({ ctx }) => <DeleteSheetButton ctx={ctx} />,
};
