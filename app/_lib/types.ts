import type { JSONContent } from "@tiptap/core";
import type { MoleculeGraph } from "@/app/_lib/chemistry/types";
import type { ChartConfig } from "@/app/_lib/chart/types";
import type { CircuitConfig } from "@/app/_lib/circuit/types";
import type { ProbaConfig } from "@/app/_lib/proba/types";
import type { SheetConfig, SheetTemplate } from "@/app/_lib/sheet/model";
import type { GraphConfig } from "@/app/_lib/graph/types";
import type { ImageEdit } from "@/app/_lib/imageStudio/types";
import type { ListKind } from "@/app/_lib/lists";
import type { ShapeStyle } from "@/app/_lib/shapes/types";
import type { TableExtras } from "@/app/_lib/table/model";
import type { MoleculeBlockData } from "@/app/_molecule/model";

// Language of the exam content. "ar" = Arabic, written right-to-left.
export type Lang = "fr" | "ar";

// "exam" = the student copy, "key" = the correction sheet (answers shown).
export type ViewMode = "exam" | "key";

// One sheet of the exam.
export interface Page {
  id: string;
  margins?: PageMargins; // missing = 48px on every side
  format?: PageFormat; // missing = A4 portrait
  header?: HeaderFooterConfig; // this page's own header (Page layout → Header and footer); missing = the document's
  footer?: HeaderFooterConfig;
  border?: PageBorder; // a border around the whole page (Page layout → Page borders); missing = none
}

// A border around a page: one of the designs of pageBorder.ts, drawn in `color`, `width` px thick, `inset` px from the edge of the paper.
export interface PageBorder {
  style: string; // BorderStyle of pageBorder.ts (an unknown one is drawn as nothing)
  color: string;
  width: number;
  inset: number;
}

// A header or footer: a template of the header/footer library (onboarding/headerFooterLibrary.ts) and
// the texts typed for it (`data`, by field key; missing = the template's default text).
export interface HeaderFooterConfig {
  enabled: boolean;
  templateId: string;
  data: Record<string, string>;
}

export type PageOrientation = "portrait" | "landscape";
export type PageSizeKey = "A4" | "A3" | "A5" | "Letter" | "Legal" | "custom";

// Paper size of a page (Page layout → Page format). Sizes are portrait; "landscape" swaps them.
export interface PageFormat {
  size: PageSizeKey;
  orientation: PageOrientation;
  customWidth?: number; // mm, only with size "custom"
  customHeight?: number;
}

// Printable-area margins of a page (page pixels).
export interface PageMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

// Which pages carry a header or a footer.
// "pages" lists page numbers (1 = first page).
export type PageScope = { mode: "all" | "first" | "none" } | { mode: "pages"; pages: number[] };

// The header/footer choices made in the onboarding wizard (kept so new pages follow them).
export interface ChromeRule {
  header: PageScope;
  footer: PageScope;
  headerId?: string;
  footerId?: string;
}

// Marks a block placed by the onboarding wizard as a page header or footer.
export interface BlockMeta {
  role?: "header" | "footer";
  templateId?: string;
  field?: string; // a header/footer text block: the text of its settings it shows (HeaderFooterConfig.data key)
  slot?: string; // a block inside a text box (textboxSlots.ts): the id of that box; the box places it and sizes it
  source?: BlockSource; // a block of the correction sheet made from a block of the exam (sheet/generate.ts)
}

// The block of the exam a block of the correction sheet was made from: its answer, its copy, its marks. `part`: the sub-question of an open question.
// It is only a link (a mark is compared with the points of its question, a question that is not in the sheet yet can be added): the blocks are the
// teacher's own once they are made.
export interface BlockSource {
  id: string;
  part?: number;
  // A fingerprint of what the block was made from (the exam block's content, or the text of the answer): when the exam block no longer gives it,
  // the exam changed since (see sheet/fingerprint.ts)
  sig?: string;
  // A shape of the exam copied to the sheet: the exam block it lies on
  host?: string;
}

