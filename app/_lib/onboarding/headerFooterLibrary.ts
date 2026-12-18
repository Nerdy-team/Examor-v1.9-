// Reusable page chrome (headers and footers) inserted into ANY exam.
// Kept apart from templates.ts on purpose: that file holds whole starting exams.
// Every build() is pure and uses only existing block types.
import { blockHeight } from "../blockLayout";
import { createBlock, defaultHeaderFields } from "../blocks";
import { decodeStyle, isRich, parseRich, plainText, serializeRich } from "../richText";
import { mmToPx } from "../a4";
import { HEADER_DESIGNS, designDefaults, type HeaderDesign } from "../headerDesigns";
import { exampleTexts, isExampleText } from "../exampleTexts";
import type { Block, BlockFont, ExamMeta, HeaderFields, HeaderStyle, Lang, PageMargins, TextAlign, TextStyle } from "../types";
import type { HeaderFooterBuildCtx, HeaderFooterField, HeaderFooterTemplate } from "../onboardingTypes";

// Default exam settings: heights only need the language here.
const metaOf = (c: HeaderFooterBuildCtx): ExamMeta => ({ title: c.examTitle, lang: c.lang, templateId: "" });

const GAP = 10;
const contentWidth = (c: HeaderFooterBuildCtx) => c.pageSize.width - c.margins.left - c.margins.right;

// How far the texts of a page header stay from the edges of the paper: the page margins, so they line
// up with the questions, and never closer than 8 mm, where printers leave the paper blank.
const MIN_HEADER_INSET = mmToPx(8);
export const headerInset = (m: PageMargins) => ({ left: Math.max(m.left, MIN_HEADER_INSET), right: Math.max(m.right, MIN_HEADER_INSET) });
// Inside a page border that reaches `edge` px in, the header block starts at the border, so its texts are the margins counted from there.
export const headerInsetIn = (m: PageMargins, edge: number) => (edge ? { left: Math.max(m.left - edge, 12), right: Math.max(m.right - edge, 12) } : headerInset(m));

// Tag a block so the wizard can find and replace it later. `field`: the text of the settings it shows,
// so typing it on the page changes the settings (pageChrome.ts).
function tag(b: Block, role: "header" | "footer", templateId: string, field?: string): Block {
  return { ...b, meta: { role, templateId, ...(field ? { field } : {}) } };
}

// The texts of an exam header that can be typed (keys of HeaderFields).
const HEADER_FIELDS: HeaderFooterField[] = [
  { key: "title", label: "Exam title" },
  { key: "school", label: "School" },
  { key: "subject", label: "Subject" },
  { key: "level", label: "Level / class" },
  { key: "duration", label: "Duration" },
  { key: "year", label: "School year" },
  { key: "outOf", label: "Graded out of" },
];
const OFFICIAL_FIELDS: HeaderFooterField[] = [{ key: "authority", label: "Ministry / authority line" }, ...HEADER_FIELDS];
const ALGERIAN_FIELDS: HeaderFooterField[] = [
  { key: "republic", label: "Republic line" },
  { key: "authority", label: "Ministry / authority line" },
  { key: "directorate", label: "Directorate" },
  ...HEADER_FIELDS,
];

// The default texts of the Algerian exam header.
const algerianDefaults = (lang: Lang): Partial<HeaderFields> =>
  lang === "ar"
    ? {
        republic: "الجمهورية الجزائرية الديمقراطية الشعبية",
        authority: "وزارة التربية الوطنية",
        directorate: "مديرية التربية لولاية ...",
        school: "ثانوية ...",
        title: "اختبار الفصل الأول",
        level: "السنة الثالثة ثانوي",
        duration: "ساعتان",
      }
    : {
        republic: "République Algérienne Démocratique et Populaire",
        authority: "Ministère de l'Éducation Nationale",
        directorate: "Direction de l'Éducation de la wilaya de ...",
        school: "Lycée ...",
        title: "Examen du premier trimestre",
        level: "3ème année secondaire",
        duration: "2 heures",
      };
const TEXT_FIELD: HeaderFooterField[] = [{ key: "text", label: "Text" }];

// A typed text, or the default one.
const typed = (c: HeaderFooterBuildCtx, key: string, fallback: string) => c.data[key]?.trim() || fallback;

