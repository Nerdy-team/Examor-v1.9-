import { dividerHeight } from "./divider";
import { RULE_HEIGHT, markHeight } from "./sheet/marks";
import { fontStack } from "./fonts";
import { headerDesign } from "./headerDesigns";
import { ACCENT_TEXT, FILLED, decorAccent, shownHeadingText, twoDigits, type TitleAuto } from "./headingDesigns";
import { headerGrowth } from "@/app/_components/canvas/blocks/headerParts";
import { isRtl, optionLabel, words } from "./i18n";
import { BOXED_LOOKS, mcqLook, mcqOptionText } from "./mcqLooks";
import { chainLetter, orderLook } from "./orderLooks";
import { matchLook, matchSides, rightLetter } from "./match";
import { BANK_LOOKS, classifyLook, classifyWords } from "./classifyLooks";
import { LIST_GAP, listMarkers } from "./lists";
import { linesHeight, measureText, runFont, wrapRich, type Piece, type RichLine, type TextFont } from "./measure";
import { parseRich, plainText, replaceBlanks, serializeRich, splitParagraphs, type Run } from "./richText";
import { docParagraphs, textboxDoc, type DocParagraph } from "./textboxDoc";
import { INDENT_PX, MAX_INDENT } from "./tiptap-indent";
import { fixOrder, shuffled } from "./shuffle";
import { scaleOf, unscaled } from "./scale";
import { shapesBounds } from "./shapes/geometry";
import { shownText, tableSheet } from "./table/display";
import { TABLE_HEADER_FILL, cellLook, fixedScale, hEdgeLook, hEdgeShown, isCovered, isPlainTable, mergeAt, tableMirrored, vEdgeLook, vEdgeShown, type CellLook, type TableLine } from "./table/model";
import type {
  BlankBlock,
  Block,
  ClassifyBlock,
  ExamDoc,
  ExamMeta,
  HeaderStyle,
  HeadingDecor,
  LegacyHeaderStyle,
  ImageBlock,
  Lang,
  MatchBlock,
  McqBlock,
  McqLook,
  OpenBlock,
  OrderBlock,
  PartNumbering,
  QuestionBlock,
  ParagraphAlign,
  BlockFont,
  TableBlock,
  TextBlock,
  TextboxBlock,
  TextboxSizing,
  TextStyle,
  TrueFalseBlock,
} from "./types";

// Shared sizes for drawing blocks (page pixels).
export const PAD = 10;
export const GAP = 8;
export const DEFAULT_SIZE = 14; // question text
export const ANSWER_LINE = 28; // spacing of dotted answer lines (at the default size)
export const CHOICE_W = 150; // "□ Vrai  □ Faux" column
export const TABLE_MIN_ROW = 28;
export const INK = "#111827";
export const ANSWER_COLOR = "#15803d"; // correction-sheet green
export { DEFAULT_ACCENT } from "./headingDesigns";

export const TEXT_STYLES: Record<TextStyle, { size: number; line: number; bold: boolean }> = {
  title: { size: 20, line: 28, bold: true },
  heading: { size: 16, line: 23, bold: true },
  body: { size: 14, line: 20, bold: false },
};

// The height of an exam header: its design's (headerDesigns.ts), or an earlier style's.
export const headerHeight = (style: HeaderStyle) => headerDesign(style)?.height ?? HEADER_HEIGHT[style as LegacyHeaderStyle] ?? HEADER_HEIGHT.classic;

export const HEADER_HEIGHT: Record<LegacyHeaderStyle, number> = {
  classic: 150,
  modern: 136,
  minimal: 112,
  banner: 140,
  elegant: 134,
  official: 172,
  split: 136,
  compact: 78,
  evaluation: 176,
  playful: 140,
  cards: 128,
  accentbar: 126,
  bookmark: 124,
  gradient: 126,
  geometric: 132,
  chips: 124,
  editorial: 128,
  framed: 140,
  infogrid: 150,
  duotone: 128,
  monogram: 128,
  ticket: 130,
  floating: 132,
  algerian: 184,
};

// A font + its line height.
export interface Spec {
  font: TextFont;
  line: number;
}

// The fonts of one block: from the block itself, else from the exam settings.
export interface Fonts {
  lang: Lang;
  rtl: boolean;
  title: Spec;
  body: Spec;
  answer: Spec; // model answers on the correction sheet
  keyColor: string;
  hidePoints: boolean;
}

// `f`: the block's formatting (Home → Formatting): italic, underline, strikethrough and line spacing.
const spec = (family: string, size: number, bold: boolean, color: string, ratio: number, f?: BlockFont): Spec => ({
  font: { family, size, bold, italic: !!f?.italic, underline: !!f?.underline, strike: !!f?.strike, color },
  line: Math.round(size * ratio * (f?.lineHeight ?? 1)),
});

// The texts a block is written in (its statement, its options, its items…), to tell their language.
function writtenTexts(b: Block): string[] {
  const out: string[] = [];
  const add = (v: unknown) => typeof v === "string" && v && out.push(v);
  const r = b as unknown as Record<string, unknown>;
  for (const k of ["text", "content", "context", "caption"]) add(r[k]);
  for (const k of ["options", "items"]) if (Array.isArray(r[k])) (r[k] as unknown[]).forEach(add);
  if (b.type === "truefalse") b.statements.forEach((s) => add(s.text));
  if (b.type === "match") {
    const s = matchSides(b);
    [...s.left, ...s.right].forEach(add);
  }
  return out;
}
const ARABIC = /[؀-ۿ]/g;
const LATIN = /[a-zà-ÿ]/gi;
const typedLangs = new WeakMap<Block, Lang>();
/** The language of what is typed in a block: Arabic when most of its letters are Arabic (else French) */
function typedLang(b: Block): Lang {
  let lang = typedLangs.get(b);
  if (!lang) {
    const text = writtenTexts(b).map((s) => plainText(s)).join(" ");
    lang = (text.match(ARABIC)?.length ?? 0) > (text.match(LATIN)?.length ?? 0) ? "ar" : "fr";
    typedLangs.set(b, lang);
  }
  return lang;
}

// The language an exam is written in: on an exam left in French, Arabic when most of the letters typed in its questions and texts are
// Arabic (its headers and footers are then Arabic too, pageChrome.ts). Nothing typed yet: the exam's.
const writtenLangs = new WeakMap<Block[], Lang>();
export function writtenLang(doc: { meta: ExamMeta; blocks: Block[] }): Lang {
  if (doc.meta.lang !== "fr") return doc.meta.lang;
  let lang = writtenLangs.get(doc.blocks);
  if (!lang) {
    let arabic = 0;
    let latin = 0;
    for (const b of doc.blocks) {
      if (b.meta?.role) continue; // (not the header and footer themselves)
      const text = writtenTexts(b).map((s) => plainText(s)).join(" ");
      arabic += text.match(ARABIC)?.length ?? 0;
      latin += text.match(LATIN)?.length ?? 0;
    }
    lang = arabic > latin ? "ar" : "fr";
    writtenLangs.set(doc.blocks, lang);
  }
  return lang;
}

// The language a block is written in: its writing direction (Properties) when it has one, a header's own language, else the exam's.
// On "Auto", a block typed in Arabic on an exam in French is written in Arabic (right to left, صحيح / خطأ, أ ب ج). (Not the other way
// round: a question of an Arabic exam that is only a formula, "f(x) = 2x + 1", stays Arabic.)
export function blockLang(b: Block, meta: ExamMeta): Lang {
  if (b.type === "header") return b.lang ?? meta.lang;
  if (b.dir) return b.dir === "rtl" ? "ar" : "fr";
  return meta.lang === "fr" ? typedLang(b) : meta.lang;
}
// The exam settings as one block sees them (its language: blockLang).
export function blockMeta(b: Block, meta: ExamMeta): ExamMeta {
  const lang = blockLang(b, meta);
  return lang === meta.lang ? meta : { ...meta, lang };
}

export function blockFonts(b: Block, meta: ExamMeta): Fonts {
  const lang = blockLang(b, meta);
  const family = fontStack(b.font?.family || meta.fontFamily);
  const size = b.font?.size ?? meta.fontSize ?? DEFAULT_SIZE;
  const color = b.font?.color ?? INK;
  const keyColor = meta.answerColor ?? ANSWER_COLOR;
  const answerSize = meta.answerSize ?? size;
  return {
    lang,
    rtl: isRtl(lang),
    title: spec(family, size + 1, b.font?.bold ?? true, color, 21 / 15, b.font),
    body: spec(family, size, b.font?.bold ?? false, color, 20 / 14, b.font),
    answer: { ...spec(family, answerSize, false, keyColor, 2), line: answerLine(answerSize) },
    keyColor,
    hidePoints: !!meta.hidePoints,
  };
}

// Spacing of the dotted lines: grows when the answers are written bigger.
export const answerLine = (size: number) => Math.max(ANSWER_LINE, Math.round(size * 1.7));

// A wrapped piece of text placed at `y`.
export interface TextBox {
  lines: RichLine[];
  y: number;
  height: number;
}

function box(text: string, width: number, s: Spec, y: number): TextBox {
  const lines = wrapRich(text, Math.max(20, width), s.font, s.line);
  return { lines, y, height: linesHeight(lines) };
}

const pointsText = (points: number, F: Fonts) => (points > 0 && !F.hidePoints ? ` ${words(F.lang).pts(points)}` : "");

// "3. Question text (2 pts)"
export function questionTitle(b: QuestionBlock, n: number, F: Fonts): string {
  return `${n}. ${b.text}${pointsText(b.points, F)}`;
}

const inner = (b: Block) => b.layout.width - PAD * 2;

// A titled question (QuestionBase.boxStyle): the band round its question line keeps as much room under the words as above them, and
// the same room again above what follows the band. Its title takes that room, so every question lays out the rest below it.
const TITLED_EXTRA = PAD * 2 - GAP;
function questionBox(b: QuestionBlock, n: number, F: Fonts): TextBox {
  const t = box(questionTitle(b, n, F), inner(b), F.title, PAD);
  return b.boxStyle === "titled" ? { ...t, height: t.height + TITLED_EXTRA } : t;
}

