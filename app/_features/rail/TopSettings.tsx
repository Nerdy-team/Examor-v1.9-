"use client";

import { ChevronDown, Languages, Target, Trash2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Row, Segmented, Stepper, Toggle } from "@/app/_components/inspector/fields";
import type { Ctx } from "@/app/_features/core/types";
import { iconBtn } from "@/app/_features/core/ui";
import { Popover } from "@/app/_features/inspectors/format/ribbonUi";
import { examFullMark } from "@/app/_lib/examMark";
import { EXAM_LANGS } from "@/app/_lib/i18n";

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
            <h3 className="px-0.5 text-xs font-semibold text-ink">{title}</h3>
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
      <p className="px-0.5 text-[11px] leading-snug text-muted">{t("Arabic flips the page right-to-left and translates the printed labels. The app's own language is in the File menu.")}</p>
    </SettingButton>
  );
}

// The points of the exam (they were in Exam settings): what it is graded out of, and whether the paper shows the points.
export function PointsButton({ ctx }: { ctx: Ctx }) {
  const { t, doc, shell } = ctx;
  if (shell.sheet) return null;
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

// The correction sheet shown: a trash button left of Undo that deletes it, after asking in a small box under it (as the ⋯ menu of its
// settings does, which keeps its own item).
export function DeleteSheetButton({ ctx }: { ctx: Ctx }) {
  const { t, shell } = ctx;
  const [sure, setSure] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  if (!shell.sheet) return null;
  const title = t("Delete the correction sheet…");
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
        className={`${iconBtn} hover:!bg-red-50 hover:!text-red-600 ${sure ? "!bg-red-50 !text-red-600" : ""}`}
      >
        <Trash2 size={16} strokeWidth={1.7} aria-hidden />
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
