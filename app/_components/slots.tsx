"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Named places of the screen that another part draws into, while the part that owns the content keeps its state and logic:
// the page thumbnails (owned by the Workspace) drawn in the Page panel on the left, the Exam | Correction switch (a feature)
// drawn next to the zoom under the page. A `SlotTarget` marks the place; a `SlotPortal` with the same name draws into it, and
// draws nothing while the place is not on screen.

const places = new Map<string, HTMLElement>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function SlotTarget({ name, className }: { name: string; className?: string }) {
  return (
    <div
      data-slot={name}
      className={className}
      ref={(el) => {
        if (el) places.set(name, el);
        else places.delete(name);
        changed();
      }}
    />
  );
}

export function SlotPortal({ name, children }: { name: string; children: ReactNode }) {
  const place = useSyncExternalStore(
    subscribe,
    () => places.get(name) ?? null,
    () => null,
  );
  return place ? createPortal(children, place) : null;
}
