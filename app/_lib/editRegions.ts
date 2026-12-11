// Which parts of a block can be typed in directly on the page, and where they are.
// Used by the canvas (double-click / text tool) and by the inline text box.

import {
  BANK_PAD,
  CHOICE_W,
  PAD,
  answerTextTop,
  layoutBlank,
  layoutClassify,
  layoutMatch,
  layoutMcq,
  layoutOpen,
  layoutOrder,
  layoutTable,
  layoutText,
  layoutTextbox,
  layoutTrueFalse,
  blockMeta,
  type AnswerArea,
  type PlacedBox,
  type Spec,
} from "./blockLayout";
import { headerRegions } from "@/app/_components/canvas/blocks/headerParts";
import { toggleMcq } from "./blocks";
import { matchSides, setItem } from "./match";
import { BANK_LOOKS } from "./classifyLooks";
import { bankPatch, bankText, bankWords, reconcileBank, splitBank } from "./classifyBank";
import { chromeTextField } from "./onboarding/headerFooterLibrary";
import { isRtl } from "./i18n";
import { cellLook, isFixedTable } from "./table/model";
import { DEFAULT_FONT_SIZE, DEFAULT_TEXT_COLOR, LINE_HEIGHT, SHAPE_FONT, isLine, isPicture, textRect } from "./shapes";
import { fontStack } from "./fonts";
import type { Block, ExamMeta, HeaderFields, OpenPart, ViewMode } from "./types";
import type { BlockPatch } from "./useExam";

export type EditField =
  | { kind: "text" } // question text, or the text of a text block
  | { kind: "option"; i: number }
  | { kind: "statement"; i: number }
  | { kind: "fix"; i: number } // corrected statement (true / false, correction sheet)
  | { kind: "content" } // fill-in-the-blank sentence
  | { kind: "context" } // statement under an open question
  | { kind: "answer" } // model answer of an open question
  | { kind: "part"; i: number } // sub-question text
  | { kind: "partAnswer"; i: number }
  | { kind: "left"; i: number } // matching: left item of pair i
  | { kind: "right"; i: number } // matching: right item of pair i
  | { kind: "item"; i: number } // ordering: item i (in the right order)
  | { kind: "group"; i: number } // classification: name of category i
  | { kind: "bank" } // classification: the box of words, "pomme / chou / poire"
  | { kind: "cell"; r: number; c: number }
  | { kind: "header"; keys: string[]; sep: string }; // exam header: one or more of its fields, joined by `sep`

// A rectangle (block coordinates) + how its text looks.
export interface EditRegion {
  field: EditField;
  x: number;
  y: number;
  width: number;
  height: number;
  spec: Spec;
  answer?: boolean; // a model answer (correction sheet)
  multiline: boolean; // Enter = new line (otherwise Enter = done)
  align?: "left" | "right" | "center" | "justify";
  hit?: { x: number; y: number; width: number; height: number }; // where a click types here (missing = the text itself)
  turn?: { x: number; y: number; rot: 90 | 270 }; // sideways text: x, y, width are in the cell turned about this corner (see TableCellBox.rot)
  bare?: boolean; // typed with no frame and see-through, right where the text is drawn (a table cell: the page leaves its text out meanwhile)
}

// A spot you click to set the correct answer (MCQ circle, True/False box).
export interface ClickTarget {
  x: number;
  y: number;
  width: number;
  height: number;
  patch: BlockPatch;
}

export const fieldKey = (f: EditField) => JSON.stringify(f);

const TEXTBOX_EDGE = 5; // band along a text box's edge that drags it instead of typing

// The model answer is typed on the dotted lines, only on the correction sheet.
const answerRegion = (field: EditField, a: AnswerArea, spec: Spec): EditRegion => {
  const y = answerTextTop(a, spec.font.size);
  return { field, x: a.x, y, width: a.width, height: Math.max(a.y + a.height - y, a.line), spec: { ...spec, line: a.line }, answer: true, multiline: true };
};

const boxRegion = (field: EditField, p: PlacedBox, spec: Spec, align?: EditRegion["align"]): EditRegion => ({
  field,
  x: p.x,
  y: p.y,
  width: p.width,
  height: p.height,
  spec,
  multiline: false,
  align,
});