// Where a block sits (page pixels, relative to its own page).
// `height` is only used by blocks with a fixed size (image, equation);
// the others compute their height from their content.
export interface BlockLayout {
  pageId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  // Stacking order among the blocks of its layer (higher = drawn over). Set when the block is dragged, so the
  // last block moved stays on top — on screen and in the PDF alike. Missing = 0 (then the exam's order decides).
  z?: number;
  // Degrees, clockwise, about the top-left corner (x, y): a text box written sideways or on a slant (turn.ts). Missing = upright. Only text boxes turn.
  rotation?: number;
  // Drawn this many times its own size, as a picture is (a page of the exam shrunk into the answer column of a correction sheet, scale.ts): the
  // block is laid out at width / scale and drawn shrunk, so it looks exactly as it does in the exam, and stays a block to edit. x, y, width and
  // height are what it takes on the page. Missing = 1.
  scale?: number;
}

// Font of a whole block (missing = the exam's default font).
export interface BlockFont {
  family?: string; // one of FONT_CHOICES (see fonts.ts)
  size?: number; // main text size in px
  color?: string;
  // Home → Formatting, for the whole block (single words are styled in the text itself, see richText.ts)
  bold?: boolean; // missing = the block's own (titles bold, the rest not)
  italic?: boolean;
  underline?: boolean;
  strike?: boolean; // struck through
  lineHeight?: number; // line spacing, times the normal one (1, 1.15, 1.5, 2)
}

interface BlockBase {
  id: string;
  layout: BlockLayout;
  font?: BlockFont;
  meta?: BlockMeta; // missing in older files
  // Position (Properties): drawn in the bottom layer, under the text, tables, text boxes, shapes and pictures of its page instead of
  // over them. Missing = in front. (Before, only a picture had it.)
  behind?: boolean;
  // Writing direction (Properties): a block written the other way round than the exam (an Arabic question on an exam in French) is laid
  // out in that language: its direction, its printed words (Vrai/Faux, A B C, pts), its hints. Missing = the exam's.
  dir?: "ltr" | "rtl";
}

// ---- Questions (they have points and a correct answer) ----

// What every question has besides its content: its style (Templates → Style). "titled": its question line in bold on a band at the top
// (a light shade of `boxColor`), with a line under it, and the whole question in a frame of that colour (titledBox.ts). Missing = no frame.
interface QuestionBase extends BlockBase {
  boxStyle?: "titled";
  boxColor?: string; // missing = TITLED_COLOR
}

export interface McqBlock extends QuestionBase {
  type: "mcq";
  text: string;
  options: string[];
  correct: number; // index into `options` (one correct answer)
  points: number;
  multi?: boolean; // several correct answers: square boxes, the answers are in `corrects`
  corrects?: number[];
  columns?: number; // options side by side, 1–4 (missing = 1)
  look?: McqLook; // how the options are shown and answered (mcqLooks.ts); missing = "simple"
  numbering?: McqNumbering; // what is written before each option; missing = "letters"
}

// "simple": a circle (a box with several answers) before each option; "oval" / "frame" / "pill": each option in a shape the student
// colours; "xbox": a box before it for a cross; "xend": the box at the end of its column; "table": the options in a row of cells, with an
// empty cell under each for the cross; "circle": nothing to fill (the student circles the answer); "brackets": "( )" before it;
// "inline": on one line, between slashes (the student underlines the answer).
export type McqLook = "simple" | "oval" | "frame" | "pill" | "xbox" | "xend" | "table" | "circle" | "brackets" | "inline";
// "letters": the exam's own (A B C, أ ب ج); "upper": A B C; "lower": a b c; "number": 1 2 3; "roman": i ii iii; "bullet": •; "dash": –.
export type McqNumbering = "letters" | "upper" | "lower" | "number" | "roman" | "bullet" | "dash" | "none";

export interface TrueFalseStatement {
  text: string;
  answer: boolean;
  fix?: string; // the corrected statement, shown on the correction sheet (with `justify`)
}

export interface TrueFalseBlock extends QuestionBase {
  type: "truefalse";
  text: string;
  statements: TrueFalseStatement[];
  points: number;
  justify?: boolean; // a line under each statement to correct the false ones
}

