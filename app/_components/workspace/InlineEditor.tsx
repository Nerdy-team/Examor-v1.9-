"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { blockMeta, blockRtl } from "@/app/_lib/blockLayout";
import { openHints, withHints } from "@/app/_lib/blocks";
import { editRegions, fieldKey, fieldValue, type EditField } from "@/app/_lib/editRegions";
import { richSessions } from "@/app/_lib/richSession";
import { plainText, type RunStyle } from "@/app/_lib/richText";
import { bankPatch, bankText, bankWords, reconcileBank, splitBank, type BankWord } from "@/app/_lib/classifyBank";
import type { Block, ExamMeta, ViewMode } from "@/app/_lib/types";
import type { BlockPatch } from "@/app/_lib/useExam";
import { useT } from "@/app/_lib/uiLang";
import FormatBar from "../rich/FormatBar";
import RichEditable, { type RichHandle } from "../rich/RichEditable";

interface Props {
  block: Block;
  field: EditField;
  number: number;
  meta: ExamMeta;
  mode: ViewMode;
  zoom: number;
  top: number; // y of the block on the page stack
  left: number; // x of the block on the page stack
  onChange: (value: string) => void;
  onDone: () => void;
  onNext: (back: boolean) => void; // Tab: go to the next text of the block
  onEnter: () => void; // Enter in a list item (option, statement, part): add the next one
  selectAll: boolean; // select the starting text, so typing replaces it
  onPatch?: (patch: BlockPatch) => void; // the box of words of Sort into groups writes its categories itself
}

// Fields where Enter adds a new item below (like a bullet list).
const LIST_FIELDS = ["option", "statement", "part"];

// A text box placed exactly over a text of the page, so the teacher types "on the paper".
// It sits inside the zoomed layer, so its sizes are real page pixels. A format bar floats above it
// (screen size): select words to color / resize / change their font, or style the whole text.
export default function InlineEditor({ block, field, number, meta: examMeta, mode, zoom, top, left, onChange, onDone, onNext, onEnter, selectAll, onPatch }: Props) {
  const t = useT();
  // (a block written the other way round than the exam is typed in its own language)
  const meta = blockMeta(block, examMeta);
  const ref = useRef<RichHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<{ style: RunStyle; range: { start: number; end: number } }>({ style: {}, range: { start: 0, end: 0 } });
  // Placed over the texts as the canvas draws them: an open question being typed in is selected, so it shows its ghost statement
  // line (one line more above its sub-questions and answers), and an empty statement is typed on that line.
  const shown = block.type === "open" || block.type === "classify" ? withHints(block, meta.lang, { statement: true }) : block;
  const region = editRegions(shown, number, meta, mode).find((r) => fieldKey(r.field) === fieldKey(field));
  // The box of words of Sort into groups: the text as typed (the block keeps the words without the "/" being typed) and each word's category,
  // carried from keystroke to keystroke (classifyBank.ts).
  const bankMode = field.kind === "bank" && block.type === "classify";
  const startBank = () => (block.type === "classify" ? { text: bankText(bankWords(block)), words: bankWords(block) } : { text: "", words: [] as BankWord[] });
  const [bank, setBank] = useState(startBank);
  // (another text of the page being typed in: start again from the block)
  const editKey = `${block.id}:${fieldKey(field)}`;
  const [bankFor, setBankFor] = useState(editKey);
  if (bankFor !== editKey) {
    setBankFor(editKey);
    setBank(startBank());
  }
  const value = bankMode ? bank.text : fieldValue(block, field);
  const change = (v: string) => {
    if (!bankMode || block.type !== "classify") return onChange(v);
    const words = reconcileBank(bank.words, splitBank(v));
    setBank({ text: v, words });
    onPatch?.(bankPatch(block, words));
  };
  const setCategory = (i: number, g: number) => {
    if (block.type !== "classify") return;
    const words = bank.words.map((w, k) => (k === i ? { ...w, g } : w));
    setBank({ ...bank, words });
    onPatch?.(bankPatch(block, words));
  };
  // A text block can be written the other way round than the exam (Home → Paragraph).
  const rtl = blockRtl(block, meta);
  // The empty question or statement of an open question shows its ghost example (light grey) until the teacher types.
  const hints = block.type === "open" ? openHints(meta.lang) : null;
  const ghost = field.kind === "text" ? hints?.question : field.kind === "context" ? hints?.statement : undefined;

  // The ribbon of the right panel formats the selected words through this editor while it is open (see richSession.ts).
  const publish = (style: RunStyle, range: { start: number; end: number }) => {
    const handle = ref.current;
    if (handle) richSessions.set({ blockId: block.id, field, handle, style, hasSelection: range.start !== range.end });
  };

  // A press in the formatting panels (the ribbon) keeps the editor open: it takes the focus for a moment.
  const inFormat = useRef(false);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      const target = e.target as Element | null;
      inFormat.current = !!target?.closest?.("[data-text-format]");
      // A press anywhere else on the page ends the editing, also when the text no longer has the focus.
      if (!inFormat.current && !wrap.current?.contains(target)) onDone();
    };
    const up = () => setTimeout(() => (inFormat.current = false), 0);
    document.addEventListener("mousedown", down, true);
    document.addEventListener("mouseup", up, true);
    return () => {
      document.removeEventListener("mousedown", down, true);
      document.removeEventListener("mouseup", up, true);
    };
  }, [onDone]);

  // Focus once, with the cursor at the end (or everything selected for a new block), and hand the editor to the ribbon.
  useLayoutEffect(() => {
    const handle = ref.current;
    if (!handle) return;
    handle.focus(selectAll ? "all" : "end");
    const range = handle.selection();
    richSessions.set({ blockId: block.id, field, handle, style: handle.style(), hasSelection: range.start !== range.end });
    return () => richSessions.clear(handle);
    // Only when another text starts being edited.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block.id, fieldKey(field)]);

  if (!region) return null;
  const { font, line } = region.spec;

  // Done when the focus leaves the text, its format bar and the formatting panels.
  const handleBlur = () =>
    setTimeout(() => {
      const active = document.activeElement;
      if (inFormat.current || wrap.current?.contains(active) || active?.closest?.("[data-text-format]")) return;
      onDone();
    }, 0);

  // sideways text (a table cell): the editor is turned about the cell's corner, its format bar above the cell
  const turn = region.turn;
  const x = left + (turn ? turn.x : region.x);
  const y = top + (turn ? turn.y : region.y);
  const barX = turn && region.hit ? left + region.hit.x : x;
  const barY = turn && region.hit ? top + region.hit.y : y;
  const barW = turn && region.hit ? region.hit.width : region.width;

  return (
    <div ref={wrap} onMouseDown={(e) => e.stopPropagation()} onBlur={handleBlur}>
      {/* Format bar just above the text, at screen size (lined up on the right in Arabic) */}
      <div className="absolute z-30 h-0" style={{ left: rtl ? barX + barW : barX, top: barY - 8 / zoom }}>
        <div className={`absolute bottom-0 ${rtl ? "right-0 origin-bottom-right" : "left-0 origin-bottom-left"}`} style={{ transform: `scale(${1 / zoom})` }}>
          <FormatBar
            style={sel.style}
            baseFont={block.font?.family ?? meta.fontFamily}
            baseSize={font.size}
            onApply={(p) => ref.current?.apply(p)}
            onToggle={(k) => ref.current?.toggle(k)}
          />
        </div>
      </div>

      <RichEditable
        ref={ref}
        value={value}
        onChange={change}
        onSelectionStyle={(style, range) => {
          setSel({ style, range });
          publish(style, range);
        }}
        multiline={region.multiline}
        dir={rtl ? "rtl" : "auto"}
        placeholder={region.bare ? undefined : bankMode ? t("Words, with / between them…") : ghost ?? (region.answer ? t("Model answer…") : t("Type here…"))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && (LIST_FIELDS.includes(field.kind) || (block.type === "table" && block.verse && field.kind === "cell"))) {
            e.preventDefault();
            onEnter();
          } else if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || (!region.multiline && !e.shiftKey)))) {
            e.preventDefault();
            onDone();
          } else if (e.key === "Tab") {
            e.preventDefault();
            onNext(e.shiftKey);
          }
        }}
        className={`absolute z-20 ${region.bare ? "outline-none" : "rounded-[3px] outline-2 outline-offset-2 outline-indigo-500"}`}
        style={{
          left: x,
          top: y,
          width: region.width,
          minHeight: line,
          fontFamily: font.family,
          fontSize: font.size,
          lineHeight: `${line}px`,
          fontWeight: font.bold ? 700 : 400,
          fontStyle: font.italic ? "italic" : undefined,
          textDecoration: [font.underline && "underline", font.strike && "line-through"].filter(Boolean).join(" ") || undefined,
          color: font.color,
          textAlign: region.align ?? "start",
          background: region.bare ? "transparent" : region.answer ? "#fbfdfb" : "#ffffff",
          ...(region.bare ? { outline: "none" } : {}),
          ...(turn ? { transformOrigin: "0 0", transform: `rotate(${turn.rot === 270 ? -90 : 90}deg) translate(${region.x}px, ${region.y}px)` } : {}),
        }}
      />

      {/* Under the box of words: each word with its category, a click gives it the next one (none: a trap word) */}
      {bankMode && block.type === "classify" && (
        <BankChips words={bank.words} groups={block.groups.map((g) => g.name)} left={x} top={y + Math.max(region.height, line) + 8 / zoom} width={region.width} zoom={zoom} rtl={rtl} onPick={setCategory} />
      )}
    </div>
  );
}

