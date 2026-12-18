"use client";
// The bars around the 3D view: the top bar (back to the Labs, the lesson menu, the switches for names), the phase title,
// the level bar (where you are, a click on a level above goes back up to it), and the scale bar.

import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Columns3, Crosshair, Grid3x3, Microscope, ScanSearch, Table2, Tag, Type } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePhase, useStep } from "../core/clock";
import { type Lesson, levelPath } from "../core/lesson";
import { useView, view } from "../core/view";
import { tx, useLang } from "../i18n";
import { STRINGS } from "../strings";
import { overlay } from "../view3d/Stage";
import { ExperimentsMenu } from "./Benches";
import { ExportMenu } from "./ExportMenu";
import { QualityMenu } from "./QualityMenu";
import { PANEL_ICON, usePanelHere } from "./SidePanel";

export function TopBar({ lesson, lessons, onLesson }: { lesson: Lesson; lessons: Lesson[]; onLesson: (id: string) => void }) {
  const lang = useLang();
  const s = STRINGS[lang];
  const labels = useView((v) => v.labels);
  const names = useView((v) => v.phaseNames);
  const code = useView((v) => v.codeTable);
  const level = useView((v) => v.level);
  const hasCode = !!lesson.code?.levels.includes(level);
  const hasScope = !!lesson.scope?.levels.includes(level);
  const cmp = lesson.compare;
  const inCompare = !!cmp && level === cmp.level;
  const canCompare = !!cmp && (inCompare || cmp.from.includes(level));
  const cmpTable = useView((v) => v.compareTable);

  return (
    <header className="pointer-events-none flex items-start justify-between gap-3 p-3">
      <div className="pointer-events-auto flex items-center gap-2">
        <a
          href="/labs"
          className="bio-glass flex h-9 items-center gap-1 rounded-full ps-2 pe-3.5 text-[13px] font-semibold !text-(--b-ink) !no-underline hover:bg-(--b-hover)"
          data-testid="bio-back"
        >
          <ChevronLeft size={17} strokeWidth={2.4} className="rtl:rotate-180" />
          {s.labs}
        </a>
        <LessonMenu lesson={lesson} lessons={lessons} onLesson={onLesson} />
        <ExperimentsMenu lesson={lesson} />
      </div>
      <div className="pointer-events-auto flex items-center gap-2">
      {canCompare && (
        <div className="bio-glass flex items-center rounded-full p-1">
          <Toggle
            on={inCompare}
            label={tx(cmp!.name, lang)}
            onClick={() => (inCompare ? view.pullOut(lesson.levels[cmp!.level].parent ?? lesson.root) : view.dive(cmp!.level, [0, 0, 0]))}
            testid="bio-compare-toggle"
          >
            <Columns3 size={15} strokeWidth={2.2} />
          </Toggle>
        </div>
      )}
      {hasScope && <ScopeSwitch />}
      <div className="bio-glass flex items-center gap-1 rounded-full p-1">
        <Toggle on={names} label={s.phaseNames} onClick={() => view.set({ phaseNames: !names })} testid="bio-names">
          <Type size={15} strokeWidth={2.2} />
        </Toggle>
        <Toggle on={labels} label={s.labels} onClick={() => view.set({ labels: !labels })} testid="bio-labels">
          <Tag size={15} strokeWidth={2.2} />
        </Toggle>
        {lesson.panels?.map((p) => (
          <PanelToggle key={p.id} p={p} />
        ))}
        {inCompare && (
          <Toggle on={cmpTable} label={s.table} onClick={() => view.set({ compareTable: !cmpTable })} testid="bio-compare-table-toggle">
            <Table2 size={15} strokeWidth={2.2} />
          </Toggle>
        )}
        {hasCode && (
          <Toggle on={code} label={s.code} onClick={() => view.set({ codeTable: !code })} testid="bio-code-toggle">
            <Grid3x3 size={15} strokeWidth={2.2} />
          </Toggle>
        )}
        <QualityMenu />
        <ExportMenu lesson={lesson} />
        <button
          type="button"
          aria-label={s.resetView}
          title={s.resetView}
          onClick={() => view.home()}
          className="grid h-7 w-7 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover) hover:text-(--b-ink)"
          data-testid="bio-home"
        >
          <Crosshair size={15} strokeWidth={2.2} />
        </button>
      </div>
      </div>
    </header>
  );
}

