"use client";

import { Check, GripVertical, ListTree, Plus, Shuffle } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { PART_NUMBERINGS, blankAnswers, partLabel, partNumberingOf } from "@/app/_lib/blockLayout";
import { MAX_OPTIONS, addPart, insertOption, mcqAnswers, movePart, patchPart, removeOption, removePart, toggleMcq } from "@/app/_lib/blocks";
import { insertText } from "@/app/_lib/richText";
import { mixedOrder } from "@/app/_lib/shuffle";
import type { AnswerStyle, BlankBlock, Lang, McqBlock, OpenBlock, OpenPart, QuestionBlock, TrueFalseBlock } from "@/app/_lib/types";
import { useT } from "@/app/_lib/uiLang";
import type { BlockPatch } from "@/app/_lib/useExam";
import type { RichHandle } from "../rich/RichEditable";
import { AddRowButton, ChoiceGrid, Field, Group, NumberStepper, RemoveButton, RichInput, Row, Segmented, Stepper, TextAction, TextInput, Toggle } from "./fields";

export type OnChange = (patch: BlockPatch, field: string) => void;

// The first group of every question's Properties (the most used): its text, then its points in the grey field of iOS settings (−/+ a quarter
// point, or typed). `children`: what else belongs to the question itself (the statement of an open question).
export function QuestionBasics({ b, onChange, lockPoints, children }: { b: QuestionBlock; onChange: OnChange; lockPoints?: boolean; children?: ReactNode }) {
  const t = useT();
  return (
    <Group title={t("Question")}>
      <RichInput value={b.text} placeholder={t("Type the question…")} onChange={(text) => onChange({ text }, "text")} rows={3} multiline />
      {children}
      <Row label={t("Points")} hint={lockPoints ? t("Total of the sub-questions.") : undefined}>
        {lockPoints ? (
          <span className="pe-1 text-xs font-semibold tabular-nums text-ink">{b.points}</span>
        ) : (
          <NumberStepper value={b.points} min={0} max={100} step={0.25} ariaLabel={t("Points")} testId="question-points" onChange={(points) => onChange({ points }, "points")} />
        )}
      </Row>
    </Group>
  );
}

// Multiple choice, in the order it is most used: the question and its points; the options with the right answers marked (several right answers,
// options per row). Its style and the rest (text style, direction, position) come after it (Inspector), folded away.
export function McqEditor({ b, onChange }: { b: McqBlock; onChange: OnChange }) {
  const t = useT();
  const answers = mcqAnswers(b);
  const setOption = (i: number, v: string) => onChange({ options: b.options.map((o, k) => (k === i ? v : o)) }, `option${i}`);
  // Mix the options; the correct answers follow them.
  const shuffle = () => {
    const p = mixedOrder(b.options.length);
    onChange(
      { options: p.map((i) => b.options[i]), correct: p.indexOf(b.correct), ...(b.multi ? { corrects: answers.map((c) => p.indexOf(c)).sort((x, y) => x - y) } : {}) },
      "shuffle",
    );
  };
  const setMulti = (multi: boolean) => onChange(multi ? { multi, corrects: [b.correct] } : { multi, correct: answers[0] ?? 0 }, "multi");

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} />
      <Group
        title={t("Options")}
        action={
          <TextAction onClick={shuffle} title={t("Mix the options (the correct answers follow)")}>
            <Shuffle size={12} strokeWidth={2} aria-hidden />
            {t("Shuffle")}
          </TextAction>
        }
      >
        <div className="flex flex-col gap-1.5" role={b.multi ? "group" : "radiogroup"} aria-label={t("Correct answer")}>
          {b.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-1.5">
              {/* (in a 28px cell: the mark sits on the middle of the option's first line) */}
              <span className="grid h-7 w-5 shrink-0 place-items-center self-start">
                <AnswerMark multi={!!b.multi} on={answers.includes(i)} label={`${t("Correct answer")} ${i + 1}`} onClick={() => onChange(toggleMcq(b, i), "correct")} />
              </span>
              <RichInput value={opt} placeholder={`${t("Option")} ${i + 1}`} onChange={(v) => setOption(i, v)} />
              {b.options.length > 2 && <RemoveButton onClick={() => onChange(removeOption(b, i), "options")} title={t("Remove")} />}
            </div>
          ))}
          {b.options.length < MAX_OPTIONS && <AddRowButton onClick={() => onChange(insertOption(b, b.options.length), "options")}>{t("Add option")}</AddRowButton>}
        </div>
        <Toggle checked={!!b.multi} onChange={setMulti} label={t("Several correct answers")} />
        <Row label={t("Options per row")}>
          <div className="w-32">
            <Segmented value={String(b.columns ?? 1)} onChange={(v) => onChange({ columns: Number(v) }, "columns")} options={["1", "2", "3", "4"].map((v) => ({ value: v, label: v }))} />
          </div>
        </Row>
      </Group>
    </>
  );
}