// Fill in the blank: answers are written in [brackets] inside `content`.
export interface BlankBlock extends QuestionBase {
  type: "blank";
  text: string;
  content: string;
  points: number;
  wordBank?: boolean; // show the answers (mixed up) in a box above the text
  distractors?: string[]; // extra wrong words for the box
}

// What the student writes on: dotted lines, plain lines, squared paper, an empty frame, or nothing.
export type AnswerStyle = "dotted" | "lines" | "grid" | "box" | "none";

// Match the items of two columns. The columns may differ in length, and an item may go with several of the other column (`links`, drawn
// on the page). `order` is the order in which the right items are printed (indexes into `right`), so the matches aren't side by side.
// Older files keep `pairs` (row i's left item goes with its right item); read a block through matchSides (_lib/match.ts).
export interface MatchPair {
  left: string;
  right: string;
}

export interface MatchBlock extends QuestionBase {
  type: "match";
  text: string;
  pairs?: MatchPair[]; // older files (and presets): replaced by left / right / links on the first change
  left?: string[];
  right?: string[];
  links?: [number, number][]; // the right answers: [left index, right index]
  order: number[];
  points: number;
  look?: MatchLook; // how the student answers (Matching → Templates): missing = lines between dots
}

// The answer styles of Matching: lines between dots, items in frames, the letter in a box after each item, an answer table, a grid of
// ticks, the pairs written on a line.
export type MatchLook = "dots" | "cards" | "box" | "table" | "grid" | "line";

// Put items back in order. `items` is the right order, `order` the mixed-up printed order.
// "list": a box before each item for its rank; "sentence": mixed-up words to write as a sentence.
export interface OrderBlock extends QuestionBase {
  type: "order";
  text: string;
  items: string[];
  order: number[];
  points: number;
  style?: "list" | "sentence"; // missing = "list"
  look?: OrderLook; // how the student answers: missing = a box before each item (a list), slashes between the words (a sentence)
}

// The answer styles of "Put in order": a list ranks its items (a box before or after them, a circle, brackets, a dotted line, a table,
// letters joined by arrows); a sentence shows its words between slashes (no look) or on tiles.
export type OrderLook = "box" | "boxEnd" | "circle" | "brackets" | "dots" | "table" | "chain" | "tiles";

// Sort words into categories: the words are given in a box, the student fills a table.
export interface ClassifyGroup {
  name: string;
  items: string[];
}

export interface ClassifyBlock extends QuestionBase {
  type: "classify";
  text: string;
  groups: ClassifyGroup[];
  points: number;
  hideBank?: boolean; // don't print the box of words (the student finds them, e.g. in a text)
  bankHint?: string; // on screen only (withHints, never saved): the ghost of the empty box of words, "… / … / …"
  look?: ClassifyLook; // how the student answers (Sort into groups → Templates): missing = a table with a column per category
  extra?: string[]; // words of the box in no category (typed in the box on the page, not given a category yet: traps)
}

// The answer styles of Sort into groups: a table, a box per category, a table of ticks (a row per word), the numbers of the words under
// each category, lines from each word to its category, the category written after each word.
export type ClassifyLook = "table" | "boxes" | "tick" | "numbers" | "link" | "write";

// A sub-question of an open question: "a)", "b)"...
export interface OpenPart {
  label?: string; // own name instead of the automatic "a)" (empty = automatic)
  text: string;
  lines: number;
  answer: string;
  points: number;
}

export interface OpenBlock extends QuestionBase {
  type: "open";
  text: string;
  lines: number; // answer lines for the student
  answer: string; // model answer (correction sheet)
  points: number; // total (= sum of the parts when there are parts)
  parts?: OpenPart[]; // missing in files from older versions
  partNumbering?: PartNumbering; // missing = "a" (older files may hold the retired "1a" / "1.1", also read as "a")
  context?: string; // statement printed under the question, before the answer (data, a text, a situation…)
  answerStyle?: AnswerStyle; // missing = "dotted"
}