// The header fields: the defaults of the language, with the typed texts over them. Besides the texts,
// `data` holds `outOf` (a number), `autoOutOf` ("1" = the total of the questions), `accent` (a color)
// and `fontFamily` (the header's font; missing = the exam's).
function headerFields(c: HeaderFooterBuildCtx, defaults?: (lang: Lang) => Partial<HeaderFields>) {
  const base = { ...defaultHeaderFields(c.lang), ...defaults?.(c.lang) };
  const outOf = Number(c.data.outOf);
  return {
    ...base,
    ...Object.fromEntries(Object.entries(c.data).filter(([k, v]) => k in base && k !== "outOf" && v.trim())),
    outOf: Number.isFinite(outOf) && outOf >= 1 ? Math.round(outOf) : base.outOf,
    ...(c.data.autoOutOf === "1" ? { autoOutOf: true } : {}),
  };
}

// The language of the texts typed for a header (Arabic or Latin letters, the most of them): a teacher can type an Arabic header on an exam
// set to French, and the other way round. Nothing typed = the exam's.
const TEXT_KEYS = ["republic", "authority", "directorate", "district", "school", "title", "subject", "level", "duration", "motto", "instructions"];
export function typedLang(data: Record<string, string>, lang: Lang): Lang {
  let arabic = 0;
  let latin = 0;
  for (const k of TEXT_KEYS) {
    const v = data[k] ? plainText(data[k]) : "";
    arabic += (v.match(/[؀-ۿ]/g) ?? []).length;
    latin += (v.match(/[a-zà-ÿ]/gi) ?? []).length;
  }
  return arabic > latin ? "ar" : latin > arabic ? "fr" : lang;
}

// The default texts of every header, in both languages (where each template gets its own: `styled`, `designed`).
const DEFAULT_SOURCES: ((lang: Lang) => Partial<HeaderFields>)[] = [];
let defaultsByKey: Map<string, Set<string>> | undefined;
function defaultTextSets() {
  if (defaultsByKey) return defaultsByKey;
  const m = new Map<string, Set<string>>();
  for (const lang of ["fr", "ar"] as Lang[])
    for (const source of [defaultHeaderFields, ...DEFAULT_SOURCES])
      for (const [k, v] of Object.entries(source(lang))) if (typeof v === "string" && v.trim()) (m.get(k) ?? m.set(k, new Set()).get(k)!).add(v.trim());
  return (defaultsByKey = m);
}

// A header's settings without the texts that are only a default (of any language or header): a default kept as if it was typed
// would never follow the exam's language (older files and the headers of templates kept every text, the defaults included).
export function withoutDefaultTexts(data: Record<string, string>): Record<string, string> {
  const sets = defaultTextSets();
  // (a text of the example exams is kept: "1 heure" there becomes "ساعة واحدة" in Arabic, not the default "ساعتان")
  const out = Object.fromEntries(Object.entries(data).filter(([k, v]) => isExampleText(plainText(v)) || !sets.get(k)?.has(plainText(v).trim())));
  return Object.keys(out).length === Object.keys(data).length ? data : out;
}

// The exam header block, at height `y` of the printable area, from one edge of the paper to the other:
// its bands and rules reach the edges, its texts stay at the margins (`inset`).
// `data["align.<field>"]`: the alignment chosen for one of its texts.
function examHeader(given: HeaderFooterBuildCtx, style: HeaderStyle, y: number, defaults?: (lang: Lang) => Partial<HeaderFields>, own?: Lang): Block {
  // (the texts of an example exam in the exam's language: they decide the header's language below)
  const exam = { ...given, data: exampleTexts(withoutDefaultTexts(given.data), given.lang) };
  // (its words, defaults and direction follow the language of its texts; nothing typed: its own language (an Algerian header is
  // Arabic), else the exam's. An exam in Arabic always gets an Arabic header: a school name typed in Latin letters stays as typed,
  // the rest is Arabic)
  const lang = exam.lang === "ar" ? "ar" : typedLang(exam.data, own ?? exam.lang);
  const c = lang === exam.lang ? exam : { ...exam, lang };
  const accent = c.data.accent?.trim();
  const family = c.data.fontFamily?.trim();
  const aligns = Object.fromEntries(Object.entries(c.data).flatMap(([k, v]) => (k.startsWith("align.") && v ? [[k.slice(6), v as TextAlign]] : [])));
  const scale = Number(c.data.textScale);
  const sizes = Object.fromEntries(Object.entries(c.data).flatMap(([k, v]) => (k.startsWith("size.") && Number(v) > 0 && Number(v) !== 1 ? [[k.slice(5), Number(v)]] : [])));
  const b = createBlock("header", c.lang, c.pageId, { style, fields: headerFields(c, defaults), width: c.pageSize.width, ...(accent ? { accent } : {}) });
  return {
    ...b,
    ...(family ? { font: { family } } : {}),
    ...(Object.keys(aligns).length ? { aligns } : {}),
    ...(scale > 0 && scale !== 1 ? { textScale: scale } : {}),
    ...(Object.keys(sizes).length ? { sizes } : {}),
    ...(lang !== (exam.paperLang ?? exam.lang) ? { lang } : {}),
    inset: headerInset(c.margins),
    layout: { ...b.layout, x: 0, y },
  } as Block;
}