// The mark of a right answer, as iOS draws a choice: a ring, filled in green with a tick when it is right (a rounded square for several answers).
function AnswerMark({ multi, on, label, onClick }: { multi: boolean; on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={on}
      aria-label={label}
      title={label}
      data-answer-mark=""
      onClick={onClick}
      className={`grid size-[18px] place-items-center outline-none transition-[background-color,box-shadow,transform] duration-150 active:scale-90 focus-visible:ring-2 focus-visible:ring-accent ${multi ? "rounded-[5px]" : "rounded-full"} ${
        on ? "bg-[#34c759] text-white" : "bg-white text-transparent shadow-[inset_0_0_0_1.5px_#c7c7cc] hover:shadow-[inset_0_0_0_1.5px_#8e8e93]"
      }`}
    >
      <Check size={12} strokeWidth={3} aria-hidden />
    </button>
  );
}

export function TrueFalseEditor({ b, onChange }: { b: TrueFalseBlock; onChange: OnChange }) {
  const t = useT();
  const set = (i: number, patch: Partial<TrueFalseBlock["statements"][number]>, field = "") =>
    onChange({ statements: b.statements.map((s, k) => (k === i ? { ...s, ...patch } : s)) }, `statement${i}${field}`);

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} />
      <Group title={t("Statements")} hint={t("Click T / F to set the correct answer of each statement.")}>
        <div className="flex flex-col gap-1.5">
          {b.statements.map((s, i) => (
            <div key={i} className="flex flex-col gap-1">
              <div className="flex items-start gap-1.5">
                <RichInput value={s.text} placeholder={t("Statement…")} onChange={(text) => set(i, { text })} />
                <TrueFalseSwitch value={s.answer} onChange={(answer) => set(i, { answer }, "answer")} />
                {b.statements.length > 1 && (
                  <RemoveButton title={t("Remove")} onClick={() => onChange({ statements: b.statements.filter((_, k) => k !== i) }, "statements")} />
                )}
              </div>
              {b.justify && !s.answer && (
                <div className="border-s-2 border-line ps-2">
                  <RichInput value={s.fix ?? ""} placeholder={t("Corrected statement (correction sheet)…")} onChange={(fix) => set(i, { fix }, "fix")} />
                </div>
              )}
            </div>
          ))}
          <AddRowButton onClick={() => onChange({ statements: [...b.statements, { text: "", answer: true }] }, "statements")}>{t("Add statement")}</AddRowButton>
        </div>
        <Toggle checked={!!b.justify} onChange={(justify) => onChange({ justify }, "justify")} label={t("Ask to correct the false statements")} hint={t("Adds a line under each statement.")} />
      </Group>
    </>
  );
}

// The right answer of a statement, as an iOS segmented control: T in green or F in red.
function TrueFalseSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const t = useT();
  const btn = (on: boolean, label: string, tone: string, v: boolean) => (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={`${t("Correct answer")}: ${label}`}
      onClick={() => onChange(v)}
      className={`h-6 w-6 rounded-[7px] text-xs font-bold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent ${on ? `bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12)] ${tone}` : "text-muted hover:text-ink"}`}
    >
      {label}
    </button>
  );
  return (
    <div role="radiogroup" aria-label={t("Correct answer")} title={t("Correct answer")} className="flex shrink-0 rounded-[9px] bg-track p-0.5">
      {btn(value, t("T"), "text-[#248a3d]", true)}
      {btn(!value, t("F"), "text-[#d70015]", false)}
    </div>
  );
}

// "a, b , c" → ["a", "b", "c"] (Arabic commas too).
const splitList = (s: string) => s.split(/[,،;]/).map((w) => w.trim());