// The colours of the categories on the chips (none: grey).
const CHIP = ["#0a84ff", "#30a14e", "#ff9500", "#af52de"];

// A chip a word of the box (screen size, under it): its category's colour and name; a click gives it the next category, then none.
function BankChips({ words, groups, left, top, width, zoom, rtl, onPick }: { words: BankWord[]; groups: string[]; left: number; top: number; width: number; zoom: number; rtl: boolean; onPick: (i: number, g: number) => void }) {
  const t = useT();
  if (!words.length) return null;
  const name = (g: number) => (g >= 0 && g < groups.length ? plainText(groups[g]) || t("Category {n}", { n: g + 1 }) : t("No category"));
  return (
    <div className="absolute z-30 h-0" style={{ left, top, width }}>
      <div
        data-bank-chips=""
        dir={rtl ? "rtl" : "ltr"}
        className={`absolute top-0 flex flex-wrap gap-1 rounded-[12px] bg-white/95 p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.12)] backdrop-blur ${rtl ? "right-0 origin-top-right" : "left-0 origin-top-left"}`}
        style={{ transform: `scale(${1 / zoom})`, maxWidth: width * zoom }}
      >
        {words.map((w, i) => {
          const color = w.g >= 0 && w.g < groups.length ? CHIP[w.g % CHIP.length] : "#8e8e93";
          return (
            <button
              key={i}
              type="button"
              data-bank-chip={i}
              title={t("Click to change its category")}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(i, w.g + 1 >= groups.length ? -1 : w.g + 1)}
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] leading-5 outline-none transition active:scale-95"
              style={{ background: `${color}1f`, color }}
            >
              <span className="font-medium text-[#1d1d1f]">{w.text}</span>
              <span className="font-semibold">{name(w.g)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