/** light or electron microscope (the lesson turns it at each phase; this changes it until the next one) */
function ScopeSwitch() {
  const lang = useLang();
  const s = STRINGS[lang];
  const scope = useView((v) => v.scope);
  const item = (id: "light" | "electron", label: string, title: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="radio"
      aria-checked={scope === id}
      title={title}
      onClick={() => view.setScope(id)}
      className={`flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold transition-colors ${scope === id ? "bg-(--b-accent-soft) text-[#4da3ff]" : "text-(--b-soft) hover:bg-(--b-hover) hover:text-(--b-ink)"}`}
      data-testid={`bio-scope-${id}`}
    >
      {icon}
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
  return (
    <div role="radiogroup" aria-label={s.microscope} className="bio-glass flex items-center gap-1 rounded-full p-1" data-testid="bio-scope">
      {item("light", s.light, s.lightScope, <Microscope size={15} strokeWidth={2.2} />)}
      {item("electron", s.electron, s.electronScope, <ScanSearch size={15} strokeWidth={2.2} />)}
    </div>
  );
}

/** the switch of one of the lesson's side windows (where and when it can be shown) */
function PanelToggle({ p }: { p: NonNullable<Lesson["panels"]>[number] }) {
  const lang = useLang();
  const here = usePanelHere(p);
  const on = useView((v) => !v.panelsShut.includes(p.id));
  if (!here) return null;
  const Icon = PANEL_ICON[p.icon];
  return (
    <Toggle on={on} label={tx(p.name, lang)} onClick={() => view.showPanel(p.id, !on)} testid={`bio-panel-toggle-${p.id}`}>
      <Icon size={15} strokeWidth={2.2} />
    </Toggle>
  );
}

function Toggle({ on, label, onClick, children, testid }: { on: boolean; label: string; onClick: () => void; children: React.ReactNode; testid: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={label}
      onClick={onClick}
      className={`flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold transition-colors ${on ? "bg-(--b-accent-soft) text-[#4da3ff]" : "text-(--b-soft) hover:bg-(--b-hover) hover:text-(--b-ink)"}`}
      data-testid={testid}
    >
      {children}
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
}

function LessonMenu({ lesson, lessons, onLesson }: { lesson: Lesson; lessons: Lesson[]; onLesson: (id: string) => void }) {
  const lang = useLang();
  const s = STRINGS[lang];
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        title={s.lessons}
        onClick={() => setOpen((o) => !o)}
        className="bio-glass flex h-9 items-center gap-2 rounded-full ps-3 pe-2.5 text-[13px] hover:bg-(--b-hover)"
        data-testid="bio-lesson"
      >
        <BookOpen size={15} strokeWidth={2.2} className="text-(--b-soft)" />
        <span className="font-semibold" dir="auto">
          {tx(lesson.title, lang)}
        </span>
        <span className="rounded-full bg-(--b-field) px-2 py-px text-[11px] font-semibold text-(--b-soft)" dir="auto">
          {tx(lesson.program, lang)}
        </span>
        <ChevronDown size={14} strokeWidth={2.4} className="text-(--b-soft)" />
      </button>
      {open && (
        <div role="menu" className="bio-glass absolute start-0 top-11 z-20 flex min-w-[260px] flex-col rounded-xl p-1">
          {lessons.map((l) => (
            <button
              key={l.id}
              type="button"
              role="menuitemradio"
              aria-checked={l.id === lesson.id}
              onClick={() => {
                setOpen(false);
                if (l.id !== lesson.id) onLesson(l.id);
              }}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[13px] hover:bg-(--b-hover)"
            >
              <Check size={14} strokeWidth={2.6} className={l.id === lesson.id ? "text-(--b-accent)" : "invisible"} />
              <span className="flex-1 font-medium" dir="auto">
                {tx(l.title, lang)}
              </span>
              <span className="text-[11px] text-(--b-soft)" dir="auto">
                {tx(l.program, lang)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** the phase going on, big, at the top (hidden with "Phase names") */
export function PhaseTitle({ lesson }: { lesson: Lesson }) {
  const lang = useLang();
  const s = STRINGS[lang];
  const shown = useView((v) => v.phaseNames);
  const phase = usePhase(lesson.phases);
  const step = useStep(lesson.phases);
  if (!shown) return null;
  const n = lesson.phases.indexOf(phase) + 1;
  return (
    <div key={phase.id} className="bio-phase pointer-events-none flex flex-col items-center gap-0.5 text-center" data-testid="bio-phase-title">
      <span className="text-[11px] font-semibold tracking-wide text-(--b-soft) uppercase">
        {s.phaseOf.replace("{n}", String(n)).replace("{m}", String(lesson.phases.length))}
      </span>
      <span className="text-[22px] leading-tight font-semibold text-(--b-ink) [text-shadow:0_1px_12px_rgb(0_0_0/0.8)]" dir="auto">
        {tx(phase.name, lang)}
      </span>
      {step && (
        <span
          key={step.id}
          className="bio-phase mt-1 rounded-full bg-(--b-field) px-2.5 py-0.5 text-[12px] font-semibold text-(--b-ink-2)"
          dir="auto"
          data-testid="bio-step"
        >
          {phase.steps!.indexOf(step) + 1}. {tx(step.name, lang)}
        </span>
      )}
    </div>
  );
}

/** where you are: the levels from the cell down; a click on one above goes back up to it */
export function LevelBar({ lesson }: { lesson: Lesson }) {
  const lang = useLang();
  const s = STRINGS[lang];
  const level = useView((v) => v.level);
  const path = levelPath(lesson, level);
  // three levels deep: the first folded to "…" and the middle ones kept short, clear of the phase title; five or more:
  // only "…" (the top) and the last three are shown
  const deep = path.length >= 3;
  const long = path.length >= 5;
  return (
    <nav aria-label={s.levels} className="bio-glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1" data-testid="bio-levels">
      {path.map((l, i) => {
        const last = i === path.length - 1;
        if (long && i > 0 && i < path.length - 3) return null;
        const folded = deep && i === 0;
        const name = tx(l.name, lang);
        return (
          <span key={l.id} className="flex items-center gap-0.5">
            {i > 0 && <ChevronRight size={14} strokeWidth={2.4} className="text-(--b-faint) rtl:rotate-180" />}
            <button
              type="button"
              disabled={last}
              aria-current={last ? "location" : undefined}
              aria-label={folded ? name : undefined}
              title={deep && !last ? name : undefined}
              onClick={() => view.pullOut(l.id)}
              className={`h-7 rounded-full text-[13px] font-semibold ${folded ? "px-2.5" : "px-3"} ${last ? "bg-(--b-field) text-(--b-ink)" : "text-(--b-soft) hover:bg-(--b-hover) hover:text-(--b-ink)"}`}
              data-testid={`bio-level-${l.id}`}
            >
              {folded ? "…" : <span dir="auto" className={deep && !last ? "block max-w-[9.5rem] truncate" : undefined}>{name}</span>}
            </button>
          </span>
        );
      })}
    </nav>
  );
}

/** the scale: a bar and its real length (written by the 3D view every frame) */
export function ScaleBar() {
  return (
    <div className="pointer-events-none flex flex-col items-start gap-1" dir="ltr" data-testid="bio-scale">
      <span ref={(e) => void (overlay.barText = e)} className="text-[12px] font-semibold text-(--b-ink) [text-shadow:0_1px_6px_rgb(0_0_0/0.9)]" />
      <div
        ref={(e) => void (overlay.bar = e)}
        className="h-1.5 rounded-[1px] border-x-2 border-b-2 border-(--b-ink) shadow-[0_1px_4px_rgb(0_0_0/0.6)]"
        style={{ width: 0 }}
      />
    </div>
  );
}