// How sub-questions are numbered: a) · i) · 1) · nothing.
export type PartNumbering = "a" | "i" | "1" | "none";

// ---- Content blocks ----

export type TextStyle = "title" | "heading" | "body";

// Look of a title / heading: a plain text, or a modern decoration around it.
// (numbox … thinline: the Task title templates added 2026-12, headingDesigns.ts)
export type HeadingDecor = "plain" | "underline" | "bar" | "band" | "pill" | "boxed" | "rule" | "numbox" | "arrow" | "scroll" | "target" | "ornament" | "button" | "thinline";

// Alignment of a paragraph of text.
export type ParagraphAlign = "left" | "center" | "right" | "justify";

// Paragraph formatting of a whole text block (Home → Paragraph); a text box keeps its own on each paragraph.
export interface TextParagraphFormat {
  indent?: number; // levels (24 px each) from the start side
  list?: ListKind; // every line is an item of this list
  dir?: "ltr" | "rtl"; // writing direction; missing = the exam's
  shading?: string; // background color behind the text
  border?: string; // the sides that have a line: some of "t", "b", "l", "r"
  borderColor?: string;
}

export interface TextBlock extends BlockBase, TextParagraphFormat {
  align?: ParagraphAlign; // missing = titles centered, the rest along the writing direction
  type: "text";
  text: string;
  style: TextStyle;
  decor?: HeadingDecor; // missing = "plain"
  accent?: string; // color of the decoration
  showPoints?: boolean; // a title followed by the points of the questions under it ("(06 pts)"), added up by itself
  points?: number; // the points of the exercise as the teacher typed them (only what the title shows); missing = the total of its questions
}

export interface EquationBlock extends BlockBase {
  type: "equation";
  latex: string;
  svg: string; // rendered by MathJax
  exW: number; // natural size of the svg, in "ex" units
  exH: number;
}

// A library figure drawn from settings the teacher can change (the angles of a triangle…).
// `id` names the figure in app/_lib/figures; `params` are its settings.
export type FigureValue = number | string | boolean;

export interface FigureSpec {
  id: string;
  params: Record<string, FigureValue>;
}

export interface ImageBlock extends BlockBase {
  type: "image";
  src: string; // data URL (imported image or library diagram)
  ratio: number; // width / height
  figure?: FigureSpec; // a library figure: `src` is redrawn when its settings change
  molecule?: MoleculeBlockData; // a molecule from the Molecule Studio: `src` is its drawing, redrawn on edit
  drawing?: MoleculeGraph; // a drawing made by hand in the drawing Studio: `src` is its picture, redrawn on edit
  graphStudio?: GraphConfig; // a graph paper from the Graph Studio: `src` is its picture, redrawn on edit
  circuitStudio?: CircuitConfig; // a circuit from the Circuit Studio: `src` is its picture, redrawn on edit
  chartStudio?: ChartConfig; // a chart from the Chart Studio: `src` is its picture, redrawn on edit
  srcAnswer?: string; // what the correction sheet shows instead of `src` (a chart that is blank for the students)
  probaStudio?: ProbaConfig; // probability trees and figures from the Probability Studio: `src` is their picture, redrawn on edit
  imageEdit?: ImageEdit; // a picture cropped or drawn on in the Image Studio: the picture before, the crop and the drawings (`src` is what they make)
  flip?: boolean; // drawn mirrored, its right side on the left (a ruled strip with its margin on the right, for writing in Arabic)
  // Text printed under the picture (a description, a legend, a source…), rich text. `layout.height` stays the picture's own
  // height: the caption is added below it (blockHeight).
  caption?: string;
  captionStyle?: CaptionStyle; // missing = italic, a bit smaller than the exam font, dark grey, centered
}

// The look of an image's caption (its own small toolbar in the image properties). Each missing value = the default.
export interface CaptionStyle {
  family?: string; // one of FONT_CHOICES (missing = the exam's font)
  size?: number; // px
  color?: string;
  bold?: boolean;
  italic?: boolean; // missing = true
  underline?: boolean;
  align?: "left" | "center" | "right"; // missing = "center"
}