export function editRegions(b: Block, n: number, examMeta: ExamMeta, mode: ViewMode = "exam"): EditRegion[] {
  const meta = blockMeta(b, examMeta);
  const w = b.layout.width;
  const rtl = isRtl(meta.lang);
  const key = mode === "key";
  const title = (t: { y: number; height: number }, spec: Spec): EditRegion => ({
    field: { kind: "text" },
    x: PAD,
    y: t.y,
    width: w - PAD * 2,
    height: t.height,
    spec,
    multiline: false,
  });

  switch (b.type) {
    case "mcq": {
      const L = layoutMcq(b, n, meta);
      return [title(L.title, L.F.title), ...L.options.map((o, i) => boxRegion({ kind: "option", i }, o, L.F.body, o.align))];
    }
    case "truefalse": {
      const L = layoutTrueFalse(b, n, meta);
      const out: EditRegion[] = [title(L.title, L.F.title)];
      L.rows.forEach((r, i) => {
        out.push({
          field: { kind: "statement", i },
          x: rtl ? PAD + CHOICE_W + 10 : PAD,
          y: r.y,
          width: w - PAD * 2 - CHOICE_W - 10,
          height: r.height,
          spec: L.F.body,
          multiline: false,
        });
        // The correction of a false statement is typed on its line, on the correction sheet.
        if (key && r.fix && !b.statements[i]?.answer) out.push(answerRegion({ kind: "fix", i }, r.fix, L.F.answer));
      });
      return out;
    }
    case "blank": {
      const L = layoutBlank(b, n, meta);
      return [title(L.title, L.F.title), { field: { kind: "content" }, x: PAD, y: L.exam.y, width: w - PAD * 2, height: Math.max(L.exam.height, L.key.height), spec: L.F.body, multiline: true }];
    }
    case "open": {
      const L = layoutOpen(b, n, meta);
      const out: EditRegion[] = [title(L.title, L.F.title)];
      if (L.context) out.push({ field: { kind: "context" }, x: PAD, y: L.context.y, width: w - PAD * 2, height: L.context.height, spec: L.F.body, multiline: true });
      if (key && L.main.count > 0) out.push(answerRegion({ kind: "answer" }, L.main, L.F.answer));
      L.parts.forEach((p, i) => {
        out.push({ field: { kind: "part", i }, x: p.area.x, y: p.text.y, width: p.area.width, height: p.text.height, spec: L.F.body, multiline: false });
        if (key && p.area.count > 0) out.push(answerRegion({ kind: "partAnswer", i }, p.area, L.F.answer));
      });
      return out;
    }
    case "match": {
      // Left items are printed in their own order; the right ones mixed up (`i`: the item printed there).
      const L = layoutMatch(b, n, meta);
      return [title(L.title, L.F.title), ...L.left.map((it) => boxRegion({ kind: "left", i: it.i }, it.text, L.F.body)), ...L.right.map((it) => boxRegion({ kind: "right", i: it.i }, it.text, L.F.body))];
    }
    case "order": {
      const L = layoutOrder(b, n, meta);
      return [title(L.title, L.F.title), ...L.rows.map((r) => boxRegion({ kind: "item", i: r.item }, r.text, L.F.body, r.align))];
    }
    case "classify": {
      const L = layoutClassify(b, n, meta);
      const bold = { ...L.F.body, font: { ...L.F.body.font, bold: true } };
      // (the box of words is typed in too: "pomme / chou / poire")
      const bank = L.bank && BANK_LOOKS.includes(L.look) ? [boxRegion({ kind: "bank" }, { ...L.bank.text, x: L.bank.x + BANK_PAD + 2, width: L.bank.width - BANK_PAD * 2 - 4 }, L.F.body, "center")] : [];
      return [title(L.title, L.F.title), ...bank, ...L.heads.map((h, i) => boxRegion({ kind: "group", i }, h, bold, L.headAlign))];
    }
    case "header":
      return headerRegions(b, meta, mode);
    case "text": {
      // A header/footer text filled in automatically (page numbers, a rule) has nothing to type.
      if (b.meta?.role && !chromeTextField(b)) return [];
      const L = layoutText(b, meta);
      return [{ field: { kind: "text" }, x: L.x, y: L.text.y, width: L.width, height: L.text.height, spec: L.spec, multiline: b.style === "body", align: L.align }];
    }
    case "textbox": {
      // A first click selects the box; a click anywhere in the selected box types in it. Its edge (a few px wide) is left for dragging it.
      const L = layoutTextbox(b, meta);
      const edge = Math.min(TEXTBOX_EDGE, b.layout.width / 4, L.height / 4);
      const hit = { x: edge, y: edge, width: b.layout.width - edge * 2, height: L.height - edge * 2 };
      return [{ field: { kind: "text" }, x: L.x, y: L.y, width: L.width, height: L.content, spec: L.spec, multiline: true, align: L.align, hit }];
    }
    case "shape": {
      // the room for its text (a line, a picture or a drawing has none); a click anywhere on the selected shape types in it
      if (isLine(b) || isPicture(b) || b.ink) return [];
      const r = textRect(b, b.layout.width, b.layout.height);
      const size = b.fontSize ?? DEFAULT_FONT_SIZE;
      const spec: Spec = {
        font: { family: b.fontFamily ? fontStack(b.fontFamily) : SHAPE_FONT, size, bold: !!b.bold, italic: !!b.italic, underline: false, color: b.textColor ?? DEFAULT_TEXT_COLOR },
        line: size * LINE_HEIGHT,
      };
      return [{ field: { kind: "text" }, x: r.x, y: r.y, width: r.w, height: r.h, spec, multiline: true, hit: { x: 0, y: 0, width: b.layout.width, height: b.layout.height } }];
    }
    case "table": {
      if (isFixedTable(b)) return []; // (fixed like a picture: its cells are typed in the Table Studio)
      // typed right where the cell's text is drawn (an empty one: one line, placed as the text would be); a click anywhere in the cell types in it
      const L = layoutTable(b, meta);
      return L.cellBoxes.map((cell) => {
        const height = Math.max(cell.text.height, cell.spec.line);
        const valign = cellLook(b, cell.r, cell.c).valign;
        const k = valign === "top" ? 0 : valign === "bottom" ? 1 : 0.5;
        const hit = { x: cell.x + 2, y: cell.y + 2, width: cell.w - 4, height: cell.h - 4 };
        if (cell.rot)
          return {
            field: { kind: "cell", r: cell.r, c: cell.c } as EditField,
            x: 6,
            y: cell.textY - (height - cell.text.height) * k,
            width: cell.h - 12,
            height,
            spec: cell.spec,
            multiline: false,
            align: cell.align,
            hit,
            turn: cell.rot === 270 ? { x: cell.x, y: cell.y + cell.h, rot: 270 as const } : { x: cell.x + cell.w, y: cell.y, rot: 90 as const },
            bare: true,
          };
        return {
          field: { kind: "cell", r: cell.r, c: cell.c } as EditField,
          x: cell.x + 6,
          y: cell.textY - (height - cell.text.height) * k,
          width: cell.w - 12,
          height,
          spec: cell.spec,
          multiline: false,
          align: cell.align,
          hit,
          bare: true,
        };
      });
    }
    default:
      return [];
  }
}

