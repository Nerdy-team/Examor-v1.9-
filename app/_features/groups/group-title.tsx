import type { Group } from "@/app/_features/core/types";
import { titleField } from "@/app/_features/fields/field-title";
import { statusIndicatorPanel } from "@/app/_features/panels/status-indicator";

// The exam name (click to rename) and the save status. Shrinks first when the window is narrow.
export const titleGroup: Group = {
  id: "group.title",
  order: 20,
  // (in the middle of the bar: the name over its save status)
  className: "pointer-events-none absolute inset-x-0 top-0 mx-auto flex h-full w-fit max-w-[40%] min-w-0 flex-col items-center justify-center [&>*]:pointer-events-auto [&_input]:h-5 [&_input]:text-center [&_input]:text-[13px] [&_button]:h-4 [&_button]:text-[11px]",
  features: [titleField, statusIndicatorPanel],
};