/** The height of a titled question's band (null for a question without it). */
export function questionBand(b: QuestionBlock, n: number, meta: ExamMeta): number | null {
  if (b.boxStyle !== "titled") return null;
  const F = blockFonts(b, meta);
  return PAD + box(questionTitle(b, n, F), inner(b), F.title, PAD).height + PAD;
}

// x of a box placed `x` px from the start side of the block (mirrored in Arabic).
const startX = (b: Block, F: Fonts, x: number, width: number) => (F.rtl ? b.layout.width - x - width : x);

// A text box placed at x (block coordinates).
export interface PlacedBox extends TextBox {
  x: number;
  width: number;
}

const placed = (text: string, x: number, width: number, s: Spec, y: number): PlacedBox => ({ ...box(text, width, s, y), x, width });

export const MCQ_MARK = 30; // room for the circle / box before an option
const MCQ_COL_GAP = 14;

/** An option of a multiple choice question, placed: its words, where its circle / box / brackets are (`markX`: their middle), the shape
 * round it (oval, frame, pill), the cell under it for the cross (table), and the spots a click sets the answer at (missing: its mark). */
export interface McqOption extends PlacedBox {
  markX: number;
  align?: "center";
  frame?: { x: number; y: number; width: number; height: number };
  cross?: { x: number; y: number; width: number; height: number };
  hits?: { x: number; y: number; width: number; height: number }[];
  sep?: { x: number; width: number }; // inline: the slash after it
}

const FRAME_SIDE: Partial<Record<McqLook, number>> = { oval: 22, frame: 12, pill: 16 };
const FRAME_V: Partial<Record<McqLook, number>> = { oval: 9, frame: 7, pill: 6 };
const INLINE_SEP = 26; // room of the slash between two options on one line

// Options under the question, in 1 to 4 columns (the first column is on the right in Arabic), in their look (mcqLooks.ts).
export function layoutMcq(b: McqBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const look = mcqLook(b);
  const title = questionBox(b, n, F);
  const cols = Math.max(1, Math.min(4, Math.round(b.columns ?? 1)));
  const gap = look === "table" ? 0 : MCQ_COL_GAP;
  const colW = (inner(b) - gap * (cols - 1)) / cols;
  const text = (i: number) => mcqOptionText(b, i, b.options[i], F.lang);
  let y = PAD + title.height + GAP;
  const options: McqOption[] = [];
  const rowGap = BOXED_LOOKS.includes(look) ? 10 : look === "table" ? 0 : 6;

  if (look === "inline") {
    // One after the other on a line, a slash between them; a new line when the next one does not fit.
    let x = 0;
    let lineH = 0;
    const W = inner(b);
    b.options.forEach((_, i) => {
      const one = wrapRich(text(i) || " ", NO_WRAP, F.body.font, F.body.line)[0];
      const w = Math.min(W, Math.ceil(one?.width ?? 0) + 1);
      if (x > 0 && x + w > W) {
        y += lineH + 6;
        x = 0;
        lineH = 0;
      }
      const p = placed(text(i), startX(b, F, PAD + x, w), w, F.body, y);
      lineH = Math.max(lineH, p.height);
      x += w;
      const last = i === b.options.length - 1;
      options.push({ ...p, markX: p.x + w / 2, ...(last ? {} : { sep: { x: startX(b, F, PAD + x, INLINE_SEP), width: INLINE_SEP } }) });
      x += INLINE_SEP;
    });
    if (options.length) y += lineH + 6;
    return { F, look, title, options, height: y - (options.length ? 6 : GAP) + PAD };
  }

  for (let r = 0; r * cols < b.options.length; r++) {
    const row = b.options.slice(r * cols, r * cols + cols).map((_, k): McqOption => {
      const i = r * cols + k;
      const col = startX(b, F, PAD + k * (colW + gap), colW); // left edge of the column
      const side = FRAME_SIDE[look];
      if (side !== undefined) {
        const p = placed(text(i), col + side, colW - side * 2, F.body, y + FRAME_V[look]!);
        return { ...p, markX: col + colW / 2, align: "center" };
      }
      if (look === "table") return { ...placed(text(i), col + 6, colW - 12, F.body, y + 6), markX: col + colW / 2, align: "center" };
      if (look === "circle") return { ...placed(text(i), col, colW, F.body, y), markX: col + colW / 2 };
      if (look === "xend") return { ...placed(text(i), F.rtl ? col + MCQ_MARK : col, colW - MCQ_MARK, F.body, y), markX: F.rtl ? col + 9 : col + colW - 9 };
      return { ...placed(text(i), F.rtl ? col : col + MCQ_MARK, colW - MCQ_MARK, F.body, y), markX: F.rtl ? col + colW - 9 : col + 9 };
    });
    options.push(...row);
    const textH = Math.max(...row.map((o) => o.height));
    const side = FRAME_SIDE[look];
    if (side !== undefined) {
      // All the shapes of a row as tall as the tallest; the words in the middle of theirs.
      const h = textH + FRAME_V[look]! * 2;
      row.forEach((o) => {
        const fx = o.x - side;
        const fw = o.width + side * 2;
        o.y += (textH - o.height) / 2;
        o.frame = { x: fx, y, width: fw, height: h };
        o.hits = [
          { x: fx, y, width: side, height: h },
          { x: fx + fw - side, y, width: side, height: h },
        ];
      });
      y += h + rowGap;
    } else if (look === "table") {
      // A row of cells with the options, then a row of empty cells for the cross.
      const h = textH + 12;
      const crossH = F.body.line + 12;
      row.forEach((o) => {
        const fx = o.x - 6;
        const fw = o.width + 12;
        o.y += (textH - o.height) / 2;
        o.frame = { x: fx, y, width: fw, height: h };
        o.cross = { x: fx, y: y + h, width: fw, height: crossH };
        o.hits = [o.cross];
      });
      y += h + crossH + 10;
    } else y += textH + rowGap;
  }
  return { F, look, title, options, height: y - (options.length ? (look === "table" ? 10 : rowGap) : GAP) + PAD };
}

export function layoutTrueFalse(b: TrueFalseBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const title = questionBox(b, n, F);
  let y = PAD + title.height + GAP;
  const rows = b.statements.map((s, i) => {
    const t = box(`${i + 1}) ${s.text}`, inner(b) - CHOICE_W - 10, F.body, y);
    const row = { ...t, height: Math.max(t.height, F.body.line + 2) };
    y += row.height;
    // "Correct the false statements": one line under each statement (the student doesn't know which).
    const fix = b.justify ? answerArea(s.answer ? "" : (s.fix ?? ""), 1, F.rtl ? PAD : PAD + PART_INDENT, inner(b) - PART_INDENT, y, F) : null;
    if (fix) y += fix.height;
    y += 6;
    return { ...row, fix };
  });
  return { F, title, rows, height: y - (rows.length ? 6 : GAP) + PAD };
}

// A framed box of words (word bank), mixed up the same way every time for this block.
export interface WordBank {
  text: TextBox;
  x: number;
  y: number;
  width: number;
  height: number;
  ghost?: boolean; // on screen only: the place of the words to come (an empty "sort into groups" selected)
}

export const BANK_PAD = 7;

function wordBank(words: string[], seed: string, b: Block, F: Fonts, y: number): WordBank | null {
  const clean = words.map((w) => plainText(w).trim().replace(/ +/g, " ")).filter(Boolean);
  if (!clean.length) return null;
  // Items stay whole on a line; " / " between them.
  const text = box(shuffled(clean, seed).join(" / "), inner(b) - BANK_PAD * 2 - 4, F.body, y + BANK_PAD);
  return { text, x: PAD, y, width: inner(b), height: text.height + BANK_PAD * 2 };
}

// On screen, the empty box of words of a selected "sort into groups": a ghost of the words to come (withHints).
function ghostBank(hint: string, b: Block, F: Fonts, y: number): WordBank {
  const text = box(`⁅c=#b4b9c3⁆${hint}⁅/⁆`, inner(b) - BANK_PAD * 2 - 4, F.body, y + BANK_PAD);
  return { text, x: PAD, y, width: inner(b), height: text.height + BANK_PAD * 2, ghost: true };
}

// Blanks: "[answer]" becomes "________" on the exam, "« answer »" (answer color) on the key.
export const blankAnswers = (s: string) => [...plainText(s).matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]);
export const blankExam = (s: string) => serializeRich(replaceBlanks(s, (a) => ({ text: "_".repeat(Math.max(8, a.length + 4)) })));
export const blankKey = (s: string, color: string) => serializeRich(replaceBlanks(s, (a) => ({ text: `« ${a} »`, style: { color, b: true } })));

export function layoutBlank(b: BlankBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const title = questionBox(b, n, F);
  let y = PAD + title.height + GAP;
  const bank = b.wordBank ? wordBank([...blankAnswers(b.content), ...(b.distractors ?? [])], b.id, b, F, y) : null;
  if (bank) y += bank.height + GAP + 2;
  const exam = box(blankExam(b.content), inner(b), F.body, y);
  const key = box(blankKey(b.content, F.keyColor), inner(b), F.body, y);
  // Same height in both modes, so nothing moves when switching to the key.
  return { F, title, bank, exam, key, height: y + Math.max(exam.height, key.height) + PAD };
}

// Dotted answer lines (and the model answer for the key) starting at `y`.
function answerArea(answer: string, lines: number, x: number, width: number, y: number, F: Fonts) {
  const text = box(answer, width, F.answer, y);
  const line = F.answer.line;
  const count = Math.max(lines, plainText(answer).trim() ? text.lines.length : 0);
  return { text, x, y, width, line, count, height: count * line };
}

export type AnswerArea = ReturnType<typeof answerArea>;
export const PART_INDENT = 18;

// Top of the written answer so it sits ON the dotted lines (Konva centers text in its line box,
// with the baseline ~0.38 × size below the center).
export const answerTextTop = (a: AnswerArea, size: number) => a.y + a.line / 2 - 7 - 0.38 * size;
// y of the k-th dotted line.
export const dottedLineY = (a: AnswerArea, k: number) => a.y + (k + 1) * a.line - 4;

// Numbering styles offered for sub-questions.
export const PART_NUMBERINGS: { value: PartNumbering; label: string }[] = [
  { value: "a", label: "a)" },
  { value: "i", label: "i)" },
  { value: "1", label: "1)" },
  { value: "none", label: "—" },
];

