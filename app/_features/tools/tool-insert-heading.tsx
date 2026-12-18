import { HeadingIcon } from "@/app/_components/icons";
import { toolFeature } from "@/app/_features/core/toolFeature";
import type { ToolAction } from "@/app/_lib/tools";

const action: ToolAction = { kind: "block", type: "text", preset: { style: "heading" } };

export const toolInsertHeading = toolFeature({
  id: "tool.insert.heading",
  action,
  label: "Exercise title",
  icon: <HeadingIcon />,
  tone: "amber",
});