// A table (Insert → Table, or the Table Studio). `cells` is the text of each cell, as typed (a formula as a formula); everything else about
// the look and the calculation is optional (TableExtras: merged cells, cell looks, borders, banding, formulas), so a table made before
// they existed is drawn as it was.
export interface TableBlock extends BlockBase, TableExtras {
  type: "table";
  cells: string[][];
  header: boolean; // first row in bold
  colWidths?: number[]; // share of the width of each column (missing = equal columns)
  rowHeights?: number[]; // minimum height of each row in px (0 or missing = fits the text)
}

/** What a curve of a function graph shows and how (all optional: a graph made before them is drawn as it was) */
export interface GraphCurveOptions {
  /** Its color (missing = the one of its place in the list) */
  color?: string;
  /** Not drawn (nor what belongs to it), but kept */
  hidden?: boolean;
  /** The curve of its derivative f′ too, dashed */
  derivative?: boolean;
  /** Its asymptotes (vertical, horizontal, oblique), found from its limits */
  asymptotes?: boolean;
  /** The x of the points where its tangent is drawn */
  tangents?: number[];
}

/** A straight line drawn on the graph: x = a, y = b, or y = m·x + p */
export type GraphLine = { kind: "v"; a: number; color?: string } | { kind: "h"; b: number; color?: string } | { kind: "o"; m: number; p: number; color?: string };