// The block's numbering style; missing or retired ones ("1a", "1.1" in older files) read as "a".
export const partNumberingOf = (b: OpenBlock): PartNumbering =>
  PART_NUMBERINGS.some((o) => o.value === b.partNumbering) ? b.partNumbering! : "a";

const roman = (n: number) => ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"][n - 1] ?? String(n);

// "a)" in French, "أ)" in Arabic — or the teacher's own name / numbering style.
export function partLabel(b: OpenBlock, i: number, lang: Lang): string {
  const own = b.parts?.[i]?.label?.trim();
  if (own) return own;
  const letter = lang === "ar" ? optionLabel(i, lang) : String.fromCharCode(97 + i);
  switch (partNumberingOf(b)) {
    case "a":
      return `${letter})`;
    case "i":
      return `${roman(i + 1)})`;
    case "1":
      return `${i + 1})`;
    case "none":
      return "";
  }
}

export function layoutOpen(b: OpenBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const title = questionBox(b, n, F);
  let y = PAD + title.height + GAP;
  // The statement (data, a short text…) under the question.
  const context = b.context && plainText(b.context).trim() ? box(b.context, inner(b), F.body, y - 2) : null;
  if (context) y = context.y + context.height + GAP;
  const main = answerArea(b.answer, b.lines, PAD, inner(b), y, F);
  y += main.height;
  // Sub-questions: label + text, then their own answer lines.
  const parts = (b.parts ?? []).map((p, i) => {
    const label = partLabel(b, i, F.lang);
    const text = box(`${label ? `${label} ` : ""}${p.text}${pointsText(p.points, F)}`, inner(b) - PART_INDENT, F.body, y + 4);
    y = text.y + text.height;
    // The indent is on the right in Arabic.
    const area = answerArea(p.answer, p.lines, F.rtl ? PAD : PAD + PART_INDENT, inner(b) - PART_INDENT, y, F);
    y += area.height;
    return { text, area };
  });
  return { F, title, context, main, parts, height: y + PAD };
}

// Squares of the "grid" answer style (about 5 mm on paper).
export const GRID_STEP = 14;

// ---- Matching: two columns, a dot after each left item and before each right item ----

export const MATCH_DOT = 4; // radius

const MATCH_BOX = 30; // the box after a left item for the letter ("box"); wider when an item has several
const MATCH_CELL = 26; // a cell of the grid of ticks ("grid")
const CARD_X = 8; // room each side of the words in their frame ("cards")
const CARD_Y = 5;

/** An item of a matching question, placed: its words, its dot (where a line starts or ends; the place a link is drawn from on screen),
 * its frame ("cards"), the box after it for the letter ("box", left items). `i`: its index in its column. */
export interface MatchItem {
  i: number;
  text: PlacedBox;
  dot: { x: number; y: number };
  frame?: Rect4;
  box?: Rect4;
}

/** What the student fills under the columns: an answer table (the left numbers, a cell under each for the letters), a grid of ticks
 * (left numbers × right letters), or the pairs on a line ("1 → ……"). `cells` / `blanks`: where the key writes, per left item. */
export interface MatchAnswer {
  table?: { heads: (Rect4 & { label: string })[]; cells: (Rect4 & { l: number })[] };
  grid?: { x: number; y: number; cell: number; cols: (Rect4 & { label: string; r: number })[]; rows: (Rect4 & { label: string; l: number })[] };
  line?: { label: { text: string; x: number; y: number; width: number }; blank: Rect4 & { l: number } }[];
}

// Two columns, the left items numbered, the right ones printed mixed up and lettered; the columns may differ in length (the shorter one in
// the middle of the longer one's height). Then, for some looks, what the student fills. _lib/match.ts: the columns and links.
export function layoutMatch(b: MatchBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const look = matchLook(b);
  const sides = matchSides(b);
  const title = questionBox(b, n, F);
  const W = inner(b);
  const line = F.body.line;
  const lined = look === "dots" || look === "cards";
  const mid = lined ? Math.max(60, Math.min(140, W * 0.24)) : 40; // room for the student's lines
  const colW = (W - mid) / 2;
  const order = fixOrder(b.order, sides.right.length);
  const several = sides.left.some((_, l) => sides.links.filter(([x]) => x === l).length > 1);
  const boxW = look === "box" ? (several ? MATCH_BOX + 22 : MATCH_BOX) : 0;
  const top = PAD + title.height + GAP + 2;
  const gap = look === "cards" ? 8 : 10;
  const inset = look === "cards" ? CARD_X : 0;
  const leftW = colW - 16 - (boxW ? boxW + 8 : 0) - inset * 2;
  const rightW = colW - 16 - inset * 2;
  const leftX = startX(b, F, PAD + inset, leftW);
  const rightX = startX(b, F, PAD + colW + mid + 16 + inset, rightW);
  const lefts = sides.left.map((v, l) => placed(`${l + 1}. ${v}`, leftX, leftW, F.body, 0));
  const rights = order.map((r, k) => placed(`${rightLetter(k)}. ${sides.right[r] ?? ""}`, rightX, rightW, F.body, 0));
  const pad = look === "cards" ? CARD_Y * 2 : 0;
  const hOf = (t: PlacedBox) => Math.max(t.height, line) + pad;
  // Rows side by side when the columns are as long; else each column on its own, the shorter one in the middle.
  const even = lefts.length === rights.length;
  const stack = (list: PlacedBox[], other: PlacedBox[]) => {
    const ys: number[] = [];
    let y = 0;
    list.forEach((t, k) => {
      ys.push(y);
      y += (even ? Math.max(hOf(t), hOf(other[k])) : hOf(t)) + gap;
    });
    return { ys, height: list.length ? y - gap : 0 };
  };
  const L1 = stack(lefts, rights);
  const R1 = stack(rights, lefts);
  const colsH = Math.max(L1.height, R1.height);
  const place = (t: PlacedBox, y: number, k: number, ys: { ys: number[]; height: number }, side: "left" | "right"): MatchItem => {
    const y0 = top + (colsH - ys.height) / 2 + y;
    const textY = y0 + pad / 2;
    const item: MatchItem = { i: side === "left" ? k : order[k], text: { ...t, y: textY }, dot: { x: 0, y: textY + line / 2 } };
    const fx = side === "left" ? startX(b, F, PAD, colW - 16 - (boxW ? boxW + 8 : 0)) : startX(b, F, PAD + colW + mid + 16, colW - 16);
    const fw = side === "left" ? colW - 16 - (boxW ? boxW + 8 : 0) : colW - 16;
    if (look === "cards") {
      item.frame = { x: fx, y: y0, width: fw, height: hOf(t) };
      item.dot.y = y0 + hOf(t) / 2;
    }
    item.dot.x = side === "left" ? (F.rtl ? b.layout.width - PAD - colW + 4 : PAD + colW - 4) : F.rtl ? b.layout.width - PAD - colW - mid - 4 : PAD + colW + mid + 4;
    if (side === "left" && boxW) {
      const bx = startX(b, F, PAD + colW - 8 - boxW, boxW);
      item.box = { x: bx, y: textY + (line - 24) / 2, width: boxW, height: 24 };
      item.dot = { x: F.rtl ? bx : bx + boxW, y: textY + line / 2 };
    }
    return item;
  };
  const left = lefts.map((t, k) => place(t, L1.ys[k], k, L1, "left"));
  const right = rights.map((t, k) => place(t, R1.ys[k], k, R1, "right"));
  let y = top + colsH;

  // What the student fills under the columns.
  const answer: MatchAnswer = {};
  if (look === "table" && left.length) {
    // the left numbers, a cell under each for the letters; on more rows when they do not fit
    y += GAP + 6;
    const cellW = Math.max(several ? 56 : 40, Math.min(70, W / left.length));
    const per = Math.max(1, Math.floor(W / cellW));
    const rowH = line + 8;
    const heads: (Rect4 & { label: string })[] = [];
    const cells: (Rect4 & { l: number })[] = [];
    left.forEach((_, l) => {
      const row = Math.floor(l / per);
      const x = startX(b, F, PAD + (l % per) * cellW, cellW);
      const ry = y + row * (rowH * 2 + 8);
      heads.push({ x, y: ry, width: cellW, height: rowH, label: String(l + 1) });
      cells.push({ x, y: ry + rowH, width: cellW, height: rowH, l });
    });
    answer.table = { heads, cells };
    y += Math.ceil(left.length / per) * (rowH * 2 + 8) - 8;
  } else if (look === "grid" && left.length && right.length) {
    // a row a left item, a column a right letter: the student ticks where they go together
    y += GAP + 6;
    const cell = MATCH_CELL;
    const cols = right.map((_, k) => ({ x: startX(b, F, PAD + (k + 1) * cell, cell), y, width: cell, height: cell, label: rightLetter(k), r: order[k] }));
    const rows = left.map((_, l) => ({ x: startX(b, F, PAD, cell), y: y + (l + 1) * cell, width: cell, height: cell, label: String(l + 1), l }));
    answer.grid = { x: startX(b, F, PAD, cell * (right.length + 1)), y, cell, cols, rows };
    y += cell * (left.length + 1);
  } else if (look === "line" && left.length) {
    // "1 → ……  2 → ……", one after the other, a new line when the next one does not fit
    y += GAP + 4;
    const blankW = several ? 64 : 44;
    const arrow = F.rtl ? "←" : "→";
    const pieces: NonNullable<MatchAnswer["line"]> = [];
    let x = 0;
    left.forEach((_, l) => {
      const text = `${l + 1} ${arrow}`;
      const lw = Math.ceil(measureText(text, F.body.font)) + 6;
      const w = lw + blankW;
      if (x > 0 && x + w > W) {
        y += line + 6;
        x = 0;
      }
      pieces.push({ label: { text, x: startX(b, F, PAD + x, lw), y, width: lw }, blank: { x: startX(b, F, PAD + x + lw, blankW), y, width: blankW, height: line, l } });
      x += w + 22;
    });
    answer.line = pieces;
    y += line;
  }
  return { F, look, title, left, right, links: sides.links, answer, height: y + PAD };
}

