"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { blockLang, blockMeta } from "@/app/_lib/blockLayout";
import type { BlockPreset } from "@/app/_lib/blocks";
import type { BlockOrder } from "@/app/_lib/blockOrder";

import type { SheetFix, SheetReport } from "@/app/_lib/sheet/links";
import type { SheetScores } from "@/app/_lib/sheet/marks";
import type { SheetConfig } from "@/app/_lib/sheet/model";
import type { Block, BlockType, ExamMeta } from "@/app/_lib/types";
import { useT } from "@/app/_lib/uiLang";
import type { BlockPatch } from "@/app/_lib/useExam";
import BlockPosition from "./BlockPosition";
import { ContentEditorSwitch } from "./ContentEditorSwitch";
import { BlockFontControls, hasFontControls } from "./FontControls";
import { iconBtn } from "@/app/_features/core/ui";
import { Field, Group, Segmented } from "./fields";
import { isQuestion } from "@/app/_lib/blocks";
import { BoxColorSwatches } from "./TitleControls";
import { TITLED_COLOR } from "@/app/_lib/titledBox";

interface Props {
  block: Block | undefined;
  meta: ExamMeta;
  titleTotal?: number; // a Task title: the total of the points of the questions under it
  // Changes each time the block is selected again on the page (it is "held" when only the panel shows it): More options folds again
  selectKey?: string;
  stats: { questions: number; points: number; pages: number; full?: number };
  // The correction sheet while it is the document shown: its paper and marks (nothing selected: its settings are shown instead of the exam's)
  sheet?: { config: SheetConfig; scores: SheetScores } | null;
  onSheet?: (patch: Partial<SheetConfig>, key?: string) => void;
  onDeleteSheet?: () => void;
  onRemakeSheet?: () => void; // the wizard again, to make the sheet anew from the exam
  sheetReport?: SheetReport | null; // the sheet against the exam it was made from
  sheetFix: SheetFix;
  hasSheet: boolean; // the exam has a correction sheet
  onOpenCorrection: () => void; // the Correction tab (the exam's settings have a button for it)
  fullMark: number; // what the exam is graded out of
  onFullMark: (value: number) => void;
  onGoTo: (id: string) => void; // select a block on the page and show it
  onChange: (id: string, patch: BlockPatch, field: string) => void;
  onLatex: (block: Block, latex: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onOrder: (id: string, order: BlockOrder) => void;
  onSaveToLibrary: (block: Block) => void;
  onReplaceImage: (id: string) => void;
  onOpenTableStudio: (shape?: string) => void; // a table: back to the Table Studio on it
  onOpenChartStudio: () => void; // a chart: the Chart Studio on it
  onOpenImageStudio: () => void; // a picture: the Image Studio on it (draw on it, crop it)
  onMeta: (patch: Partial<ExamMeta>, key?: string) => void;
  onChangeTemplate: () => void;
  keyboardOpen: boolean;
  onToggleKeyboard: () => void;
  onInsertBelow: (sourceId: string, type: BlockType, preset: BlockPreset) => void;
  inBox?: { up: boolean; down: boolean }; // the block sits in a text box's text: can it go up / down among the box's blocks?
  onStepInBox: (dir: -1 | 1) => void;
  onClose: () => void; // leave the selected block's properties: back to the general properties of the page
}

// Right panel "Properties": edits the selected block, or the exam settings if nothing is selected.
export default function Inspector(props: Props) {
  const t = useT();
  const { block } = props;

  // (the correction sheet's own settings are at the top of the Fields panel, under its stickers: see LeftDock)
  // (nothing selected: the panel waits for a block; the exam's own settings are in the top bar and the Page panel)
  if (!block) return <p data-testid="no-selection" className="px-4 pt-6 text-center text-xs text-faint">{t("Nothing selected")}</p>;

  return (
    <div className="flex flex-col">
      {/* (no title bar: only a block in a text box keeps its two arrows, to move it among the box's blocks) */}
      {props.inBox && (
        <div className="flex h-9 items-center justify-end border-b border-line pe-1" data-inbox-arrows="">
          <HeaderButton label={t("Move up in the text box")} disabled={!props.inBox.up} onClick={() => props.onStepInBox(-1)}>
            <ArrowUp size={15} strokeWidth={1.8} />
          </HeaderButton>
          <HeaderButton label={t("Move down in the text box")} disabled={!props.inBox.down} onClick={() => props.onStepInBox(1)}>
            <ArrowDown size={15} strokeWidth={1.8} />
          </HeaderButton>
        </div>
      )}
      {/* The panel grid (fields.tsx): fields 8px apart, groups set off by a hairline */}
      <div className="flex min-w-0 flex-col gap-2 px-3 pt-2.5 pb-3">
      <ContentEditorSwitch
        key={block.id}
        block={block}
        lang={blockLang(block, props.meta)}
        totalPoints={props.stats.points}
        titleTotal={props.titleTotal}
        keyboardOpen={props.keyboardOpen}
        onToggleKeyboard={props.onToggleKeyboard}
        onInsertBelow={(type, preset) => props.onInsertBelow(block.id, type, preset)}
        onChange={(patch, field) => props.onChange(block.id, patch, field)}
        onLatex={(latex) => props.onLatex(block, latex)}
        onReplaceImage={() => props.onReplaceImage(block.id)}
        examFont={props.meta.fontFamily}
        meta={blockMeta(block, props.meta)}
        onOpenTableStudio={props.onOpenTableStudio}
        onOpenChartStudio={props.onOpenChartStudio}
        onOpenImageStudio={props.onOpenImageStudio}
        sheet={props.sheet}
      />
      {/* A question with the Titled box style (Templates → Frame): the colour of its band and frame */}
      {"boxStyle" in block && block.boxStyle === "titled" && <BoxColorSwatches value={block.boxColor} onChange={(boxColor) => props.onChange(block.id, { boxColor: boxColor === TITLED_COLOR ? undefined : boxColor }, "boxColor")} />}
      {/* A title: its alignment (it was in the text bar over the page, which is gone) */}
      {block.type === "text" && !props.inBox && (
        <Group title={t("Alignment")}>
          <Segmented
            value={block.align ?? "left"}
            onChange={(align) => props.onChange(block.id, { align: align === "left" ? undefined : align } as BlockPatch, "align")}
            options={[
              { value: "left", label: t("Left") },
              { value: "center", label: t("Center") },
              { value: "right", label: t("Right") },
            ]}
          />
        </Group>
      )}
      {/* A question (the Apple panel): what is less used folds away under More options: its text style, writing direction and position */}
      {isQuestion(block) && !props.inBox ? (
        <>
          {/* (folded each time a question is selected: `key` starts it anew, `forget` keeps it from remembering it was opened) */}
          <Group key={props.selectKey ?? block.id} fold="more-options" forget title={t("More options")}>
            <BlockFontControls b={block} meta={props.meta} onChange={(patch, field) => props.onChange(block.id, patch, field)} />
            <Field group label={t("Writing direction")}>
              <DirectionSwitch block={block} onChange={(dir) => props.onChange(block.id, { dir }, "dir")} />
            </Field>
            <BlockPosition behind={!!block.behind} onChange={(behind) => props.onOrder(block.id, behind ? "back" : "front")} />
          </Group>
        </>
      ) : (
        <>
        {/* An Arabic question or title on an exam in French (or a French one on an Arabic exam). Auto = the exam's direction. */}
        {WRITTEN.includes(block.type) && (
          <Group title={t("Writing direction")}>
            <DirectionSwitch block={block} onChange={(dir) => props.onChange(block.id, { dir }, "dir")} />
          </Group>
        )}
        {/* (the text style is changed more often than the position: it comes first) */}
        {hasFontControls(block) && <BlockFontControls b={block} meta={props.meta} onChange={(patch, field) => props.onChange(block.id, patch, field)} />}
        {/* (not for a block in a text box's text: it is drawn with its box) */}
        {block.type !== "header" && block.type !== "mark" && block.type !== "rule" && !props.inBox && (
          <Group label={t("Position")}>
            <BlockPosition behind={!!block.behind} onChange={(behind) => props.onOrder(block.id, behind ? "back" : "front")} />
          </Group>
        )}
        </>
      )}
      </div>
    </div>
  );
}

// The writing directions of a block: the exam's own, or by the language they are written in, as in Exam language (right to left is Arabic,
// with its words: صحيح / خطأ, أ ب ج, ن).
const dirOptions = (t: (k: string) => string): { value: "auto" | "rtl" | "ltr"; label: string }[] => [
  { value: "auto", label: t("Auto") },
  { value: "rtl", label: "العربية" },
  { value: "ltr", label: "Français" },
];

function DirectionSwitch({ block, onChange }: { block: Block; onChange: (dir: "rtl" | "ltr" | undefined) => void }) {
  const t = useT();
  return <Segmented value={block.dir ?? "auto"} onChange={(dir) => onChange(dir === "auto" ? undefined : dir)} options={dirOptions(t)} />;
}

// The blocks that are written, so can be written right to left or left to right (a writing direction of their own).
const WRITTEN: Block["type"][] = ["mcq", "truefalse", "blank", "open", "match", "order", "classify", "text", "textbox", "table", "image"];

// An icon button of the panel header (Save to library, Duplicate, Delete).
function HeaderButton({ label, danger, disabled, onClick, children }: { label: string; danger?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick} className={`${danger ? `${iconBtn} hover:bg-red-50! hover:text-red-700!` : iconBtn} disabled:pointer-events-none disabled:opacity-35`}>
      {children}
    </button>
  );
}