// A function graph drawn from formulas typed by the teacher, e.g. "x^2 - 2" (Insert → Function graph: the Function Studio).
export interface GraphBlock extends BlockBase {
  type: "graph";
  functions: string[]; // any number of curves
  /** What each curve shows, by the place of its formula in `functions` (see _lib/mathGraph.ts) */
  curves?: GraphCurveOptions[];
  /** Lines of the teacher's own (asymptotes, a limit…) */
  lines?: GraphLine[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  grid: boolean;
}

// The exam header: one of the designs of the header library (headerDesigns.ts, ids by family), or one of the earlier styles drawn by
// HeaderView (kept for older files and for "Earlier styles").
export type HeaderStyle = LegacyHeaderStyle | `classic-${string}` | `modern-${string}` | `color-${string}` | `exam-${string}`;
export type LegacyHeaderStyle =
  | "classic"
  | "modern"
  | "minimal"
  | "banner"
  | "elegant"
  | "official"
  | "split"
  | "compact"
  | "evaluation"
  | "playful"
  | "cards"
  | "accentbar"
  | "bookmark"
  | "gradient"
  | "geometric"
  | "chips"
  | "editorial"
  | "framed"
  | "infogrid"
  | "duotone"
  | "monogram"
  | "ticket"
  | "floating"
  | "algerian";

export interface HeaderFields {
  authority?: string; // top line of the official header, e.g. the ministry (missing in older files)
  republic?: string; // first line of the Algerian header ("République Algérienne…")
  directorate?: string; // Algerian header: "Direction de l'Éducation de la wilaya de …"
  district?: string; // Algerian primary school header: the inspection district ("مقاطعة : …")
  school: string;
  title: string;
  subject: string;
  level: string;
  duration: string;
  year: string;
  date?: string; // date of the exam (empty = a dotted line to fill in)
  instructions?: string; // the instructions box of some exam headers
  motto?: string; // a line above everything (e.g. the Basmala)
  outOf: number; // score is "... / outOf"
  autoOutOf?: boolean; // use the total points of the questions instead of `outOf`
}

export interface HeaderBlock extends BlockBase {
  type: "header";
  style: HeaderStyle;
  fields: HeaderFields;
  // The language of its texts when it is not the exam's (an Arabic header typed on an exam set to French): its words, its defaults and its
  // direction follow it. Missing = the exam's.
  lang?: Lang;
  accent?: string; // main color of the colored styles (missing = each style's own color)
  aligns?: Partial<Record<string, TextAlign>>; // alignment chosen for a text of the header, by field key
  textScale?: number; // the size of all its texts, words sized one by one too (1 or missing = the style's own sizes)
  // The size of one of its texts (× textScale), by the key headerParts gives it: the field it shows ("school"), or "line.<n>" for the
  // n-th text that shows none (the name line, the labels)
  sizes?: Partial<Record<string, number>>;
  // A page header spans the paper: its texts and boxes stay this far from each edge (the page margins);
  // only its bands and rules run to the edges. Missing = everything inside the block's width.
  inset?: { left: number; right: number };
  // A page header inside a page border: where the room inside the border starts (`top`, page y; its sides are the block's sides) and how
  // its top corners are cut (pageBorder.ts `borderBox`). Its bands start there and everything it draws is cut to it. Missing = the paper.
  frame?: { top: number; corner: "square" | "round" | "scoop"; r: number };
}

export type TextAlign = "left" | "center" | "right";

export type QuestionBlock = McqBlock | TrueFalseBlock | BlankBlock | OpenBlock | MatchBlock | OrderBlock | ClassifyBlock;
// A text in a box of a chosen size (Insert → Text box, drawn on the page): the text wraps inside it and can
// sit at the top, middle or bottom. The box grows when the text needs more room. Whole-box formatting:
// `font`, `align`; words and paragraphs are formatted in `content` (typed in the Tiptap editor on the page).
export interface TextboxBlock extends BlockBase {
  type: "textbox";
  content?: JSONContent; // Tiptap document (textboxDoc.ts); missing in older files: made from `text`
  text: string; // the same text as styled runs (kept up to date from `content`)
  align?: ParagraphAlign; // missing = along the writing direction
  valign?: "top" | "middle" | "bottom"; // missing = top
  dir?: "ltr" | "rtl"; // writing direction of the paragraphs that do not have their own; missing = the exam's
  background?: string; // fill color of the box, printed (missing = none)
  border?: string; // color of a line around the box, printed (missing = none)
  borderWidth?: number; // thickness of that line, px (missing = 1)
  borderStyle?: TextboxBorderStyle; // missing = solid
  corner?: "square" | "round" | "chamfer" | "scoop" | "leaf"; // the corners (boxBorder.ts); missing = rounded when there is a radius, else square
  radius?: number; // size of the corners, px; the fill and the line follow them
  sides?: string; // the sides that have the line, some of "trbl" (top, right, bottom, left); missing = all four
  padding?: number; // room between the box's edge and its text, px (missing = TEXTBOX_PAD)
  // How the box follows its text (Figma's "Resizing"): "auto-width" = as wide and as tall as the text, on one line per paragraph;
  // "auto-height" = the width it was given, as tall as the text (no empty room under it); missing = "fixed": the size it was given,
  // taller only when the text needs it.
  sizing?: TextboxSizing;
  // "titled" (Free question → Templates): the first paragraph is the question, in bold on a band at the top (a light shade of `border`),
  // with a line under it; the context is under the band (titledBox.ts). Missing = a plain box.
  look?: "titled";
}

export type TextboxSizing = "auto-width" | "auto-height" | "fixed";
export type TextboxBorderStyle = "solid" | "dashed" | "dotted" | "double" | "thick-thin" | "triple" | "shadow";

// A shape (Insert → Shapes): a line, an arrow, a box, a callout… drawn on the page in the block's box, with its own fill, outline and
// text (ShapeStyle). A line runs from one corner of the box to the opposite one, so its height can be 0.
export interface ShapeBlock extends BlockBase, ShapeStyle {
  type: "shape";
}

// A separating line between parts of the exam (Insert → Questions → Separator), in one of several looks. As wide as the block;
// its height is the line's own and the room above and below it.
export type DividerStyle = "solid" | "dashed" | "dotted" | "double" | "thick" | "thickThin" | "fade" | "dots" | "wave" | "ornament" | "label" | "scissors";

export interface DividerBlock extends BlockBase {
  type: "divider";
  style: DividerStyle;
  color?: string; // missing = dark grey
  thickness?: number; // px of the line (missing = the style's own)
  space?: number; // room above and below the line, px (missing = DIVIDER_SPACE)
  label?: string; // the text in the middle of the "label" style
}

// ---- The correction sheet (app/_lib/sheet): the stickers that carry the marks, and the lines that cut its rows ----

// A sticker of the correction sheet: a mark ("0.5"), the sign between marks ("+", "×"), the total of a row, or a few words. The marks of a row
// are read as one calculation, top to bottom (sheet/marks.ts); the total sticker shows its result.
export type MarkKind = "number" | "op" | "total" | "text";
export type MarkOp = "+" | "×" | "−";
export type MarkLook = "plain" | "circle" | "box";
// Where a total sits in its row: in the middle, at the top, at the bottom, or where it was put (free)
export type TotalPlace = "center" | "top" | "bottom" | "free";

export interface MarkBlock extends BlockBase {
  type: "mark";
  kind: MarkKind;
  value?: number; // a number: its mark (a multiple of 0.125); a total: the mark typed, when `manual`
  op?: MarkOp;
  text?: string; // kind "text"
  manual?: boolean; // a total: it shows `value` and not the result of its row
  place?: TotalPlace; // a total; missing = "center"
  look?: MarkLook; // missing = "plain"
  color?: string; // missing = black
  size?: number; // text size in px; missing = the exam's
}

// A line across the sheet that closes a row of marks (the answers of a question): the stickers between two lines make one calculation, and one total.
// "hidden": it separates the rows without being drawn.
export type RuleLine = "row" | "exercise" | "hidden";

export interface RuleBlock extends BlockBase {
  type: "rule";
  line?: RuleLine; // missing = "row"
  color?: string;
}

export type Block = QuestionBlock | TextBlock | TextboxBlock | ShapeBlock | EquationBlock | ImageBlock | TableBlock | GraphBlock | HeaderBlock | DividerBlock | MarkBlock | RuleBlock;
export type BlockType = Block["type"];

// The editable fields of any one block type, all optional (used for changes and presets).
export type BlockData = {
  [B in Block as B["type"]]: Partial<Omit<B, "id" | "layout" | "type">>;
}[BlockType];

export interface ExamMeta {
  title: string;
  lang: Lang;
  templateId: string;
  // Missing in files from older versions: the defaults are used.
  fontFamily?: string; // default font of the paper
  fontSize?: number; // default size of question text (14)
  hidePoints?: boolean; // don't print "(2 pts)" next to the questions
  fullMark?: number; // full mark when there is no exam header (20)
  accent?: string; // theme color of the paper: the exam headers are drawn in it (missing = each header design's own color)
  answerColor?: string; // correction sheet: color of the answers
  answerSize?: number; // correction sheet: size of the written answers
  chrome?: ChromeRule; // missing in older files
}

// The whole exam, as saved to disk.
export interface ExamDoc {
  // Which exam of My exams this is (myExams.ts). It goes with the exam (undo, versions, saved files), so that what is written goes to the right entry.
  // Missing in older files, which get one when they are opened.
  examId?: string;
  version: 1;
  meta: ExamMeta;
  pages: Page[];
  blocks: Block[];
  // Header and footer of every page without its own (Page.header / Page.footer). Missing in older
  // files: `meta.chrome` (the onboarding rule) is used instead, see pageChrome.ts.
  globalHeader?: HeaderFooterConfig;
  globalFooter?: HeaderFooterConfig;
  // The correction sheet: the answer key, on pages of its own (missing until it is made). The editor edits it as a document of its own
  // (sheet/part.ts: `viewOf`), where it is `sheet`.
  correction?: CorrectionDoc;
  // Only in the document the editor shows while the correction sheet is open: the settings of its paper (the saved file keeps them in `correction`).
  sheet?: SheetConfig;
}

// The correction sheet of an exam: its own pages and blocks, header and footer; the language, fonts and the rest of the settings are the exam's.
export interface CorrectionDoc {
  sheet: SheetConfig;
  pages: Page[];
  blocks: Block[];
  globalHeader?: HeaderFooterConfig;
  globalFooter?: HeaderFooterConfig;
  // What it was made from: "answers" (a row per question: its number, its model answer, its marks), "copy" (the exam with its answers and the marks
  // beside the questions) or "blank". Missing = blank.
  template?: SheetTemplate;
}