// ---- Ordering ----

export const RANK_BOX = 22;
const RANK_DOTS = 36; // the dotted line the rank is written on ("dots")
const CHAIN_BOX = 24; // a box of the chain of letters ("chain")
const CHAIN_ARROW = 24; // room of the arrow between two of them
const TILE_X = 9; // room each side of a word on its tile ("tiles")
const TILE_GAP = 8;

interface Rect4 {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** An item of "Put in order", placed: its words, where its rank is written (`mark`), the dotted leader to a box at the end of the row
 * ("boxEnd"), its cell ("table"), its letter ("chain"). */
export interface OrderRow {
  y: number;
  height: number;
  text: PlacedBox;
  item: number; // which item is printed on this row
  mark: Rect4;
  leader?: { x1: number; x2: number; y: number };
  frame?: Rect4;
  label?: string;
  align?: "center";
}

/** The boxes of "letters and arrows", in the right order: `key` is the letter that goes in each (the correction sheet). */
export interface OrderChain {
  boxes: (Rect4 & { key: string })[];
  arrows: { x1: number; x2: number; y: number }[];
}

/** A word of a sentence on its tile ("tiles"). */
export interface OrderTile extends Rect4 {
  text: PlacedBox;
}

// A list ranks its items (mark before or after each, a table, letters joined by arrows); a sentence shows its words mixed up, between
// slashes or on tiles, then a line to write it (the key writes it on the line). orderLooks.ts: the looks.
export function layoutOrder(b: OrderBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const look = orderLook(b);
  const title = questionBox(b, n, F);
  const order = fixOrder(b.order, b.items.length);
  const W = inner(b);
  const line = F.body.line;
  let y = PAD + title.height + GAP;
  const none = { chain: null as OrderChain | null, tiles: null as OrderTile[] | null };

  if (look === "slashes" || look === "tiles") {
    let words: TextBox | null = null;
    let tiles: OrderTile[] | null = null;
    if (look === "tiles") {
      // Each word on a tile, one after the other; a new line when the next one does not fit.
      tiles = [];
      let x = 0;
      const h = line + 8;
      for (const i of order) {
        const one = wrapRich(b.items[i] || " ", NO_WRAP, F.body.font, line)[0];
        const tw = Math.min(W - TILE_X * 2, Math.ceil(one?.width ?? 0) + 1);
        const w = tw + TILE_X * 2;
        if (x > 0 && x + w > W) {
          y += h + TILE_GAP;
          x = 0;
        }
        const tx = startX(b, F, PAD + x, w);
        tiles.push({ x: tx, y, width: w, height: h, text: placed(b.items[i] ?? "", tx + TILE_X, tw, F.body, y + 4) });
        x += w + TILE_GAP;
      }
      if (tiles.length) y += h + 6;
    } else {
      words = box(order.map((i) => b.items[i]).join("  /  "), W, F.body, y);
      y += words.height + 4;
    }
    const area = answerArea(b.items.join(" "), 1, PAD, W, y, F);
    return { F, look, title, sentence: { words, area }, rows: [] as OrderRow[], ...none, tiles, height: y + area.height + PAD };
  }

  if (look === "table") {
    // The items in the cells of a table, up to 4 a row, a row of empty cells under them for the ranks.
    const cols = Math.max(1, Math.min(4, order.length));
    const colW = W / cols;
    const rankH = line + 12;
    const rows: OrderRow[] = [];
    for (let r = 0; r * cols < order.length; r++) {
      const cells = order.slice(r * cols, r * cols + cols).map((item, k): OrderRow => {
        const col = startX(b, F, PAD + k * colW, colW);
        return { y, height: 0, text: placed(b.items[item] ?? "", col + 6, colW - 12, F.body, y + 6), item, mark: { x: col, y, width: colW, height: rankH }, align: "center" };
      });
      const textH = Math.max(line, ...cells.map((c) => c.text.height));
      const h = textH + 12;
      for (const c of cells) {
        c.text.y += (textH - c.text.height) / 2;
        c.frame = { x: c.mark.x, y, width: colW, height: h };
        c.mark = { ...c.mark, y: y + h };
        c.height = h + rankH;
      }
      rows.push(...cells);
      y += h + rankH + 10;
    }
    return { F, look, title, sentence: null, rows, ...none, height: y - (rows.length ? 10 : GAP) + PAD };
  }

  // One item a row, its mark before it (at the end of the row for "boxEnd").
  const markW = look === "dots" ? RANK_DOTS : look === "brackets" ? RANK_BOX + 6 : RANK_BOX;
  const end = look === "boxEnd";
  const textW = W - markW - 10;
  const rows = order.map((item, r): OrderRow => {
    const text = placed(b.items[item] ?? "", startX(b, F, end ? PAD : PAD + markW + 10, textW), textW, F.body, y);
    const height = Math.max(text.height, RANK_BOX + 2);
    // (at the end of the row, the box is on the item's last line, a dotted line leading to it)
    const lineY = end ? text.y + text.height - line : y;
    const mark = { x: startX(b, F, end ? PAD + W - markW : PAD, markW), y: lineY + (line - RANK_BOX) / 2, width: markW, height: RANK_BOX };
    const row: OrderRow = { y, height, text, item, mark, ...(look === "chain" ? { label: `${chainLetter(r, F.lang)})` } : {}) };
    if (end) {
      const lastW = Math.min(textW, text.lines[text.lines.length - 1]?.width ?? 0);
      const x1 = F.rtl ? text.x + textW - lastW - 6 : text.x + lastW + 6;
      const x2 = F.rtl ? mark.x + markW + 6 : mark.x - 6;
      if (Math.abs(x2 - x1) > 12) row.leader = { x1, x2, y: lineY + line / 2 + 4 };
    }
    y += height + 6;
    return row;
  });
  y -= rows.length ? 6 : GAP;

  // Letters and arrows: under the lettered items, a box for each place in the right order, an arrow between two of them.
  let chain: OrderChain | null = null;
  if (look === "chain" && rows.length) {
    y += GAP + 6;
    chain = { boxes: [], arrows: [] };
    let x = 0;
    for (let k = 0; k < rows.length; k++) {
      if (x > 0 && x + CHAIN_BOX > W) {
        y += CHAIN_BOX + 10;
        x = 0;
      } else if (k > 0) {
        const ax = startX(b, F, PAD + x - CHAIN_ARROW, CHAIN_ARROW);
        chain.arrows.push({ x1: F.rtl ? ax + CHAIN_ARROW - 5 : ax + 5, x2: F.rtl ? ax + 5 : ax + CHAIN_ARROW - 5, y: y + CHAIN_BOX / 2 });
      }
      chain.boxes.push({ x: startX(b, F, PAD + x, CHAIN_BOX), y, width: CHAIN_BOX, height: CHAIN_BOX, key: chainLetter(order.indexOf(k), F.lang) });
      x += CHAIN_BOX + CHAIN_ARROW;
    }
    y += CHAIN_BOX;
  }
  return { F, look, title, sentence: null, rows, ...none, chain, height: y + PAD };
}

// ---- Classification: a box of words, then a table with one column per category ----

/** A box of a category ("boxes"): its frame, its name band. */
export interface ClassifyBox extends Rect4 {
  headH: number;
}

/** A row of words with a line after each for the student ("numbers": a category's name, the line for the numbers of its words; "write":
 * a word, the line for its category). */
export interface ClassifyLine {
  text: PlacedBox;
  line: { x: number; y: number; width: number };
  g: number; // the category (of the row, or of the word)
}

// A box of words (or a numbered list), then in the question's look: a table with a column per category, a box per category, a table of
// ticks with a row per word, a line of numbers under each category, lines from each word to its category, or the category written after
// each word. `heads`: where each category's name is printed (edited on the page).
export function layoutClassify(b: ClassifyBlock, n: number, meta: ExamMeta) {
  const F = blockFonts(b, meta);
  const look = classifyLook(b);
  const title = questionBox(b, n, F);
  let y = PAD + title.height + GAP;
  const W = inner(b);
  const line = F.body.line;
  const bold: Spec = { ...F.body, font: { ...F.body.font, bold: true } };
  const cols = Math.max(1, b.groups.length);
  const words = classifyWords(b);
  const out = {
    F,
    look,
    title,
    bank: null as WordBank | null,
    heads: [] as PlacedBox[],
    headAlign: "center" as "center" | undefined,
    table: null as { y: number; colX: number[]; colW: number; headH: number; rowH: number; rowCount: number; height: number } | null,
    boxes: null as { list: ClassifyBox[]; rowH: number; rowCount: number } | null,
    tick: null as { y: number; headH: number; wordX: number; wordW: number; colX: number[]; colW: number; rows: { y: number; height: number; text: PlacedBox; g: number }[]; height: number } | null,
    lines: null as ClassifyLine[] | null,
    link: null as { words: { text: PlacedBox; dot: { x: number; y: number }; g: number }[]; dots: { x: number; y: number }[] } | null,
    tiles: null as Rect4[] | null,
  };
  if (BANK_LOOKS.includes(look)) {
    out.bank = b.hideBank ? null : (wordBank([...b.groups.flatMap((g) => g.items), ...(b.extra ?? [])], b.id, b, F, y) ?? (b.bankHint ? ghostBank(b.bankHint, b, F, y) : null));
    if (out.bank) y += out.bank.height + GAP + 2;
  }
  const rowCount = Math.max(1, ...b.groups.map((g) => g.items.length));
  const rowH = Math.max(TABLE_MIN_ROW, F.answer.line + 2);

  if (look === "table") {
    const colW = W / cols;
    out.heads = b.groups.map((g, c) => placed(g.name, startX(b, F, PAD + c * colW + 6, colW - 12), colW - 12, bold, y + 4));
    const headH = Math.max(TABLE_MIN_ROW, ...out.heads.map((h) => h.height + 8));
    const colX = b.groups.map((_, c) => startX(b, F, PAD + c * colW, colW));
    out.table = { y, colX, colW, headH, rowH, rowCount, height: headH + rowCount * rowH };
    y += out.table.height;
  } else if (look === "boxes") {
    // a box per category side by side: its name on a band, lines to write its words
    const gap = 12;
    const boxW = (W - gap * (cols - 1)) / cols;
    out.heads = b.groups.map((g, c) => placed(g.name, startX(b, F, PAD + c * (boxW + gap) + 8, boxW - 16), boxW - 16, bold, y + 6));
    const headH = Math.max(TABLE_MIN_ROW, ...out.heads.map((h) => h.height + 12));
    const rows = Math.max(2, rowCount);
    const list = b.groups.map((_, c) => ({ x: startX(b, F, PAD + c * (boxW + gap), boxW), y, width: boxW, height: headH + rows * rowH + 4, headH }));
    out.boxes = { list, rowH, rowCount: rows };
    y += headH + rows * rowH + 4;
  } else if (look === "tick") {
    // a row per word, a column per category: the student ticks the category of each word
    const wordW = Math.max(120, Math.min(W * 0.42, W - cols * 60));
    const colW = (W - wordW) / cols;
    out.heads = b.groups.map((g, c) => placed(g.name, startX(b, F, PAD + wordW + c * colW + 4, colW - 8), colW - 8, bold, y + 4));
    const headH = Math.max(TABLE_MIN_ROW, ...out.heads.map((h) => h.height + 8));
    let ry = y + headH;
    const rows = (words.length ? words : [{ text: "", g: -1 }]).map((w, k) => {
      const text = placed(w.text ? `${k + 1}. ${w.text}` : "", startX(b, F, PAD + 8, wordW - 16), wordW - 16, F.body, ry + 4);
      const height = Math.max(TABLE_MIN_ROW - 2, text.height + 8);
      const row = { y: ry, height, text, g: w.g };
      ry += height;
      return row;
    });
    out.tick = { y, headH, wordX: startX(b, F, PAD, wordW), wordW, colX: b.groups.map((_, c) => startX(b, F, PAD + wordW + c * colW, colW)), colW, rows, height: ry - y };
    y = ry;
  } else if (look === "numbers") {
    // the words numbered in a box, then each category with a line for the numbers of its words
    if (words.length) {
      const text = box(words.map((w, k) => `${k + 1}. ${w.text}`).join("     "), W - BANK_PAD * 2 - 4, F.body, y + BANK_PAD);
      out.bank = { text, x: PAD, y, width: W, height: text.height + BANK_PAD * 2 };
      y += out.bank.height + GAP + 4;
    }
    const nameW = Math.min(W * 0.4, Math.max(60, ...b.groups.map((g) => Math.ceil(measureText(`${plainText(g.name)} :`, bold.font)) + 4)));
    out.headAlign = undefined;
    out.lines = b.groups.map((g, c) => {
      const text = placed(g.name, startX(b, F, PAD, nameW), nameW, bold, y);
      const row = { text, line: { x: startX(b, F, PAD + nameW + 10, W - nameW - 10), y: y + text.height - 5, width: W - nameW - 10 }, g: c };
      y += Math.max(text.height, line) + 10;
      return row;
    });
    out.heads = out.lines.map((l) => l.text);
    y -= 10;
  } else if (look === "link") {
    // the words in a column, the categories in another (in the middle of its height): the student joins each word to its category
    const mid = Math.max(60, Math.min(140, W * 0.24));
    const colW = (W - mid) / 2;
    const items = words.map((w) => placed(w.text, startX(b, F, PAD, colW - 16), colW - 16, F.body, 0));
    const cats = b.groups.map((g) => placed(g.name, startX(b, F, PAD + colW + mid + 16, colW - 16), colW - 16, bold, 0));
    const gap = 10;
    const hOf = (t: PlacedBox) => Math.max(t.height, line);
    const total = (list: PlacedBox[]) => list.reduce((s, t) => s + hOf(t) + gap, 0) - (list.length ? gap : 0);
    const H = Math.max(total(items), total(cats));
    const stack = (list: PlacedBox[]) => {
      let yy = y + (H - total(list)) / 2;
      return list.map((t) => {
        const p = { ...t, y: yy };
        yy += hOf(t) + gap;
        return p;
      });
    };
    const ws = stack(items);
    out.heads = stack(cats);
    out.headAlign = undefined;
    const leftDot = F.rtl ? b.layout.width - PAD - colW + 4 : PAD + colW - 4;
    const rightDot = F.rtl ? b.layout.width - PAD - colW - mid - 4 : PAD + colW + mid + 4;
    out.link = { words: ws.map((t, k) => ({ text: t, dot: { x: leftDot, y: t.y + line / 2 }, g: words[k].g })), dots: out.heads.map((t) => ({ x: rightDot, y: t.y + line / 2 })) };
    y += H;
  } else {
    // "write": the categories on tiles, then each word with a line for its category, in two columns
    let x = 0;
    const tileH = line + 8;
    out.tiles = [];
    out.heads = b.groups.map((g) => {
      const one = wrapRich(g.name || " ", NO_WRAP, bold.font, line)[0];
      const tw = Math.min(W - 20, Math.ceil(one?.width ?? 0) + 1);
      const w = tw + 20;
      if (x > 0 && x + w > W) {
        y += tileH + 8;
        x = 0;
      }
      const tx = startX(b, F, PAD + x, w);
      out.tiles!.push({ x: tx, y, width: w, height: tileH });
      x += w + 10;
      return placed(g.name, tx + 10, tw, bold, y + 4);
    });
    if (out.tiles.length) y += tileH + GAP + 4;
    const colW = (W - 20) / 2;
    const wordW = colW * 0.6;
    let ry = y;
    out.lines = words.map((w, k) => {
      const c = k % 2;
      if (c === 0 && k > 0) ry += line + 10;
      const x0 = PAD + c * (colW + 20);
      // (the line starts just after the word, and goes to the end of its column)
      const one = wrapRich(`${w.text} ${F.rtl ? "←" : "→"}`, NO_WRAP, F.body.font, line)[0];
      const tw = Math.min(wordW, Math.ceil(one?.width ?? 0) + 1);
      const text = placed(`${w.text} ${F.rtl ? "←" : "→"}`, startX(b, F, x0, tw), tw, F.body, ry);
      return { text, line: { x: startX(b, F, x0 + tw + 6, colW - tw - 6), y: ry + line - 5, width: colW - tw - 6 }, g: w.g };
    });
    if (words.length) ry += line;
    y = ry;
  }
  return { ...out, height: y + PAD };
}

// ---- Text blocks (titles, headings, paragraphs) and their decorations ----

export function textSpec(b: TextBlock, meta: ExamMeta): Spec {
  const s = TEXT_STYLES[b.style];
  const scale = (meta.fontSize ?? DEFAULT_SIZE) / DEFAULT_SIZE;
  const size = b.font?.size ?? Math.round(s.size * scale);
  const decor = b.decor ?? "plain";
  // White text on filled decorations, the accent color on the designs that write in it, unless the teacher picked a color.
  const color = b.font?.color ?? (FILLED.includes(decor) ? "#ffffff" : ACCENT_TEXT.includes(decor) ? decorAccent(b) : INK);
  return spec(fontStack(b.font?.family || meta.fontFamily), size, b.font?.bold ?? s.bold, color, s.line / s.size, b.font);
}

export const TEXTBOX_PAD = 8; // room between a text box's edge and its text (TextboxBlock.padding)
export const TEXTBOX_MAX_PAD = 40;

// The text of a text box: the block's formatting, else the exam's body text.
export function textboxSpec(b: TextboxBlock, meta: ExamMeta): Spec {
  const size = b.font?.size ?? meta.fontSize ?? DEFAULT_SIZE;
  return spec(fontStack(b.font?.family || meta.fontFamily), size, b.font?.bold ?? false, b.font?.color ?? INK, 20 / 14, b.font);
}

// Room between a text box's edge and its text (kept small enough to leave the text some width).
// (A narrow box keeps some room for its text; an auto-width box grows around its margin instead.)
export const textboxPad = (b: TextboxBlock) =>
  Math.max(0, Math.min(b.padding ?? TEXTBOX_PAD, TEXTBOX_MAX_PAD, b.sizing === "auto-width" ? Infinity : (b.layout.width - 20) / 2));

// The writing direction of a text or text box: its own, else the exam's.
export const blockRtl = (b: { dir?: "ltr" | "rtl" } | Block, meta: ExamMeta) => (b.dir ? b.dir === "rtl" : isRtl("type" in b ? blockLang(b, meta) : meta.lang));

// The marker of a list item as a line of its own (a piece of text in the font the item starts with), placed
// where it is drawn: `x` / `width` and `y` (the top of the first line of the item), in the block's own coordinates.
export interface ListMarker {
  line: RichLine;
  x: number;
  y: number;
  width: number;
}

// The line of a marker: the marker text in the font the item starts with (size, face, color), not underlined or highlighted.
function markerLine(text: string, runs: Run[], base: TextFont, first: RichLine | undefined): RichLine {
  const start = runs.find((r) => r.text.length > 0);
  const f = start ? runFont(start.style, base) : base;
  const font: TextFont = { ...f, size: f.script ? (f.scriptBase ?? f.size) : f.size, underline: false, strike: false, highlight: undefined, script: undefined, scriptBase: undefined };
  const width = measureText(text, font);
  const piece: Piece = { text, x: 0, width, font };
  return { pieces: [piece], width, height: first?.height ?? font.size, size: first?.size ?? font.size };
}

// The room a list item keeps in front of its text for the marker (a wider marker makes its own room).
const markerGap = (line: RichLine | null) => (line ? Math.max(LIST_GAP, Math.ceil(line.width) + 6) : 0);

// What is drawn behind a paragraph: its shading and the lines of its border, in the block's own coordinates.
export interface ParagraphBox {
  x: number;
  y: number;
  width: number;
  height: number;
  shading?: string;
  border?: string;
  borderColor?: string;
}

// A paragraph of a text box, wrapped: `y` is from the top of the text, `x` / `width` its own (indented
// from the start side).
export interface TextboxParagraph {
  lines: RichLine[];
  x: number;
  y: number;
  width: number;
  align?: ParagraphAlign;
  rtl: boolean;
  marker?: ListMarker;
  box?: ParagraphBox;
  slot?: { id: string; height: number }; // no text: the room of a block placed here (textboxSlots.ts)
}

const BOX_PAD = 3; // how far a shading or a border goes beyond the text (px)

// A text box: its paragraphs (textboxDoc.ts) wrapped inside the box, each with its own alignment, direction,
// spacing, list marker and shading (else the box's), the text placed at the top / middle / bottom. The box is
// as tall as it was made, or taller when the text needs it; with an automatic size (`sizing`) it is just as tall as its text, and
// as wide as its longest line for "auto-width". `hint`: drawn instead while the box is empty (styled paragraphs).
// A titled box (titledBox.ts) has its first paragraph in bold on a band (`band`: the band's height), and room for a line under it.
export function layoutTextbox(b: TextboxBlock, meta: ExamMeta, hint?: string | string[]) {
  if (b.sizing !== "auto-width") return layoutTextboxIn(b, meta, Math.max(20, b.layout.width - textboxPad(b) * 2), hint);
  // As wide as the longest line: laid out with no limit first, then in that width (so the alignments and the right-to-left lines fit it).
  const natural = layoutTextboxIn(b, meta, NO_WRAP, hint).natural;
  return layoutTextboxIn(b, meta, Math.max(MIN_AUTO_WIDTH, Math.ceil(natural) + 1), hint);
}

const NO_WRAP = 100_000;
const MIN_AUTO_WIDTH = 8; // an empty auto-width box keeps room for the cursor

/** The size a text box takes from its text (`sizing`), where it differs from the one stored in its layout; null when it has none. */
export function textboxFit(b: TextboxBlock, meta: ExamMeta): { width?: number; height?: number } | null {
  if (!b.sizing || b.sizing === "fixed") return null;
  // (a box drawn shrunk, scale.ts, fits its text at its own size)
  const k = scaleOf(b);
  const L = layoutTextbox(unscaled(b), meta);
  const width = Math.round(L.width + L.x * 2) * k;
  const height = Math.round(L.height) * k;
  const differs = (a: number, z: number) => (k === 1 ? a !== z : Math.abs(a - z) > 0.01);
  const fit: { width?: number; height?: number } = {};
  if (b.sizing === "auto-width" && differs(width, b.layout.width)) fit.width = width;
  if (differs(height, b.layout.height)) fit.height = height;
  return fit.width === undefined && fit.height === undefined ? null : fit;
}

/** The document with every auto-sized text box at the size of its text (the same document when none has to change). */
export function fitTextboxes(d: ExamDoc): ExamDoc {
  let changed = false;
  const blocks = d.blocks.map((b) => {
    if (b.type !== "textbox") return b;
    const fit = textboxFit(b, d.meta);
    if (!fit) return b;
    changed = true;
    return { ...b, layout: { ...b.layout, ...fit } };
  });
  return changed ? { ...d, blocks } : d;
}

// What a drag of the box's edge does to its automatic size, as in Figma: a new height makes it "fixed", a new width makes an
// "auto-width" box "auto-height" (the text wraps in the width given).
export function sizingAfterResize(b: TextboxBlock, meta: ExamMeta, size: { width?: number; height?: number }): TextboxSizing | undefined {
  if (!b.sizing || b.sizing === "fixed") return b.sizing;
  if (size.height !== undefined && Math.abs(size.height - layoutTextbox(unscaled(b), meta).height * scaleOf(b)) > 1) return "fixed";
  if (b.sizing === "auto-width" && size.width !== undefined && Math.abs(size.width - b.layout.width) > 1) return "auto-height";
  return b.sizing;
}

function layoutTextboxIn(b: TextboxBlock, meta: ExamMeta, width: number, hint?: string | string[]) {
  const s = textboxSpec(b, meta);
  const pad = textboxPad(b);
  const boxRtl = blockRtl(b, meta);
  const empty: DocParagraph = { runs: [], indent: 0, spaceBefore: 0, spaceAfter: 0 };
  const source: DocParagraph[] = hint ? [hint].flat().map((h) => ({ ...empty, runs: parseRich(h) })) : docParagraphs(textboxDoc(b));
  const titled = b.look === "titled";
  // (the question of a titled box is in bold)
  const items = (source.length ? source : [empty]).map((p, i) => (titled && i === 0 ? { ...p, runs: p.runs.map((r) => ({ ...r, style: { ...r.style, b: true } })) } : p));
  const rtls = items.map((p) => (p.dir ? p.dir === "rtl" : boxRtl));
  const markers = listMarkers(items.map((p, i) => ({ list: p.list, level: p.indent, arabic: rtls[i] })));
  let top = 0;
  let natural = 0; // the width the longest line takes, with its indent and list marker
  const paragraphs: TextboxParagraph[] = items.map((p, i) => {
    const rtl = rtls[i];
    // A block placed in the text: its room, the full width of the text.
    if (p.slot) {
      const room: TextboxParagraph = { lines: [], x: pad, y: top, width, rtl, slot: { id: p.slot.id, height: p.slot.h } };
      top += p.slot.h;
      return room;
    }
    // Indented from the start side, keeping some room for the text.
    const indent = Math.min(Math.min(p.indent, MAX_INDENT) * INDENT_PX, Math.max(0, width - 20));
    top += p.spaceBefore;
    // The marker of a list item, then the room it takes before the text.
    const markerText = markers[i];
    const probe = markerText ? markerLine(markerText, p.runs, s.font, undefined) : null;
    const gap = Math.min(markerGap(probe), Math.max(0, width - indent - 20));
    // An empty paragraph is an empty line. Its own line spacing replaces the box's.
    const line = p.lineHeight ? Math.round(s.font.size * (20 / 14) * p.lineHeight) : s.line;
    const textWidth = width - indent - gap;
    const lines = wrapRich(serializeRich(p.runs) || " ", textWidth, s.font, line);
    natural = Math.max(natural, indent + gap + Math.max(0, ...lines.map((l) => l.width)));
    const out: TextboxParagraph = { lines, x: pad + (rtl ? 0 : indent + gap), y: top, width: textWidth, align: p.align ?? b.align, rtl };
    if (markerText) {
      const placed = markerLine(markerText, p.runs, s.font, lines[0]);
      out.marker = { line: placed, x: rtl ? pad + width - indent - placed.width : pad + indent, y: top, width: placed.width };
    }
    const h = linesHeight(lines);
    if (p.shading || p.border) {
      out.box = {
        x: Math.max(0, pad + (rtl ? 0 : indent) - BOX_PAD),
        y: top - 1,
        width: width - indent + BOX_PAD * 2,
        height: h + 2,
        ...(p.shading ? { shading: p.shading } : {}),
        ...(p.border ? { border: p.border, ...(p.borderColor ? { borderColor: p.borderColor } : {}) } : {}),
      };
    }
    top += h + p.spaceAfter;
    return out;
  });
  // A titled box: the band round its first paragraph (as much room above and under it as at the edge of the box), then that room again
  // above the context, which keeps a line at least.
  let band: number | undefined;
  if (titled) {
    // (where the first paragraph ends, with the room after it)
    const firstEnd = paragraphs.length > 1 ? paragraphs[1].y - (items[1].slot ? 0 : items[1].spaceBefore) : top;
    band = pad + firstEnd + pad;
    for (const p of paragraphs.slice(1)) {
      p.y += pad * 2;
      if (p.marker) p.marker.y += pad * 2;
      if (p.box) p.box.y += pad * 2;
    }
    top = Math.max(top + pad * 2, firstEnd + pad * 2 + s.line);
  }
  const content = Math.max(top, s.line);
  // An automatic size has no room under the text; a fixed one keeps the height it was given.
  const height = b.sizing === "auto-width" || b.sizing === "auto-height" ? content + pad * 2 : Math.max(b.layout.height, content + pad * 2);
  const free = height - content - pad * 2;
  const y = pad + (titled ? 0 : b.valign === "middle" ? free / 2 : b.valign === "bottom" ? free : 0);
  const align: ParagraphAlign | undefined = b.align;
  return { spec: s, paragraphs, x: pad, y, width, content, height, align, natural, band };
}

export interface Decoration {
  kind: HeadingDecor;
  x: number;
  y: number;
  width: number;
  height: number;
  // "numbox": the square of the number and its text; "scroll": the line from its end to the end of the block; "ornament": the second
  // ornament (the first is x, y, width, height)
  box?: { x: number; y: number; width: number; height: number; text?: string };
  rtl?: boolean;
}

// The room the designs keep around the words, scaled with the size of the text.
const decorRoom = (kind: HeadingDecor, size: number) => {
  switch (kind) {
    case "numbox":
      return { pad: 10, gap: 6, mark: Math.round(size * 2.1) };
    case "arrow":
      return { pad: 0, gap: 9, mark: Math.round(size * 0.62) };
    case "target":
      return { pad: 0, gap: 9, mark: Math.round(size * 0.82) };
    case "ornament":
      return { pad: 0, gap: 7, mark: Math.round(size * 1.45) };
    case "scroll":
      return { pad: 32, gap: 0, mark: 0 };
    case "button":
      return { pad: 12, gap: 0, mark: 0 };
    default:
      return { pad: 0, gap: 0, mark: 0 };
  }
};
const SHRINK_WRAPPED: HeadingDecor[] = ["numbox", "arrow", "target", "ornament", "scroll", "button"];

// `auto`: the number and the points the title shows (TitleAuto, from the exam); missing = room kept as for a two-digit total.
export function layoutText(b: TextBlock, meta: ExamMeta, auto?: TitleAuto) {
  const rtl = blockRtl(b, meta);
  const s = textSpec(b, meta);
  const w = b.layout.width;
  const W = inner(b);
  const kind = b.decor ?? "plain";
  const align: ParagraphAlign | undefined = b.align ?? (b.style === "title" ? "center" : undefined);
  let x = PAD;
  let width = W;
  let y = PAD / 2;
  let deco: Decoration | null = null;
  let extra = PAD; // room under the text
  const room = decorRoom(kind, s.font.size);
  // The words of a title: stretched by some designs, followed by its points when it shows them.
  const shown = b.style === "body" ? b.text : shownHeadingText(b, meta.lang, meta.hidePoints, auto);

  switch (kind) {
    case "bar":
      width = W - 14;
      x = rtl ? PAD : PAD + 14;
      y = PAD / 2 + 2;
      extra = PAD + 4;
      break;
    case "band":
    case "boxed":
      x = PAD + 6;
      width = W - 12;
      y = 8;
      extra = 8;
      break;
    case "pill":
      x = PAD + 14;
      width = W - 28;
      y = 7;
      extra = 7;
      break;
    case "underline":
      extra = PAD + 6;
      break;
    case "thinline":
      extra = PAD + 3;
      break;
    case "numbox":
      width = W - room.pad * 2 - room.gap - room.mark;
      y = 7;
      extra = 7;
      break;
    case "arrow":
    case "target":
      width = W - room.mark - room.gap;
      break;
    case "ornament":
      width = W - (room.mark + room.gap) * 2;
      break;
    case "scroll":
      width = W - room.pad * 2 - 24;
      y = 11;
      extra = 11;
      break;
    case "button":
      width = W - room.pad * 2;
      y = 6;
      extra = 6;
      break;
  }
  // Indented from the start side (Home → Paragraph), and in front of the text of a list the room for its markers.
  const indent = Math.min(Math.max(0, Math.min(b.indent ?? 0, MAX_INDENT)) * INDENT_PX, Math.max(0, width - 40));
  const markers: ListMarker[] = [];
  let text: TextBox;
  const items = b.list ? splitParagraphs(b.text) : null;
  if (items && b.list) {
    // Every line is an item: its text is wrapped on its own, all with the same room for the markers.
    const labels = listMarkers(items.map(() => ({ list: b.list, level: 0, arabic: rtl })));
    const gap = Math.min(Math.max(...items.map((p, i) => markerGap(markerLine(labels[i] as string, parseRich(p), s.font, undefined)))), Math.max(0, width - indent - 40));
    const textW = width - indent - gap;
    const lines: RichLine[] = [];
    let top = y;
    items.forEach((p, i) => {
      const own = wrapRich(p || " ", textW, s.font, s.line);
      const placed = markerLine(labels[i] as string, parseRich(p), s.font, own[0]);
      markers.push({ line: placed, x: rtl ? x + width - indent - placed.width : x + indent, y: top, width: placed.width });
      lines.push(...own);
      top += linesHeight(own);
    });
    text = { lines, y, height: linesHeight(lines) };
    if (!rtl) x += indent + gap;
    width = textW;
  } else {
    if (indent && !rtl) x += indent;
    width -= indent;
    text = box(shown, width, s, y);
  }
  const textW = Math.max(0, ...text.lines.map((l) => l.width));
  // The designs drawn around the words alone: the words, then what goes before / after them, placed as one row (at the start, or
  // in the middle of a centered title).
  if (SHRINK_WRAPPED.includes(kind) && !items) {
    const lead = kind === "arrow" || kind === "target" || kind === "ornament" ? room.mark + room.gap : 0;
    const trail = kind === "numbox" ? room.gap + room.mark : kind === "ornament" ? room.gap + room.mark : 0;
    const wordsW = Math.ceil(textW) + room.pad * 2;
    const rowW = Math.min(W, lead + wordsW + trail);
    const end = align === "right" || (rtl && align !== "left" && align !== "center");
    const rowX = align === "center" ? (w - rowW) / 2 : end ? w - PAD - rowW : PAD;
    // (from the start of the row in reading order: mirrored in Arabic)
    const at = (from: number, size: number) => (rtl ? rowX + rowW - from - size : rowX + from);
    const wordsX = at(lead, wordsW);
    x = wordsX + room.pad;
    width = Math.max(1, wordsW - room.pad * 2);
    const firstH = text.lines[0]?.height ?? s.line;
    switch (kind) {
      case "numbox": {
        const h = text.height + 14;
        deco = { kind, x: wordsX, y: 0, width: wordsW, height: h, box: { x: at(lead + wordsW + room.gap, room.mark), y: 0, width: room.mark, height: h, text: twoDigits(auto?.number ?? 1, meta.lang) } };
        break;
      }
      case "arrow":
      case "target": {
        const size = room.mark;
        deco = { kind, x: at(0, size), y: y + (firstH - size) / 2, width: size, height: size, rtl };
        break;
      }
      case "ornament": {
        const size = room.mark;
        const oy = y + (firstH - size * 0.7) / 2;
        deco = { kind, x: at(0, size), y: oy, width: size, height: size * 0.7, rtl, box: { x: at(lead + wordsW + room.gap, size), y: oy, width: size, height: size * 0.7 } };
        break;
      }
      case "scroll": {
        const h = text.height + 18;
        const sx = at(0, wordsW);
        // the line from the end of the scroll to the end of the block
        const lineFrom = rtl ? PAD : sx + wordsW;
        const lineTo = rtl ? sx : w - PAD;
        deco = { kind, x: sx, y: 2, width: wordsW, height: h, rtl, box: { x: lineFrom, y: 2 + h / 2, width: Math.max(0, lineTo - lineFrom), height: 0 } };
        break;
      }
      case "button":
        deco = { kind, x: wordsX, y: 0, width: wordsW, height: text.height + 12 };
        break;
    }
  }

  switch (kind) {
    case "thinline": {
      const uw = Math.min(W, textW);
      const ux = align === "center" ? (w - uw) / 2 : rtl ? w - PAD - uw : PAD;
      deco = { kind, x: ux, y: y + text.height + 1, width: uw, height: 1.2 };
      break;
    }
    case "underline": {
      const uw = Math.min(W, textW);
      const ux = align === "center" ? (w - uw) / 2 : rtl ? w - PAD - uw : PAD;
      deco = { kind, x: ux, y: y + text.height + 2, width: uw, height: 3 };
      break;
    }
    case "bar":
      deco = { kind, x: rtl ? w - PAD - 4 : PAD, y: y, width: 4, height: text.height };
      break;
    case "band":
    case "boxed":
      deco = { kind, x: 0, y: 0, width: w, height: text.height + 16 };
      break;
    case "pill": {
      const pw = Math.min(W, textW + 28);
      const px = align === "center" ? (w - pw) / 2 : rtl ? w - PAD - pw : PAD;
      deco = { kind, x: px, y: 0, width: pw, height: text.height + 14 };
      break;
    }
    case "rule": {
      // A line after the (first line of the) text, to the end of the block.
      const first = text.lines[0]?.width ?? 0;
      const midY = y + (text.lines[0]?.height ?? s.line) / 2;
      const gap = 12;
      deco =
        align === "center"
          ? { kind, x: PAD, y: midY, width: W, height: first } // drawn on both sides of the text
          : { kind, x: rtl ? PAD : PAD + first + gap, y: midY, width: Math.max(0, W - first - gap), height: 0 };
      break;
    }
  }
  // A shading or a border round the text (not under a decoration of its own).
  const around =
    kind === "plain" && (b.shading || b.border)
      ? {
          x: Math.max(0, (rtl ? PAD : PAD + indent) - BOX_PAD),
          y: text.y - 3,
          width: W - indent + BOX_PAD * 2,
          height: text.height + 6,
          ...(b.shading ? { shading: b.shading } : {}),
          ...(b.border ? { border: b.border, ...(b.borderColor ? { borderColor: b.borderColor } : {}) } : {}),
        }
      : null;
  return { spec: s, text, x, width, align, deco, rtl, markers, box: around satisfies ParagraphBox | null, height: y + text.height + extra };
}

export const TABLE_MIN_COL = 24;

// Width of each column in px (the teacher can drag the lines; missing = equal columns).
export function tableColumnWidths(b: TableBlock): number[] {
  const cols = Math.max(1, b.cells[0]?.length ?? 1);
  const w = b.layout.width;
  const shares = b.colWidths?.length === cols ? b.colWidths : null;
  const sum = shares ? shares.reduce((s, v) => s + v, 0) : 0;
  return Array.from({ length: cols }, (_, c) => (shares && sum > 0 ? (shares[c] / sum) * w : w / cols));
}

// One cell of a laid-out table (a merged cell is one box): where it is, its text, how it is drawn. `fill` and `align` are only
// set where the table asks for them.
export interface TableCellBox {
  r: number;
  c: number;
  x: number;
  y: number;
  w: number;
  h: number;
  text: TextBox;
  /** Top of the text, in block coordinates */
  textY: number;
  spec: Spec;
  align?: "left" | "center" | "right";
  fill?: string;
  /**
   * Sideways text (90: read from the top down, 270: from the bottom up). The text is then laid out in the cell turned: its lines are
   * `h - 12` long, and `textY` is how far its first line is from the cell's side where the lines start (the left for 270, the right for 90).
   */
  rot?: 90 | 270;
}

export interface TableLayout {
  F: Fonts;
  colX: number[];
  colW: number[];
  rows: { y: number; height: number; cells: TextBox[]; bold: boolean }[];
  height: number;
  /** Every cell (a merged one once), for drawing and for typing in */
  cellBoxes: TableCellBox[];
  /** Whether the table has any of the extras (merges, looks, borders, formulas): a plain one is drawn the way tables always were */
  ext: boolean;
  /** The first column is on the right (an Arabic exam, or a table flipped in a French one): the text keeps the exam's direction */
  mirror: boolean;
  /** With extras: the lines to draw, as [x1, y1, x2, y2] */
  lines: [number, number, number, number][];
  /** …and the lines that have a look of their own (width, dashes, color) */
  styled: { pts: [number, number, number, number]; look: TableLine }[];
}

// In Arabic the first column is on the right.
export function layoutTable(b: TableBlock, meta: ExamMeta): TableLayout {
  const F = blockFonts(b, meta);
  const mirror = tableMirrored(b, F.rtl);
  const w = b.layout.width;
  const colW = tableColumnWidths(b);
  let acc = 0;
  const colX = colW.map((cw) => {
    const x = mirror ? w - acc - cw : acc;
    acc += cw;
    return x;
  });
  if (!isPlainTable(b)) return layoutTableExt(b, F, mirror, colW, colX);
  const boldBody: Spec = { ...F.body, font: { ...F.body.font, bold: true } };
  let y = 0;
  const cellBoxes: TableCellBox[] = [];
  const rows = b.cells.map((row, r) => {
    const bold = b.header && r === 0;
    const spec = bold ? boldBody : F.body;
    const cells = row.map((c, k) => box(c, (colW[k] ?? colW[0]) - 12, spec, 0));
    const h = Math.max(TABLE_MIN_ROW, b.rowHeights?.[r] ?? 0, ...cells.map((c) => c.height + 8));
    const out = { y, height: h, cells, bold };
    cells.forEach((text, c) => cellBoxes.push({ r, c, x: colX[c], y, w: colW[c], h, text, textY: y + (h - text.height) / 2, spec, align: bold ? "center" : undefined }));
    y += h;
    return out;
  });
  return { F, colX, colW, rows, height: y, cellBoxes, ext: false, mirror, lines: [], styled: [] };
}

export { TABLE_HEADER_FILL };

// A table with merged cells, cell looks, borders, banding or formulas.
function layoutTableExt(b: TableBlock, F: Fonts, mirror: boolean, colW: number[], colX: number[]): TableLayout {
  const w = b.layout.width;
  const rowsN = b.cells.length;
  const colsN = colW.length;
  const sheet = tableSheet(b);
  const body = F.body.font;

  // the text of every cell that is not under a merged cell
  type Item = { r: number; c: number; rs: number; cs: number; x: number; w: number; spec: Spec; text: TextBox; look: CellLook };
  const items: Item[] = [];
  const logical: TextBox[][] = b.cells.map((row) => row.map(() => ({ lines: [], y: 0, height: 0 })));
  for (let r = 0; r < rowsN; r++)
    for (let c = 0; c < colsN; c++) {
      if (isCovered(b, r, c)) continue;
      const m = mergeAt(b, r, c);
      const rs = m?.rs ?? 1;
      const cs = Math.min(m?.cs ?? 1, colsN - c);
      const span = Array.from({ length: cs }, (_, k) => c + k);
      const width = span.reduce((s, k) => s + colW[k], 0);
      const x = Math.min(...span.map((k) => colX[k]));
      const look = cellLook(b, r, c);
      const size = look.size ?? body.size;
      const font = { ...body, family: look.family ? fontStack(look.family) : body.family, size, bold: look.bold ?? body.bold, italic: look.italic ?? body.italic, color: look.color ?? body.color };
      const spec: Spec = { font, line: size === body.size ? F.body.line : Math.round(size * (20 / 14)) };
      // sideways: the lines run along the cell's height (wrapped at the height the rows were given, if any)
      const given = look.rot ? Array.from({ length: rs }, (_, k) => b.rowHeights?.[r + k] ?? 0).reduce((s, v) => s + v, 0) : 0;
      const text = box(shownText(b, sheet, r, c, F.lang), look.rot ? (given > 24 ? given - 12 : 4000) : width - 12, spec, 0);
      logical[r][c] = text;
      items.push({ r, c, rs, cs, x, w: width, spec, text, look });
    }

  // heights: a row fits its single-row cells; a merged cell over several rows asks the last of them for what it lacks
  const heights = Array.from({ length: rowsN }, (_, r) => Math.max(TABLE_MIN_ROW, b.rowHeights?.[r] ?? 0));
  // (sideways text needs its longest line, not its lines, in height)
  const needOf = (it: Item) => (it.look.rot ? Math.max(0, ...it.text.lines.map((l) => l.width)) + 12 : it.text.height + 8);
  for (const it of items) if (it.rs === 1) heights[it.r] = Math.max(heights[it.r], needOf(it));
  for (const it of items) {
    if (it.rs <= 1) continue;
    const have = heights.slice(it.r, it.r + it.rs).reduce((s, v) => s + v, 0);
    const need = needOf(it);
    if (need > have) heights[Math.min(it.r + it.rs, rowsN) - 1] += need - have;
  }
  let y = 0;
  const ys = heights.map((h) => {
    const top = y;
    y += h;
    return top;
  });
  const height = y;
  const rows = heights.map((h, r) => ({ y: ys[r], height: h, cells: logical[r], bold: b.header && r === 0 }));

  const cellBoxes: TableCellBox[] = items.map((it) => {
    const top = ys[it.r];
    const h = heights.slice(it.r, it.r + it.rs).reduce((s, v) => s + v, 0);
    const valign = it.look.valign;
    if (it.look.rot) {
      // turned: "top" is the side the lines start from, the text runs along the height
      const across = valign === "top" ? 4 : valign === "bottom" ? it.w - it.text.height - 4 : (it.w - it.text.height) / 2;
      return { r: it.r, c: it.c, x: it.x, y: top, w: it.w, h, text: it.text, textY: across, spec: it.spec, align: it.look.align, fill: it.look.fill, rot: it.look.rot };
    }
    const textY = valign === "top" ? top + 4 : valign === "bottom" ? top + h - it.text.height - 4 : top + (h - it.text.height) / 2;
    return { r: it.r, c: it.c, x: it.x, y: top, w: it.w, h, text: it.text, textY, spec: it.spec, align: it.look.align, fill: it.look.fill };
  });

  // the lines: every edge of the grid that is drawn, except inside a merged cell
  const lines: TableLayout["lines"] = [];
  const styled: TableLayout["styled"] = [];
  const push = (pts: [number, number, number, number], look: TableLine | undefined) => (look ? styled.push({ pts, look }) : lines.push(pts));
  for (let i = 0; i <= rowsN; i++)
    for (let c = 0; c < colsN; c++) {
      if (!hEdgeShown(b, rowsN, i, c)) continue;
      const above = i > 0 ? mergeAt(b, i - 1, c) : undefined;
      if (i > 0 && i < rowsN && above && above === mergeAt(b, i, c)) continue;
      const yy = i === rowsN ? height : ys[i];
      push([colX[c], yy, colX[c] + colW[c], yy], hEdgeLook(b, i, c));
    }
  for (let j = 0; j <= colsN; j++)
    for (let r = 0; r < rowsN; r++) {
      if (!vEdgeShown(b, colsN, j, r)) continue;
      const before = j > 0 ? mergeAt(b, r, j - 1) : undefined;
      if (j > 0 && j < colsN && before && before === mergeAt(b, r, j)) continue;
      const x = mirror ? (j === 0 ? w : colX[j - 1]) : j === colsN ? w : colX[j];
      push([x, ys[r], x, ys[r] + heights[r]], vEdgeLook(b, j, r));
    }
  return { F, colX, colW, rows, height, cellBoxes, ext: true, mirror, lines, styled };
}

/**
 * How a table is laid out and drawn. A fixed one (shapes or pictures over it, see isFixedTable) is laid out at the width they were put
 * in and drawn scaled to the block's width, like a picture: `block` is what to lay out, `k` the scale to draw it at. Any other table is
 * laid out at the block's own width (k = 1).
 */
export function tableFrame(b: TableBlock): { block: TableBlock; k: number } {
  const k = fixedScale(b, b.layout.width);
  return k === 1 || !b.base ? { block: b, k: 1 } : { block: { ...b, layout: { ...b.layout, width: b.base } }, k };
}

// A table is as high as its rows, or lower if a shape drawn over it goes below them (a fixed one: as high as it is drawn, scaled).
export function tableHeight(b: TableBlock, meta: ExamMeta): number {
  const { block, k } = tableFrame(b);
  const rows = layoutTable(block, meta).height;
  const shapes = shapesBounds(block.shapes);
  return (shapes ? Math.max(rows, Math.ceil(shapes.maxY)) : rows) * k;
}

// ---- Picture caption: a description printed under an image ----

export const CAPTION_GAP = 6; // room between the picture and its caption
export const CAPTION_COLOR = "#374151";
export const CAPTION_MIN_SIZE = 8;
export const CAPTION_MAX_SIZE = 40;

// Size of a caption that keeps the default: a bit smaller than the exam's text.
export const defaultCaptionSize = (meta: ExamMeta) => Math.max(9, (meta.fontSize ?? DEFAULT_SIZE) - 2);

// The caption's wrapped lines, under the picture (block coordinates); null when the image has none.
export function layoutImageCaption(b: ImageBlock, meta: ExamMeta): (PlacedBox & { align: "left" | "center" | "right" }) | null {
  if (!b.caption || !plainText(b.caption).trim()) return null;
  const c = b.captionStyle ?? {};
  const size = c.size ?? defaultCaptionSize(meta);
  const s = spec(fontStack(c.family || meta.fontFamily), size, c.bold ?? false, c.color ?? CAPTION_COLOR, 20 / 14, {
    italic: c.italic ?? true,
    underline: c.underline,
  });
  return { ...placed(b.caption, 0, b.layout.width, s, b.layout.height + CAPTION_GAP), align: c.align ?? "center" };
}

// The picture and its caption.
export function imageHeight(b: ImageBlock, meta: ExamMeta): number {
  const c = layoutImageCaption(b, meta);
  return c ? c.y + c.height : b.layout.height;
}

// Height of any block (used for stacking, snapping and thumbnails).
// `auto`: what a Task title shows by itself (its number, its points: TitleAuto).
export function blockHeight(b: Block, n: number, meta: ExamMeta, auto?: TitleAuto): number {
  // (a block drawn shrunk, scale.ts: its own height, shrunk)
  if (b.layout.scale !== undefined && scaleOf(b) !== 1) return blockHeight(unscaled(b), n, meta, auto) * scaleOf(b);
  switch (b.type) {
    case "mcq":
      return layoutMcq(b, n, meta).height;
    case "truefalse":
      return layoutTrueFalse(b, n, meta).height;
    case "blank":
      return layoutBlank(b, n, meta).height;
    case "open":
      return layoutOpen(b, n, meta).height;
    case "match":
      return layoutMatch(b, n, meta).height;
    case "order":
      return layoutOrder(b, n, meta).height;
    case "classify":
      return layoutClassify(b, n, meta).height;
    case "text":
      return layoutText(b, meta, auto).height;
    case "textbox":
      return layoutTextbox(b, meta).height;
    case "table":
      return tableHeight(b, meta);
    case "header":
      // (taller when its texts are made bigger)
      return headerHeight(b.style) + headerGrowth(b, meta);
    case "divider":
      return dividerHeight(b);
    case "mark":
      return markHeight(b, meta.fontSize);
    case "rule":
      return RULE_HEIGHT;
    case "image":
      return imageHeight(b, meta);
    case "equation":
    case "graph":
    case "shape":
      return b.layout.height;
  }
}
