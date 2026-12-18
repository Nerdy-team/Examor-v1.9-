"use client";

import { Check, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface MenuItem {
  label: string;
  hint?: string;
  checked?: boolean;
  separator?: boolean; // line above this item
  heading?: string; // small section title above this item
  // Items with the same `submenu` fold into one row with that name; a click on the row opens them under it (the row shows the
  // checked one's name, e.g. "Language · English").
  submenu?: string;
  switch?: boolean; // drawn as an on/off switch (from `checked`) instead of a check mark
  onClick: () => void;
}

type Row = { kind: "item"; item: MenuItem } | { kind: "fold"; name: string; items: MenuItem[] };

// Consecutive items that share a `submenu` become one fold.
function rowsOf(items: MenuItem[]): Row[] {
  const rows: Row[] = [];
  for (const it of items) {
    const last = rows[rows.length - 1];
    if (it.submenu && last?.kind === "fold" && last.name === it.submenu) last.items.push(it);
    else if (it.submenu) rows.push({ kind: "fold", name: it.submenu, items: [it] });
    else rows.push({ kind: "item", item: it });
  }
  return rows;
}

// A button that opens a small dropdown list. Used by menu groups.
export default function Dropdown({ trigger, items, alignEnd, className }: { trigger: ReactNode; items: MenuItem[]; alignEnd?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const [unfolded, setUnfolded] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // Close on a press anywhere else. `pointerdown`, because the desktop window's drag areas
  // swallow `mousedown`.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // Opened from the keyboard: focus the checked (or first) item.
  const focusItem = (pick: (rows: HTMLButtonElement[], i: number) => number) => {
    const rows = [...(menu.current?.querySelectorAll<HTMLButtonElement>("[role^=menuitem]") ?? [])];
    const i = rows.indexOf(document.activeElement as HTMLButtonElement);
    rows[(pick(rows, i) + rows.length) % rows.length]?.focus();
  };
  const onMenuKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") focusItem((_, i) => i + 1);
    else if (e.key === "ArrowUp") focusItem((rows, i) => (i < 0 ? rows.length - 1 : i - 1));
    else if (e.key === "Home") focusItem(() => 0);
    else if (e.key === "End") focusItem((rows) => rows.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      if (e.key === "Escape") button.current?.focus();
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={ref} className={`relative ${className ?? ""}`} onKeyDown={open ? onMenuKey : undefined}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setUnfolded(null);
        }}
        onKeyDown={(e) => {
          if (open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
          e.preventDefault();
          setOpen(true);
          requestAnimationFrame(() => focusItem((rows) => Math.max(0, rows.findIndex((r) => r.getAttribute("aria-checked") === "true"))));
        }}
        className={`flex h-7 items-center whitespace-nowrap rounded-[8px] px-2 text-xs font-medium text-ink transition outline-none hover:bg-hover active:scale-95 focus-visible:ring-2 focus-visible:ring-accent ${open ? "bg-hover" : ""}`}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menu}
          role="menu"
          className={`ui-menu absolute top-full z-50 mt-1.5 w-max min-w-52 max-w-72 rounded-[12px] p-1 text-ink ${alignEnd ? "end-0 origin-top-right" : "start-0 origin-top-left"}`}
        >
          {rowsOf(items).map((row) => {
            if (row.kind === "item") return <MenuRow key={row.item.label} it={row.item} close={() => setOpen(false)} />;
            const first = row.items[0];
            const isOpen = unfolded === row.name;
            const current = row.items.find((i) => i.checked)?.label;
            return (
              <div key={row.name}>
                {first.separator && <div className="mx-2 my-1 h-px bg-line" />}
                <button
                  type="button"
                  role="menuitem"
                  aria-expanded={isOpen}
                  onClick={() => setUnfolded(isOpen ? null : row.name)}
                  className="group/item flex h-9 w-full items-center justify-between gap-3 rounded-[7px] px-2.5 text-start text-sm outline-none hover:bg-hover focus-visible:bg-hover"
                >
                  <span>{row.name}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted">
                    {current}
                    <ChevronRight size={14} aria-hidden className={`transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`} />
                  </span>
                </button>
                {/* (grid rows 0fr → 1fr: the items slide open at their own height) */}
                <div className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden ps-3" inert={!isOpen}>
                    {row.items.map((it) => (
                      <MenuRow key={it.label} it={{ ...it, separator: false, heading: undefined }} close={() => setOpen(false)} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// One line of the menu: a command, a check mark choice, or an on/off switch.
function MenuRow({ it, close }: { it: MenuItem; close: () => void }) {
  return (
    <div>
      {it.separator && <div className="mx-2 my-1 h-px bg-line" />}
      {it.heading && <p className="px-2.5 pt-1.5 pb-0.5 text-xs font-semibold text-faint">{it.heading}</p>}
      <button
        type="button"
        role={it.switch ? "menuitemcheckbox" : it.checked === undefined ? "menuitem" : "menuitemradio"}
        aria-checked={it.checked}
        onClick={() => {
          // (a switch stays in the menu, so its change is seen)
          if (!it.switch) close();
          it.onClick();
        }}
        className={`group/item flex h-9 w-full items-center justify-between gap-3 rounded-[7px] px-2.5 text-start text-sm outline-none hover:bg-accent hover:text-white focus-visible:bg-accent focus-visible:text-white ${it.checked && !it.switch ? "font-semibold" : ""}`}
      >
        {it.label}
        {it.switch ? (
          <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${it.checked ? "bg-accent group-hover/item:bg-white/40" : "bg-line"}`}>
            <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-[inset-inline-start] duration-200 motion-reduce:transition-none ${it.checked ? "start-[18px]" : "start-0.5"}`} />
          </span>
        ) : it.checked ? (
          <Check size={14} strokeWidth={2.5} aria-hidden className="text-accent group-hover/item:text-white group-focus-visible/item:text-white" />
        ) : (
          it.hint && <span className="text-xs text-faint group-hover/item:text-white/75 group-focus-visible/item:text-white/75" dir="ltr">{it.hint}</span>
        )}
      </button>
    </div>
  );
}