export function BlankEditor({ b, onChange }: { b: BlankBlock; onChange: OnChange }) {
  const t = useT();
  const ref = useRef<RichHandle>(null);
  const answers = blankAnswers(b.content);
  // Keep what is being typed (with its trailing comma) until it is a full list.
  const [extra, setExtra] = useState((b.distractors ?? []).join(", "));

  // Wrap the selected words in [brackets] to turn them into a blank.
  const makeBlank = () => {
    const sel = ref.current?.selection();
    if (!sel || sel.start === sel.end) return;
    const content = insertText(insertText(b.content, sel.end, "]"), sel.start, "[");
    onChange({ content }, "content-blank");
  };

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} />
      <Group
        title={t("Text with blanks")}
        hint={t("Put each answer in [brackets], or select words and click “Make blank”.")}
        action={
          <TextAction onMouseDown={(e) => e.preventDefault() /* keep the text selection */} onClick={makeBlank} title={t("Make blank from selection")}>
            {t("Make blank")}
          </TextAction>
        }
      >
        <RichInput ref={ref} value={b.content} placeholder={t("e.g. The sun rises in the [east].")} onChange={(content) => onChange({ content }, "content")} rows={4} multiline />
        {answers.length > 0 && (
          <p className="px-0.5 text-xs leading-snug text-muted">
            {t("Answers:")} <span className="font-medium text-[#248a3d]">{answers.join(" · ")}</span>
          </p>
        )}
        <Toggle checked={!!b.wordBank} onChange={(wordBank) => onChange({ wordBank }, "wordBank")} label={t("Give the words in a box")} hint={t("The answers are printed mixed up above the text.")} />
        {b.wordBank && (
          <Field label={t("Extra words (wrong answers)")}>
            <TextInput
              value={splitList(extra).filter(Boolean).join(",") === (b.distractors ?? []).join(",") ? extra : (b.distractors ?? []).join(", ")}
              placeholder={t("e.g. nord, sud")}
              onChange={(v) => {
                setExtra(v);
                onChange({ distractors: splitList(v).filter(Boolean) }, "distractors");
              }}
            />
          </Field>
        )}
      </Group>
    </>
  );
}

// The answer area looks, each with a tiny drawing.
function answerStyleOptions(t: ReturnType<typeof useT>): { value: AnswerStyle; label: string; preview: ReactNode }[] {
  const lines = (dash?: string) => (
    <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden>
      {[5, 11, 17].map((y) => (
        <path key={y} d={`M2 ${y}H32`} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray={dash} />
      ))}
    </svg>
  );
  return [
    { value: "dotted", label: t("Dotted"), preview: lines("1.5 2.5") },
    { value: "lines", label: t("Lines"), preview: lines() },
    {
      value: "grid",
      label: t("Squares"),
      preview: (
        <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden>
          <path d="M2 2H32M2 8H32M2 14H32M2 20H32M2 2V20M8 2V20M14 2V20M20 2V20M26 2V20M32 2V20" stroke="#94a3b8" strokeWidth="0.8" />
        </svg>
      ),
    },
    {
      value: "box",
      label: t("Frame"),
      preview: (
        <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden>
          <rect x="2" y="2" width="30" height="16" rx="2" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
        </svg>
      ),
    },
    { value: "none", label: t("Blank"), preview: <span className="text-[9px] text-faint">—</span> },
  ];
}