export function clickTargets(b: Block, n: number, examMeta: ExamMeta): ClickTarget[] {
  const meta = blockMeta(b, examMeta);
  const w = b.layout.width;
  const rtl = isRtl(meta.lang);
  if (b.type === "mcq") {
    const L = layoutMcq(b, n, meta);
    // (the circle / box / brackets; the ends of a shape round the words, the cell for the cross; nothing for the looks with nothing to fill)
    if (L.look === "circle" || L.look === "inline") return [];
    return L.options.flatMap((o, i) => (o.hits ?? [{ x: o.markX - 11, y: o.y, width: 22, height: L.F.body.line }]).map((h) => ({ ...h, patch: toggleMcq(b, i) })));
  }
  if (b.type === "truefalse") {
    const colX = rtl ? PAD : w - PAD - CHOICE_W;
    const half = CHOICE_W / 2;
    return layoutTrueFalse(b, n, meta).rows.flatMap((r, i) =>
      [true, false].map((value, k) => ({
        x: rtl ? colX + CHOICE_W - (k + 1) * half : colX + k * half,
        y: r.y,
        width: half,
        height: 22,
        patch: { statements: b.statements.map((s, j) => (j === i ? { ...s, answer: value } : s)) },
      })),
    );
  }
  return [];
}

export function fieldValue(b: Block, f: EditField): string {
  switch (f.kind) {
    case "text":
      return "text" in b ? (b.text ?? "") : "";
    case "option":
      return b.type === "mcq" ? (b.options[f.i] ?? "") : "";
    case "statement":
      return b.type === "truefalse" ? (b.statements[f.i]?.text ?? "") : "";
    case "fix":
      return b.type === "truefalse" ? (b.statements[f.i]?.fix ?? "") : "";
    case "content":
      return b.type === "blank" ? b.content : "";
    case "context":
      return b.type === "open" ? (b.context ?? "") : "";
    case "answer":
      return b.type === "open" ? b.answer : "";
    case "part":
      return b.type === "open" ? (b.parts?.[f.i]?.text ?? "") : "";
    case "partAnswer":
      return b.type === "open" ? (b.parts?.[f.i]?.answer ?? "") : "";
    case "left":
      return b.type === "match" ? (matchSides(b).left[f.i] ?? "") : "";
    case "right":
      return b.type === "match" ? (matchSides(b).right[f.i] ?? "") : "";
    case "item":
      return b.type === "order" ? (b.items[f.i] ?? "") : "";
    case "group":
      return b.type === "classify" ? (b.groups[f.i]?.name ?? "") : "";
    case "bank":
      return b.type === "classify" ? bankText(bankWords(b)) : "";
    case "cell":
      return b.type === "table" ? (b.cells[f.r]?.[f.c] ?? "") : "";
    case "header":
      return b.type === "header" ? f.keys.map((k) => String(b.fields[k as keyof HeaderFields] ?? "")).join(f.sep) : "";
  }
}

