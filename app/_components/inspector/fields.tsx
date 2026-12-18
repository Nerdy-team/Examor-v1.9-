"use client";

import { Check, ChevronDown, Minus, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from "react";
import SlideIndicator from "@/app/_features/core/SlideIndicator";
import { useT } from "@/app/_lib/uiLang";
import InfoTip from "../InfoTip";
import RichEditable, { type RichHandle } from "../rich/RichEditable";

// Small form pieces used by every block editor. `dir="auto"` lets Arabic flow right-to-left.
// One grid for the whole panel (Figma-like):
//  · every control is 28px high (h-7) on a grey fill, a border on hover, the accent border on focus;
//  · labels are 12px muted: 4px above their control (Field), or at the start of a 28px row with the control at its end (Row, Toggle);
//  · the fields of an editor are 8px apart (the panel's stack); a group is set off by a hairline, 12px above and below it (Group).
// An explanation goes in an (i) tooltip next to its label (`hint`), not in a paragraph under the control.

// The label line of a field: its name, its (i), and an optional small action at the end (Shuffle, Make blank…).
function LabelLine({ label, hint, action }: { label: ReactNode; hint?: string; action?: ReactNode }) {
  const t = useT();
  return (
    <span className="flex min-h-5 items-center gap-1">
      <span className="min-w-0 text-xs leading-snug text-muted">{label}</span>
      {hint && <InfoTip label={t("More info")} text={hint} />}
      {action && <span className="ms-auto flex shrink-0 items-center gap-0.5">{action}</span>}
    </span>
  );
}

// A label over its control. `group`: for a row of buttons (a <label> would press its first button when its text is clicked).
export function Field({ label, hint, action, children, group }: { label: string; hint?: string; action?: ReactNode; children: ReactNode; group?: boolean }) {
  // (with an action or an (i) in its label line it is not a <label> either: the click on the action would reach the control too, and a
  // <label> gives a click in it to its first button, the (i), so a text typed in a rich field (contenteditable, not a control of a label:
  // the Statement of an open question) could never get the cursor)
  const Tag = group || action || hint ? "div" : "label";
  return (
    <Tag className="flex min-w-0 flex-col gap-1" role={group ? "group" : undefined} aria-label={group ? label : undefined}>
      <LabelLine label={label} hint={hint} action={action} />
      {children}
    </Tag>
  );
}

// A label at the start, its control at the end, 28px high (a stepper, a number, a switch, a small menu, icon buttons).
export function Row({ label, hint, children }: { label: ReactNode; hint?: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="flex min-h-7 items-center justify-between gap-2" role="group" aria-label={typeof label === "string" ? label : undefined}>
      <span className="flex min-w-0 items-center gap-1 text-xs leading-tight text-muted">
        {label}
        {hint && <InfoTip label={t("More info")} text={hint} />}
      </span>
      <div className="flex shrink-0 items-center gap-1">{children}</div>
    </div>
  );
}

// The groups folded or unfolded by the teacher (Group's `fold`), kept while the app is open: a group stays as it was left from one block to the next.
const folds = new Map<string, boolean>();

// A group of settings inside an editor: a rounded grey group, as in the Labs, its fields white inside it (.ui-group, globals.css). `title`: a small
// heading above it, with its (i) and an action. `fold`: a group that folds away under its title (what is less often used), named by this key;
// `defaultOpen`: how it starts (folded). `forget`: it always starts as `defaultOpen` (it is not remembered open).
export function Group({ title, hint, action, label, children, fold, defaultOpen = false, forget }: { title?: ReactNode; hint?: string; action?: ReactNode; label?: string; children: ReactNode; fold?: string; defaultOpen?: boolean; forget?: boolean }) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(() => (fold ? ((forget ? undefined : folds.get(fold)) ?? defaultOpen) : true));
  if (fold) {
    const toggle = () => {
      if (!forget) folds.set(fold, !open);
      setOpen(!open);
    };
    const slide = "duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";
    return (
      <section data-fold={fold} aria-label={label ?? (typeof title === "string" ? title : undefined)} className="ui-group mt-1 flex flex-col rounded-[12px] bg-subtle px-2.5 py-2">
        <div className="flex min-h-6 items-center gap-1">
          <h3 className="-mx-1 flex min-w-0 flex-1">
            <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle} className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[6px] px-1 py-0.5 text-start text-xs font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <ChevronDown size={14} strokeWidth={2.4} aria-hidden className={`shrink-0 text-muted transition-transform ${slide} ${open ? "" : "-rotate-90 rtl:rotate-90"}`} />
              <span className="min-w-0 truncate">{title}</span>
            </button>
          </h3>
          {hint && <InfoTip label={t("More info")} text={hint} />}
          {open && action && <span className="ms-auto flex shrink-0 items-center gap-0.5">{action}</span>}
        </div>
        <div id={id} inert={!open} className={`grid transition-[grid-template-rows,opacity] ${slide} ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="min-h-0 overflow-hidden px-0.5">
            <div className="flex flex-col gap-2 pt-1.5 pb-0.5">{children}</div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section aria-label={label ?? (typeof title === "string" ? title : undefined)} className="ui-group mt-1 flex flex-col gap-2 rounded-[12px] bg-subtle p-2.5">
      {(title || action) && (
        <div className="flex min-h-5 items-center gap-1">
          {title && <h3 className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink">{title}</h3>}
          {hint && <InfoTip label={t("More info")} text={hint} />}
          {action && <span className="ms-auto flex shrink-0 items-center gap-0.5">{action}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

// A small text button for the end of a label line or of a group's title (Shuffle, Reset, Make blank…).
export function TextAction({ children, onClick, title, onMouseDown, disabled }: { children: ReactNode; onClick: () => void; title?: string; onMouseDown?: (e: MouseEvent) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={onMouseDown}
      className="flex h-5 items-center gap-1 rounded-[6px] px-1.5 text-xs text-accent-strong outline-none hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

// An on/off switch (a checkbox drawn as one).
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      aria-label={label}
      onChange={(e) => onChange(e.target.checked)}
      className="relative h-[18px] w-[30px] shrink-0 cursor-pointer appearance-none rounded-full bg-track transition-colors duration-200 outline-none before:absolute before:top-[2px] before:left-[2px] before:size-[14px] before:rounded-full before:bg-[#fff] before:shadow-[0_1px_3px_rgb(0_0_0/0.25)] before:transition-transform before:duration-200 before:ease-[cubic-bezier(0.32,0.72,0,1)] before:content-[''] checked:bg-switch checked:before:translate-x-3 hover:bg-track-hover checked:hover:bg-switch focus-visible:ring-2 focus-visible:ring-accent active:before:w-4 rtl:before:right-[2px] rtl:before:left-auto rtl:checked:before:-translate-x-3"
    />
  );
}

// An on/off setting: its label at the start, a switch at the end (the same 28px row as the others), its explanation in an (i).
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: string }) {
  const t = useT();
  return (
    <label className="flex min-h-7 cursor-pointer items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-1 text-xs leading-tight text-muted">
        {label}
        {hint && <InfoTip label={t("More info")} text={hint} />}
      </span>
      <Switch checked={checked} onChange={onChange} />
    </label>
  );
}

// A compact dropdown: a button showing the current choice ("Français ▾") and a small list to pick
// another. Arrow keys move in the list, Escape closes it. `full`: as wide as its column.
export function MenuSelect<T extends string>({ value, options, onChange, label, full }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string; // what is being chosen, for screen readers
  full?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    // Start on the current choice.
    box.current?.querySelector<HTMLButtonElement>("[aria-selected=true]")?.focus();
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const pick = (v: T) => {
    setOpen(false);
    button.current?.focus();
    if (v !== value) onChange(v);
  };
  const onListKey = (e: KeyboardEvent) => {
    const rows = [...(box.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? [])];
    const i = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      rows[(i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length]?.focus();
    } else if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={box} className={`relative min-w-0 ${full ? "w-full" : "max-w-full"}`}>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? ""}`}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`flex h-7 max-w-full items-center justify-between gap-1 rounded-[8px] border bg-subtle ps-2 pe-1 text-xs font-medium text-ink transition-colors hover:border-line focus-visible:border-accent focus-visible:outline-none ${full ? "w-full" : ""} ${open ? "border-accent" : "border-transparent"}`}
      >
        <span dir="auto" className="min-w-0 truncate">{current?.label}</span>
        <ChevronDown size={12} strokeWidth={2} className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div role="listbox" aria-label={label} onKeyDown={onListKey} className="ui-menu absolute end-0 top-full z-30 mt-1 max-h-72 min-w-36 origin-top-right overflow-y-auto rounded-[10px] p-1 text-ink">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === value}
              onClick={() => pick(o.value)}
              className={`flex h-7 w-full items-center justify-between gap-3 rounded-[6px] px-2 text-start text-xs outline-none hover:bg-hover focus-visible:bg-hover ${o.value === value ? "font-semibold text-accent-strong" : ""}`}
            >
              <span dir="auto">{o.label}</span>
              {o.value === value && <Check size={12} strokeWidth={2.5} aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// The look of every text box of the panel. 28px high on one line (20px line + 3px padding + 1px border, top and bottom). `min-w-0`: it
// shrinks in a row instead of pushing out of it; a long word breaks rather than running out of a rich box.
export const inputCls =
  "w-full min-w-0 rounded-[8px] border border-transparent bg-subtle px-2 py-[3px] text-xs leading-5 text-ink outline-none transition-[border-color,background-color,box-shadow] duration-150 [overflow-wrap:anywhere] placeholder:text-faint hover:border-line focus:border-accent focus:bg-white focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-accent)_18%,transparent)]";

// (an input of a fixed width: the class without its w-full)
const boxCls = inputCls.replace("w-full ", "");

export function TextInput(props: { value: string; onChange: (v: string) => void; placeholder?: string; ariaLabel?: string; title?: string; className?: string }) {
  return (
    <input
      dir="auto"
      value={props.value}
      placeholder={props.placeholder}
      title={props.title}
      aria-label={props.ariaLabel}
      onChange={(e) => props.onChange(e.target.value)}
      className={`${boxCls} h-7 ${props.className ?? "w-full"}`}
    />
  );
}

export function TextArea({ value, onChange, rows, placeholder, ref }: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  ref?: Ref<HTMLTextAreaElement>;
}) {
  return (
    <textarea
      ref={ref}
      dir="auto"
      rows={rows ?? 3}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputCls} resize-y leading-snug`}
    />
  );
}

// A number box. `className`: its width (as wide as its column by default; w-16 in a row).
export function NumberInput(props: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; ariaLabel?: string; className?: string }) {
  return (
    <input
      type="number"
      value={props.value}
      min={props.min}
      max={props.max}
      step={props.step ?? 1}
      aria-label={props.ariaLabel}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (!Number.isNaN(v)) props.onChange(Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, v)));
      }}
      className={`${boxCls} h-7 tabular-nums ${props.className ?? "w-full"}`}
    />
  );
}

// Row of buttons where one is active. The labels share the width evenly; one too long for its button ends in "…" (the whole of it on hover).
// `fit`: each button is as wide as its label asks (and they share what is left), for many labels of unequal lengths in a narrow panel.
export function Segmented<T extends string>(props: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; fit?: boolean }) {
  return (
    <div className="ui-track relative flex min-w-0 rounded-[9px] bg-track p-0.5">
      <SlideIndicator />
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.label}
          onClick={() => props.onChange(o.value)}
          aria-pressed={o.value === props.value}
          className={`relative z-10 min-h-6 min-w-0 rounded-[7px] py-0.5 text-xs leading-tight font-medium text-balance transition-colors duration-200 ${props.fit ? "flex-auto px-1" : "flex-1 px-1.5"} outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            o.value === props.value ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SmallButton({ children, onClick, danger, title, className }: { children: ReactNode; onClick: () => void; danger?: boolean; title?: string; className?: string }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-7 min-w-0 items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium transition outline-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-accent ${
        danger ? "text-red-700 hover:bg-red-50" : "bg-track text-ink hover:bg-track-hover"
      } ${className ?? ""}`}
    >
      {children}
    </button>
  );
}

// A square icon button of the panel (28px, no fill until hovered): a layer order, an alignment, a curve's options…
export const iconButtonCls =
  "grid size-7 shrink-0 place-items-center rounded-[8px] text-muted outline-none transition hover:bg-hover hover:text-ink active:scale-90 focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-35";

// Small "x" button to remove a row. The row (the button's parent) fades and shrinks away first, then it is removed (at once when motion is reduced).
export function RemoveButton({ onClick, title = "Remove" }: { onClick: () => void; title?: string }) {
  const leaving = useRef(false);
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        const row = e.currentTarget.parentElement;
        if (!row || matchMedia("(prefers-reduced-motion: reduce)").matches) return onClick();
        if (leaving.current) return;
        leaving.current = true;
        row.classList.add("ui-item-out");
        setTimeout(() => {
          row.classList.remove("ui-item-out");
          leaving.current = false;
          onClick();
        }, 140);
      }}
      aria-label={title}
      className="grid size-7 shrink-0 place-items-center rounded-[8px] text-faint outline-none transition hover:bg-red-50 hover:text-red-700 active:scale-90 focus-visible:ring-2 focus-visible:ring-accent"
    >
      <X size={12} strokeWidth={2} aria-hidden />
    </button>
  );
}

export function AddRowButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-7 w-full items-center gap-1.5 rounded-[8px] px-2 text-xs font-medium text-accent-strong outline-none transition hover:bg-accent-soft active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-accent"
    >
      <Plus size={12} strokeWidth={2} aria-hidden /> {children}
    </button>
  );
}

// A text box that keeps the styled words (colors, fonts…) of the text. Same look as the inputs.
export function RichInput({ value, onChange, multiline, rows = 1, placeholder, ref }: {
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  ref?: Ref<RichHandle>;
}) {
  return (
    <RichEditable
      ref={ref}
      value={value}
      onChange={onChange}
      multiline={multiline}
      placeholder={placeholder}
      // (one line: 28px with its text centered, like the inputs; several: tighter lines, `rows` of them high at first)
      className={`${inputCls} rich-input relative ${multiline || rows > 1 ? "leading-snug" : "leading-5"}`}
      style={{ minHeight: rows > 1 ? Math.round(rows * 16.5 + 8) : 28 }}
    />
  );
}

// Big buttons with a small drawing, several per row (header styles, heading looks).
export function ChoiceGrid<T extends string>(props: { value: T; options: { value: T; label: string; preview: ReactNode }[]; onChange: (v: T) => void; cols?: number }) {
  return (
    <div className={`grid ${(props.cols ?? 3) > 3 ? "gap-1" : "gap-1.5"}`} style={{ gridTemplateColumns: `repeat(${props.cols ?? 3}, minmax(0, 1fr))` }}>
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.label}
          onClick={() => props.onChange(o.value)}
          aria-pressed={o.value === props.value}
          className={`flex min-w-0 flex-col items-stretch gap-0.5 rounded-[8px] border px-0.5 pt-0.5 pb-px text-[11px] leading-4 tracking-tight transition outline-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-accent ${
            // (the chosen one is marked by its border and color, not bold: a bold label would no longer fit its tile)
            o.value === props.value ? "border-accent bg-accent-soft text-accent-strong shadow-[0_0_0_1px_var(--color-accent)]" : "border-line bg-surface text-muted hover:border-faint hover:text-ink"
          }`}
        >
          <span data-paper="" className="pointer-events-none flex h-8 items-center justify-center overflow-hidden rounded-[6px] bg-white">{o.preview}</span>
          <span className="line-clamp-2 leading-tight">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// − 2 + : a number of points (or any amount) in the grey field of iOS settings, with round buttons that add or take `step`; the number can also be
// typed (kept to an eighth: 0.125).
export function NumberStepper({ value, onChange, min = 0, max, step, ariaLabel, testId }: { value: number; onChange: (v: number) => void; min?: number; max: number; step: number; ariaLabel: string; testId?: string }) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(v * 8) / 8)));
  const commit = () => {
    if (draft === null) return;
    const v = Number(draft.replace(",", "."));
    if (Number.isFinite(v) && draft.trim()) set(v);
    setDraft(null);
  };
  const b = "grid size-7 place-items-center rounded-full text-muted outline-none transition hover:bg-black/[0.06] hover:text-ink active:scale-90 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35 disabled:hover:bg-transparent";
  return (
    <div className="flex shrink-0 items-center rounded-[9px] bg-track">
      <button type="button" className={b} aria-label={t("Decrease")} disabled={value <= min} onClick={() => set(value - step)}>
        <Minus size={12} strokeWidth={2} aria-hidden />
      </button>
      <input
        data-testid={testId}
        inputMode="decimal"
        aria-label={ariaLabel}
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") setDraft(null);
        }}
        className="w-10 bg-transparent text-center text-xs tabular-nums text-ink outline-none"
      />
      <button type="button" className={b} aria-label={t("Increase")} disabled={value >= max} onClick={() => set(value + step)}>
        <Plus size={12} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}

// − 14 + : a small number stepper.
// `grey`: the soft grey field of iOS settings (Text style), round buttons.
export function Stepper({ value, onChange, min, max, title, grey }: { value: number; onChange: (v: number) => void; min: number; max: number; title?: string; grey?: boolean }) {
  const t = useT();
  const b = `grid size-7 place-items-center ${grey ? "rounded-full hover:bg-black/[0.06]" : "rounded-[8px] hover:bg-hover"} text-muted outline-none transition hover:text-ink active:scale-90 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35 disabled:hover:bg-transparent`;
  return (
    <div className={`flex shrink-0 items-center ${grey ? "rounded-[9px] bg-track" : "rounded-[8px] bg-subtle"}`} title={title}>
      <button type="button" className={b} aria-label={t("Decrease")} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus size={12} strokeWidth={2} aria-hidden />
      </button>
      <span className="w-7 text-center text-xs tabular-nums text-ink">{value}</span>
      <button type="button" className={b} aria-label={t("Increase")} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus size={12} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}