// The biggest size of the styled words of a text (0 = none).
const biggest = (text: string) => Math.max(0, ...parseRich(text).map((r) => r.style.size ?? 0));

// A text block. `align` makes it as wide as its text and puts it at that side (or the middle) of the
// printable area; without it, it is as wide as the printable area.
function textLine(c: HeaderFooterBuildCtx, text: string, style: TextStyle, y: number | "bottom", align?: TextAlign | boolean, font?: BlockFont): Block {
  const full = contentWidth(c);
  const a = align === true ? "center" : align || undefined;
  const k = Math.max(1, (font?.size ?? 13) / 13, biggest(text) / 13);
  const width = a ? Math.min(full, Math.max(80, plainText(text).length * (style === "title" ? 11 : 7.6) * k + 28)) : full;
  const created = createBlock("text", c.lang, c.pageId, { text, style, width });
  const b = font ? { ...created, font } : created;
  const h = blockHeight(b, 1, metaOf(c));
  const top = y === "bottom" ? c.pageSize.height - c.margins.bottom - h : y;
  const x = a === "center" ? c.margins.left + (full - width) / 2 : a === "right" ? c.margins.left + full - width : c.margins.left;
  return { ...b, layout: { ...b.layout, x, y: top, height: 0 } };
}

// A footer line, as set in Page layout → Header and footer or on the page: `data.align`, the font
// (`fontFamily`, `fontSize`, `color`), and for a text that is not typed (page numbers) `data.style`, the
// look of the whole line. `field`: the line's text can be typed (data[field]).
function footerLine(c: HeaderFooterBuildCtx, id: string, text: string, opts: { field?: string; center?: boolean } = {}): Block {
  const look = !opts.field && c.data.style && !isRich(text) ? decodeStyle(c.data.style) : null;
  const shown = look ? serializeRich([{ text, style: look }]) : text;
  const size = Number(c.data.fontSize);
  const font: BlockFont = {
    ...(c.data.fontFamily ? { family: c.data.fontFamily } : {}),
    ...(size > 0 ? { size } : {}),
    ...(c.data.color ? { color: c.data.color } : {}),
  };
  const align = (c.data.align as TextAlign | undefined) || (opts.center ? "center" : undefined);
  return tag(textLine(c, shown, "body", "bottom", align, Object.keys(font).length ? font : undefined), "footer", id, opts.field);
}

const rule = (c: HeaderFooterBuildCtx) => "─".repeat(Math.floor(contentWidth(c) / 8.6));

// A header made of one exam header block of `style` (`defaults`: its own default texts).
const styled = (id: string, nameKey: string, style: HeaderStyle, defaults?: (lang: Lang) => Partial<HeaderFields>, own?: Lang): HeaderFooterTemplate => (defaults && DEFAULT_SOURCES.push(defaults), {
  id,
  kind: "header",
  nameKey,
  sketch: style,
  category: "earlier",
  fields: style === "algerian" ? ALGERIAN_FIELDS : style === "official" ? OFFICIAL_FIELDS : HEADER_FIELDS,
  build: (c) => [tag(examHeader(c, style, c.margins.top, defaults, own), "header", id)],
});

