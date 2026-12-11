import type { Bar } from "@/app/_features/core/types";
import { railGroup } from "@/app/_features/groups/group-rail";

// The far-left rail: always there, it chooses what the left panel shows.
export const railBar: Bar = {
  id: "bar.rail",
  position: "left",
  order: 5,
  className: "flex w-[76px] shrink-0 flex-col items-center border-e border-line bg-surface pt-3",
  groups: [railGroup],
};
