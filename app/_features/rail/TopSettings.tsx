"use client";

import { ChevronDown, Languages, Minus, Plus, Target, Trash2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Row, Segmented, Stepper, Toggle } from "@/app/_components/inspector/fields";
import type { Ctx } from "@/app/_features/core/types";
import { Popover } from "@/app/_features/inspectors/format/ribbonUi";
import { isQuestion, titleAutos } from "@/app/_lib/blocks";
import { examFullMark } from "@/app/_lib/examMark";
import { formatMark } from "@/app/_lib/sheet/marks";
import { EXAM_LANGS } from "@/app/_lib/i18n";
import { useT } from "@/app/_lib/uiLang";

// A button of the top bar that shows its setting's value; a click opens the setting in a small bar under it (a press outside or
// Escape closes it).
function SettingButton({ icon, value, title, testId, children }: { icon: ReactNode; value: string; title: string; testId: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  return (
    <div ref={anchor} className="relative">
      <button
        type="button"
        data-testid={testId}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={title}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-8 items-center gap-1.5 rounded-[9px] px-2 text-[13px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          open ? "bg-accent-soft text-accent-strong" : "text-ink hover:bg-hover"
        }`}
      >
        <span aria-hidden className="text-muted [&_svg]:size-[15px]">
          {icon}
        </span>
        <span className="whitespace-nowrap">{value}</span>
        <ChevronDown size={12} strokeWidth={2} aria-hidden className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} width={260}>
          <div role="dialog" aria-label={title} data-testid={`${testId}-bar`} className="flex flex-col gap-2 p-1.5">
            {/* (no title inside: it repeated the button just pressed; the dialog keeps it as its name) */}
            {children}
          </div>
        </Popover>
      )}
    </div>
  );
}

// The exam's language (it was in Exam settings): Arabic flips the page right to left and translates the printed labels. Not on the
// correction sheet (it has its own settings).
export function ExamLanguageButton({ ctx }: { ctx: Ctx }) {
  const { t, doc, shell } = ctx;
  if (shell.sheet) return null;
  const lang = doc.meta.lang;
  return (
    <SettingButton testId="exam-language" icon={<Languages />} value={EXAM_LANGS.find((l) => l.value === lang)?.label ?? lang} title={t("Exam language")}>
      <Segmented value={lang} options={EXAM_LANGS} onChange={(value) => shell.setMeta({ lang: value })} />
    </SettingButton>
  );
}

// The points of the exam (they were in Exam settings): what it is graded out of, and whether the paper shows the points. With a question
// or an exercise title selected, the same place sets the points of that one (they are no longer in the right panel).
export function PointsButton({ ctx }: { ctx: Ctx }) {
  const { t, doc, shell } = ctx;
  const selected = shell.pageSelected;
  if (shell.sheet) return null;
  if (selected && isQuestion(selected)) {
    // (an open question with sub-questions: its points are their total, set on each sub-question)
    const parts = selected.type === "open" ? (selected.parts?.length ?? 0) : 0;
    return (
      <ItemPoints
        key={selected.id}
        value={selected.points}
        step={0.25}
        locked={parts > 0 ? t("Total of the sub-questions.") : undefined}
        label={t("Question points")}
        onChange={(points) => shell.updateBlock(selected.id, { points }, "points")}
      />
    );
  }
  if (selected?.type === "text" && selected.style === "heading") {
    const total = titleAutos(doc.blocks, doc.pages).get(selected.id)?.points ?? 0;
    return (
      <ItemPoints
        key={selected.id}
        value={selected.points ?? total}
        step={0.5}
        label={t("Exercise points")}
        onChange={(points) => shell.updateBlock(selected.id, { points }, "points")}
      />
    );
  }
  const full = examFullMark(shell.fullDoc);
  return (
    <SettingButton testId="exam-points" icon={<Target />} value={`${full} ${t("pts")}`} title={t("Points")}>
      <div className="flex flex-col gap-1.5 rounded-[10px] bg-subtle p-2">
        <Row label={t("Full mark")}>
          <Stepper value={full} min={1} max={200} onChange={shell.setFullMark} />
        </Row>
        <Toggle checked={!!doc.meta.hidePoints} onChange={(hidePoints) => shell.setMeta({ hidePoints })} label={t("Hide the points on the paper")} />
      </div>
    </SettingButton>
  );
}

// The points of the selected question (or exercise title), right in the top bar: − the number +, the number can be typed (to an eighth).
function ItemPoints({ value, step, label, locked, onChange }: { value: number; step: number; label: string; locked?: string; onChange: (v: number) => void }) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.max(0, Math.min(200, Math.round(v * 8) / 8)));
  const commit = () => {
    if (draft === null) return;
    const v = Number(draft.replace(",", "."));
    if (Number.isFinite(v) && draft.trim()) set(v);
    setDraft(null);
  };
  const btn =
    "grid size-6 place-items-center rounded-[6px] text-muted outline-none transition hover:bg-hover hover:text-ink active:scale-90 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35 disabled:hover:bg-transparent";
  return (
    <div data-testid="item-points" role="group" aria-label={label} title={locked ?? label} className="flex h-8 items-center gap-0.5 ps-2 text-[13px] text-ink">
      <Target size={15} aria-hidden className="shrink-0 text-muted" />
      <span className="ms-1 whitespace-nowrap">{t("Points")}</span>
      {locked ? (
        <span className="px-1.5 font-semibold tabular-nums">{formatMark(value)}</span>
      ) : (
        <>
          <button type="button" className={btn} aria-label={t("Decrease")} disabled={value <= 0} onClick={() => set(value - step)}>
            <Minus size={13} strokeWidth={2} aria-hidden />
          </button>
          <input
            data-testid="question-points"
            inputMode="decimal"
            aria-label={label}
            value={draft ?? formatMark(value)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setDraft(null);
            }}
            className="h-6 w-9 rounded-[6px] bg-transparent text-center text-[13px] font-semibold tabular-nums text-ink outline-none hover:bg-hover focus:bg-surface focus:ring-2 focus:ring-accent"
          />
          <button type="button" className={btn} aria-label={t("Increase")} disabled={value >= 200} onClick={() => set(value + step)}>
            <Plus size={13} strokeWidth={2} aria-hidden />
          </button>
        </>
      )}
    </div>
  );
}

// The correction sheet shown: a trash button left of Undo that deletes it, after asking in a small box under it (as the ⋯ menu of its
// settings does, which keeps its own item).
export function DeleteSheetButton({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const [sure, setSure] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  if (!shell.sheet) return null;
  const title = t("Delete the correction sheet…");
  // (a word next to the trash can: a lone icon said nothing of what it deletes)
  const word = t("Delete answer key");
  return (
    <div ref={anchor} className="relative">
      <button
        type="button"
        data-testid="delete-sheet"
        aria-haspopup="dialog"
        aria-expanded={sure}
        aria-label={title}
        title={title}
        onClick={() => setSure((o) => !o)}
        className={`flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-sm font-medium text-ink transition-colors outline-none hover:bg-red-50 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-accent ${sure ? "bg-red-50 text-red-600" : ""}`}
      >
        <Trash2 size={16} strokeWidth={1.7} aria-hidden />
        {word}
      </button>
      {sure && (
        <Popover anchor={anchor} onClose={() => setSure(false)} width={260}>
          <div role="alertdialog" aria-label={title} data-testid="delete-sheet-bar" className="flex flex-col gap-2 p-1.5">
            <p className="px-0.5 text-xs leading-snug text-ink">{t("Delete the correction sheet? Its pages and marks go (Ctrl+Z brings them back).")}</p>
            <div className="flex justify-end gap-1.5">
              <button type="button" onClick={() => setSure(false)} className="h-7 rounded-[8px] px-2.5 text-xs font-medium text-ink outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent">
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSure(false);
                  shell.deleteSheet();
                }}
                className="h-7 rounded-[8px] bg-red-600 px-2.5 text-xs font-medium text-white outline-none hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t("Delete")}
              </button>
            </div>
          </div>
        </Popover>
      )}
    </div>
  );
}
