import type { Option } from "@/app/_features/core/types";
import { toolInsertEquation } from "@/app/_features/tools/tool-insert-equation";
import { toolInsertTable } from "@/app/_features/tools/tool-insert-table";
import { toolInsertTextbox } from "@/app/_features/tools/tool-insert-textbox";
import { toolTableStudio } from "@/app/_features/tools/tool-table-studio";
import { toolDrawTable } from "@/app/_features/tools/tool-draw-table";

export const insertContentOption: Option = {
  id: "option.insert.content",
  order: 20,
  label: (t) => t("Content"),
  // (one "Table"; its other kinds, Free table and Table Studio, fold under it)
  features: [toolInsertTextbox, toolInsertEquation, { ...toolInsertTable, subTools: [toolDrawTable, toolTableStudio] }],
};