// Typed text of a header text back into its fields: split on the separator, the rest in the last one.
function headerFields(f: { keys: string[]; sep: string }, v: string): Record<string, string> {
  if (f.keys.length < 2) return { [f.keys[0]]: v };
  const parts = v.split(f.sep.trim()).map((s) => s.trim());
  return Object.fromEntries(f.keys.map((k, i) => [k, i < f.keys.length - 1 ? (parts[i] ?? "") : parts.slice(i).join(` ${f.sep.trim()} `)]));
}

const setPart = (parts: OpenPart[], i: number, patch: Partial<OpenPart>) => parts.map((p, k) => (k === i ? { ...p, ...patch } : p));
const setAt = <T,>(list: T[], i: number, fn: (x: T) => T) => list.map((x, k) => (k === i ? fn(x) : x));

export function fieldPatch(b: Block, f: EditField, v: string): BlockPatch {
  switch (f.kind) {
    case "text":
      return { text: v } as BlockPatch;
    case "option":
      return b.type === "mcq" ? { options: b.options.map((o, k) => (k === f.i ? v : o)) } : {};
    case "statement":
      return b.type === "truefalse" ? { statements: setAt(b.statements, f.i, (s) => ({ ...s, text: v })) } : {};
    case "fix":
      return b.type === "truefalse" ? { statements: setAt(b.statements, f.i, (s) => ({ ...s, fix: v })) } : {};
    case "content":
      return { content: v };
    case "context":
      return { context: v };
    case "answer":
      return { answer: v };
    case "part":
      return b.type === "open" ? { parts: setPart(b.parts ?? [], f.i, { text: v }) } : {};
    case "partAnswer":
      return b.type === "open" ? { parts: setPart(b.parts ?? [], f.i, { answer: v }) } : {};
    case "left":
      return b.type === "match" ? setItem(b, "left", f.i, v) : {};
    case "right":
      return b.type === "match" ? setItem(b, "right", f.i, v) : {};
    case "item":
      return b.type === "order" ? { items: setAt(b.items, f.i, () => v) } : {};
    case "group":
      return b.type === "classify" ? { groups: setAt(b.groups, f.i, (g) => ({ ...g, name: v })) } : {};
    case "bank":
      return b.type === "classify" ? bankPatch(b, reconcileBank(bankWords(b), splitBank(v))) : {};
    case "cell":
      return b.type === "table" ? { cells: b.cells.map((row, r) => (r === f.r ? row.map((c, k) => (k === f.c ? v : c)) : row)) } : {};
    case "header":
      return b.type === "header" ? { fields: { ...b.fields, ...headerFields(f, v) } } : {};
  }
}