export function OpenEditor({ b, onChange, lang }: { b: OpenBlock; onChange: OnChange; lang: Lang }) {
  const t = useT();
  const parts = b.parts ?? [];
  const setPart = (i: number, patch: Partial<OpenPart>, field: string) => onChange(patchPart(parts, i, patch), `part${i}-${field}`);
  const [armed, setArmed] = useState<number | null>(null); // grabbed by its handle
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const reset = () => {
    setArmed(null);
    setDrag(null);
    setOver(null);
  };
  // The automatic name of part i (what an empty name shows).
  const autoLabel = (i: number) => partLabel({ ...b, parts: parts.map((p) => ({ ...p, label: "" })) }, i, lang) || "—";

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} lockPoints={parts.length > 0}>
        <Field label={t("Statement (optional)")} hint={t("Data, a short text or a situation, printed under the question.")}>
          <RichInput value={b.context ?? ""} placeholder={t("e.g. Let ABC be a right triangle at A…")} onChange={(context) => onChange({ context }, "context")} rows={2} multiline />
        </Field>
      </QuestionBasics>

      <Group title={t("Answer")}>
        <Field group label={t("Answer space")}>
          <ChoiceGrid value={b.answerStyle ?? "dotted"} onChange={(answerStyle) => onChange({ answerStyle }, "answerStyle")} options={answerStyleOptions(t)} cols={5} />
        </Field>
        <Field group label={t("Answer lines")} hint={parts.length ? t("Lines right under the question (often 0 when there are sub-questions).") : undefined}>
          <div className="flex items-center gap-1">
          <Stepper grey value={b.lines} min={0} max={30} title={t("Answer lines")} onChange={(lines) => onChange({ lines }, "lines")} />
          <span className="flex-1" />
          {[2, 4, 8, 15].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange({ lines: n }, "lines")}
              aria-pressed={b.lines === n}
              className={`h-7 min-w-7 rounded-full px-2 text-xs tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${b.lines === n ? "bg-accent text-white" : "bg-track text-muted hover:text-ink"}`}
            >
              {n}
            </button>
          ))}
          </div>
        </Field>
        {(b.lines > 0 || !parts.length) && (
          <Field label={t("Model answer")}>
            <RichInput value={b.answer} onChange={(answer) => onChange({ answer }, "answer")} rows={3} multiline placeholder={t("Shown only on the correction sheet.")} />
          </Field>
        )}
      </Group>

      {/* Sub-questions: splitting a question into a), b)… is the main choice here */}
      <Group
        label={t("Sub-questions")}
        title={
          <>
            <ListTree size={14} strokeWidth={1.75} aria-hidden className="text-muted" />
            {t("Sub-questions")}
            {parts.length > 0 && <span className="rounded bg-hover px-1 text-[11px] font-semibold tabular-nums text-ink">{parts.length}</span>}
          </>
        }
        hint={t("Split the question into parts: a), b)… Each part has its own lines, points and answer.")}
      >
        {parts.length > 0 && (
          <Field group label={t("Numbering")}>
            <Segmented value={partNumberingOf(b)} onChange={(partNumbering) => onChange({ partNumbering }, "numbering")} options={PART_NUMBERINGS} />
          </Field>
        )}
        {parts.map((p, i) => (
          <div
            key={i}
            draggable={armed === i}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(i));
              setDrag(i);
            }}
            onDragOver={(e) => {
              if (drag === null) return;
              e.preventDefault();
              setOver(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (drag !== null && drag !== i) onChange(movePart(b, drag, i), "parts-order");
              reset();
            }}
            onDragEnd={reset}
            // One sub-question, top to bottom: its name, points and remove; its text; its answer lines; its model answer.
            // (the panel's own surface, not bg-white: in dark mode that is the grey of the fields, which would vanish in it)
            className={`flex flex-col gap-1.5 rounded-[10px] border bg-surface p-1.5 transition-colors ${drag === i ? "opacity-40" : ""} ${
              over === i && drag !== i ? "border-accent" : "border-line"
            }`}
          >
            <div className="flex items-center gap-1">
              <span
                onMouseDown={() => setArmed(i)}
                onMouseUp={() => setArmed(null)}
                className="grid h-7 w-4 shrink-0 cursor-grab place-items-center text-faint select-none hover:text-ink active:cursor-grabbing"
                title={t("Drag to reorder")}
              >
                <GripVertical size={12} strokeWidth={2} aria-hidden />
              </span>
              <TextInput
                value={p.label ?? ""}
                placeholder={autoLabel(i)}
                title={t("Name of the sub-question (empty = automatic)")}
                ariaLabel={t("Name of the sub-question (empty = automatic)")}
                className="w-12 font-semibold"
                onChange={(label) => setPart(i, { label }, "label")}
              />
              <span className="flex-1" />
              <NumberStepper value={p.points} min={0} max={100} step={0.25} ariaLabel={t("Points")} onChange={(points) => setPart(i, { points }, "points")} />
              <span className="text-xs text-muted">{t("pts")}</span>
              <RemoveButton title={t("Remove")} onClick={() => onChange(removePart(b, i), "parts")} />
            </div>
            <RichInput value={p.text} placeholder={t("Sub-question…")} onChange={(text) => setPart(i, { text }, "text")} rows={2} multiline />
            <Row label={t("Answer lines")}>
              <Stepper grey value={p.lines} min={0} max={20} title={t("Answer lines")} onChange={(lines) => setPart(i, { lines }, "lines")} />
            </Row>
            <RichInput value={p.answer} placeholder={t("Answer (correction sheet)…")} onChange={(answer) => setPart(i, { answer }, "answer")} rows={2} multiline />
          </div>
        ))}
        {parts.length < 12 && (
          <button
            type="button"
            onClick={() => onChange(addPart(b), "parts")}
            className="flex h-7 w-full items-center gap-1.5 rounded-[8px] px-2 text-xs font-medium text-accent-strong outline-none transition hover:bg-accent-soft active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus size={12} strokeWidth={2} aria-hidden /> {t("Add sub-question")}
          </button>
        )}
      </Group>

    </>
  );
}