// The texts of the extra fields of the designs.
const EXTRA_FIELDS: Record<string, HeaderFooterField> = {
  republic: { key: "republic", label: "Republic line" },
  authority: { key: "authority", label: "Ministry / authority line" },
  directorate: { key: "directorate", label: "Directorate" },
  district: { key: "district", label: "Inspection district" },
  date: { key: "date", label: "Exam date" },
  instructions: { key: "instructions", label: "Instructions" },
  motto: { key: "motto", label: "Top line" },
};

// A design of the header library (headerDesigns.ts). Its top lines (motto, republic, authority) come first in the panel.
const TOP: string[] = ["motto", "republic", "authority"];
const designed = (design: HeaderDesign): HeaderFooterTemplate => {
  DEFAULT_SOURCES.push((lang) => designDefaults(design.id, lang));
  const style = design.id as HeaderStyle;
  const id = `header.${design.id}`;
  const extra = design.extra ?? [];
  return {
    id,
    kind: "header",
    nameKey: design.name,
    sketch: style,
    category: design.category,
    fields: [...extra.filter((k) => TOP.includes(k)).map((k) => EXTRA_FIELDS[k]), ...HEADER_FIELDS, ...extra.filter((k) => !TOP.includes(k)).map((k) => EXTRA_FIELDS[k])],
    build: (c) => [tag(examHeader(c, style, c.margins.top, (lang) => designDefaults(design.id, lang), design.lang), "header", id)],
  };
};

// A footer of one centered line, in the exam's language. `editable`: the text can be typed instead.
const centered = (
  id: string,
  nameKey: string,
  sample: string,
  text: (c: HeaderFooterBuildCtx) => string,
  opts: { editable?: boolean; countsPages?: boolean } = {},
): HeaderFooterTemplate => ({
  id,
  kind: "footer",
  nameKey,
  sample,
  ...(opts.editable ? { fields: TEXT_FIELD } : {}),
  ...(opts.countsPages ? { countsPages: true } : {}),
  build: (c) => [opts.editable ? footerLine(c, id, typed(c, "text", text(c)), { field: "text", center: true }) : footerLine(c, id, text(c), { center: true })],
});

export const headerTemplates: HeaderFooterTemplate[] = [
  ...HEADER_DESIGNS.map(designed),
  styled("header.classic-school", "Classic school header", "classic"),
  styled("header.official", "Official (ministry)", "official"),
  styled("header.modern", "Modern band", "modern"),
  styled("header.split", "Two cards", "split"),
  styled("header.minimal-line", "Minimal with line", "minimal"),
  styled("header.compact", "Compact (more room)", "compact"),
  styled("header.banner", "Dark banner", "banner"),
  styled("header.elegant", "Elegant rules", "elegant"),
  styled("header.cards", "Name cards", "cards"),
  styled("header.evaluation", "With comments and signature", "evaluation"),
  styled("header.playful", "Primary school", "playful"),
  styled("header.accentbar", "Accent bar", "accentbar"),
  styled("header.bookmark", "Bookmark", "bookmark"),
  styled("header.gradient", "Gradient", "gradient"),
  styled("header.geometric", "Geometric", "geometric"),
  styled("header.chips", "Info chips", "chips"),
  styled("header.editorial", "Editorial", "editorial"),
  styled("header.framed", "Framed title", "framed"),
  styled("header.infogrid", "Info grid", "infogrid"),
  styled("header.duotone", "Duotone", "duotone"),
  styled("header.monogram", "Monogram", "monogram"),
  styled("header.ticket", "Ticket", "ticket"),
  styled("header.floating", "Floating card", "floating"),
  styled("header.algerian", "Algerian exam", "algerian", algerianDefaults, "ar"),
  {
    id: "header.logo-left",
    kind: "header",
    category: "earlier",
    nameKey: "Logo and title",
    sample: "[ Logo ]",
    fields: [{ key: "logo", label: "Logo text" }, HEADER_FIELDS[0]],
    build: (c) => {
      const logo = textLine(c, typed(c, "logo", c.t("[ Logo ]")), "heading", c.margins.top);
      const title = textLine(c, headerFields(c).title, "title", c.margins.top + blockHeight(logo, 1, metaOf(c)) + GAP);
      return [tag(logo, "header", "header.logo-left", "logo"), tag(title, "header", "header.logo-left", "title")];
    },
  },
  {
    id: "header.arabic-bismillah",
    kind: "header",
    category: "earlier",
    nameKey: "Arabic with Bismillah",
    sample: "بسم الله الرحمن الرحيم",
    fields: [{ key: "text", label: "Top line" }, ...HEADER_FIELDS],
    build: (c) => {
      const top = textLine(c, typed(c, "text", "بسم الله الرحمن الرحيم"), "heading", c.margins.top, true);
      const body = examHeader(c, "minimal", c.margins.top + blockHeight(top, 1, metaOf(c)) + GAP);
      return [tag(top, "header", "header.arabic-bismillah", "text"), tag(body, "header", "header.arabic-bismillah")];
    },
  },
];

