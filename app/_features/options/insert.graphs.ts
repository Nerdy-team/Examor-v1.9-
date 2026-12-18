import type { Option } from "@/app/_features/core/types";
import { toolInsertGraph } from "@/app/_features/tools/tool-insert-graph";

export const insertGraphsOption: Option = {
  id: "option.insert.graphs",
  order: 30,
  label: (t) => t("Graphs"),
  // (no Diagram here: it only opened the Library, which has its own place in the rail)
  // (Chart Studio is in the Lab only)
  features: [toolInsertGraph],
};