export const footerTemplates: HeaderFooterTemplate[] = [
  {
    id: "footer.page-number",
    kind: "footer",
    nameKey: "Page number",
    sample: "Page 1 of 2",
    countsPages: true,
    build: (c) => [footerLine(c, "footer.page-number", c.t("Page {n} of {total}", { n: c.pageIndex + 1, total: c.pageCount }), { center: true })],
  },
  {
    id: "footer.signature-line",
    kind: "footer",
    nameKey: "Name and score line",
    sample: "Name: ____________   Score: ____ / 20",
    fields: TEXT_FIELD,
    build: (c) => [footerLine(c, "footer.signature-line", typed(c, "text", c.t("Name: ____________   Score: ____ / 20")), { field: "text" })],
  },
  centered("footer.good-luck", "Good luck", "Good luck!", (c) => (c.lang === "ar" ? "بالتوفيق والنجاح" : "Bon courage !"), { editable: true }),
  centered("footer.title-page", "Exam name and page", "Exam — 1/2", (c) => `${c.examTitle ? `${c.examTitle}  —  ` : ""}${c.pageIndex + 1}/${c.pageCount}`, { countsPages: true }),
  centered(
    "footer.turn-over",
    "“Turn over” on every page but the last",
    "Turn over →",
    (c) => (c.pageIndex < c.pageCount - 1 ? (c.lang === "ar" ? "← اقلب الصفحة" : "Tournez la page →") : c.lang === "ar" ? "انتهى" : "Fin de l'épreuve"),
    { countsPages: true },
  ),
  {
    id: "footer.teacher",
    kind: "footer",
    nameKey: "Teacher's signature",
    sample: "Teacher's signature: ____________",
    fields: TEXT_FIELD,
    build: (c) => [
      footerLine(
        c,
        "footer.teacher",
        typed(c, "text", c.lang === "ar" ? "توقيع الأستاذ(ة) : ....................      ملاحظات : ...................................." : "Visa du professeur : ....................      Observations : ...................................."),
        { field: "text" },
      ),
    ],
  },
  {
    id: "footer.arabic-page-number",
    kind: "footer",
    nameKey: "Arabic page number",
    sample: "الصفحة 1 من 2",
    countsPages: true,
    build: (c) => [footerLine(c, "footer.arabic-page-number", `الصفحة ${c.pageIndex + 1} من ${c.pageCount}`, { center: true })],
  },
  {
    id: "footer.blank-rule",
    kind: "footer",
    nameKey: "Thin rule",
    sample: "────────────",
    build: (c) => [footerLine(c, "footer.blank-rule", rule(c))],
  },
];

export const defaultHeaderId = "header.classic-school";
export const defaultFooterId = "footer.page-number";

// The header template drawn with an exam header style (the first one for styles without their own).
const defaultHeader = () => headerTemplates.find((h) => h.id === defaultHeaderId) ?? headerTemplates[0];
export const headerTemplateForStyle = (style: HeaderStyle) => headerTemplates.find((h) => h.sketch === style) ?? defaultHeader();

export const headerById = (id: string | undefined) => headerTemplates.find((h) => h.id === id) ?? defaultHeader();
export const footerById = (id: string | undefined) => footerTemplates.find((f) => f.id === id) ?? footerTemplates[0];

// The settings text (HeaderFooterConfig.data key) a header/footer text block shows, if it can be typed.
// Footers of older files have no `meta.field`: their template tells.
export function chromeTextField(b: Block): string | undefined {
  if (!b.meta?.role) return undefined;
  if (b.meta.field) return b.meta.field;
  return b.meta.role === "footer" && footerById(b.meta.templateId).fields?.some((f) => f.key === "text") ? "text" : undefined;
}
