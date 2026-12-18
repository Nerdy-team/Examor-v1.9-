import { DEFAULT_MARGINS } from "./a4";
import { blockHeight, writtenLang } from "./blockLayout";
import { chromeTextField, headerInset, headerInsetIn, defaultFooterId, defaultHeaderId, footerById, headerById, headerTemplateForStyle, withoutDefaultTexts } from "./onboarding/headerFooterLibrary";
import { encodeStyle, parseRich, plainText } from "./richText";
import { scopePages } from "./onboarding/pageScope";
import { borderBox, borderReach } from "./pageBorder";
import { pageSize } from "./pageFormats";
import type { Block, BlockFont, ChromeRule, ExamDoc, HeaderBlock, HeaderFields, HeaderFooterConfig, Page, PageScope } from "./types";
import { translate, type T } from "./uiLang";
import { exampleText } from "./exampleTexts";

// Headers and footers of the pages (Page layout → Header and footer).
// The settings are the truth: `ExamDoc.globalHeader/globalFooter` for every page, `Page.header/footer`
// for a page with its own. The canvas and the PDF draw ordinary blocks tagged `meta.role`, built from
// those settings here and rebuilt when the settings of a page change (syncChrome).

export type ChromeKind = "header" | "footer";
export const CHROME_KINDS: ChromeKind[] = ["header", "footer"];
const GLOBAL = { header: "globalHeader", footer: "globalFooter" } as const;
const GAP = 10;

export const chromeTemplate = (kind: ChromeKind, id: string | undefined) => (kind === "header" ? headerById(id) : footerById(id));
export const globalChrome = (doc: ExamDoc, kind: ChromeKind) => withChromeConfig(doc)[GLOBAL[kind]];

const config = (enabled: boolean, templateId: string): HeaderFooterConfig => ({ enabled, templateId, data: {} });

// A page without its own header/footer settings.
function withoutOwn(page: Page): Page {
  const rest = { ...page };
  delete rest.header;
  delete rest.footer;
  return rest;
}

// The onboarding rule as settings: "every page" is the document's header; "first page" or a list of
// pages means no header for the document and one of their own for those pages (so new pages get none).
export function chromeFromRule(doc: ExamDoc, rule: ChromeRule): ExamDoc {
  const set = (scope: PageScope, templateId: string) => ({ all: scope.mode === "all", on: new Set(scopePages(scope, doc.pages.length)), templateId });
  const h = set(rule.header, rule.headerId ?? defaultHeaderId);
  const f = set(rule.footer, rule.footerId ?? defaultFooterId);
  return {
    ...doc,
    globalHeader: config(h.all, h.templateId),
    globalFooter: config(f.all, f.templateId),
    pages: doc.pages.map((p, i) => ({
      ...withoutOwn(p),
      ...(!h.all && h.on.has(i) ? { header: config(true, h.templateId) } : {}),
      ...(!f.all && f.on.has(i) ? { footer: config(true, f.templateId) } : {}),
    })),
  };
}

// Older files only have the onboarding rule (`meta.chrome`): read it as settings.
export function withChromeConfig(doc: ExamDoc): ExamDoc {
  if (doc.globalHeader || doc.globalFooter || !doc.meta.chrome) return doc;
  return chromeFromRule(doc, doc.meta.chrome);
}

// The header (or footer) page `i` shows: its own, or the document's.
export function chromeConfig(doc: ExamDoc, i: number, kind: ChromeKind): HeaderFooterConfig | undefined {
  const d = withChromeConfig(doc);
  return d.pages[i]?.[kind] ?? d[GLOBAL[kind]];
}

// Back to a rule, to open the setup window on what the exam uses.
export function chromeRuleOf(doc: ExamDoc): ChromeRule | undefined {
  const d = withChromeConfig(doc);
  if (!d.globalHeader && !d.globalFooter) return undefined;
  const of = (kind: ChromeKind) => {
    const global = d[GLOBAL[kind]];
    const own = d.pages.flatMap((p, i) => (p[kind]?.enabled ? [{ n: i + 1, id: p[kind].templateId }] : []));
    const scope: PageScope = global?.enabled
      ? { mode: "all" }
      : !own.length
        ? { mode: "none" }
        : own.length === 1 && own[0].n === 1
          ? { mode: "first" }
          : { mode: "pages", pages: own.map((o) => o.n) };
    return { scope, id: global?.enabled ? global.templateId : (own[0]?.id ?? global?.templateId) };
  };
  const h = of("header");
  const f = of("footer");
  return { header: h.scope, footer: f.scope, headerId: h.id, footerId: f.id };
}

// The blocks of the header or footer of page `i` (none when it is off). `c`: other settings than the
// page's (previews).
export function buildChrome(doc: ExamDoc, i: number, kind: ChromeKind, t: T, c = chromeConfig(doc, i, kind)): Block[] {
  const page = doc.pages[i];
  if (!page || !c?.enabled) return [];
  // (the language the exam is written in: an exam typed in Arabic but left in French gets Arabic headers and footers)
  const lang = writtenLang(doc);
  const blocks = chromeTemplate(kind, c.templateId).build({
    pageId: page.id,
    pageIndex: i,
    pageCount: doc.pages.length,
    margins: page.margins ?? DEFAULT_MARGINS,
    pageSize: pageSize(page),
    lang,
    paperLang: doc.meta.lang,
    now: new Date(),
    // (the placeholder name of a new exam is not printed: "Untitled exam" would be English on any paper)
    // (an example exam's name in the paper's language)
    examTitle: doc.meta.title === "Untitled exam" ? "" : exampleText(doc.meta.title, lang),
    // (the words printed on the paper are in the paper's language, not the app's: "الصفحة 1 من 2", not "Page 1 of 2")
    t: (text, vars) => translate(lang, text, vars),
    data: c.data ?? {},
  });
  return fitInBorder(blocks, kind, page, doc.meta);
}

// Where a page header goes across its page, and the room it is drawn in: one box for the header and the border (pageBorder.ts
// `borderBox`). The block spans the room (the paper, or the inside of the border), its bands fill it and are cut to its corners, its texts
// stay at the page margins (never nearer than 12 px to the room's sides).
export function headerBox(page: Page) {
  const { width, height } = pageSize(page);
  const m = page.margins ?? DEFAULT_MARGINS;
  if (!borderReach(page.border)) return { x: 0, width, inset: headerInset(m), frame: undefined };
  const box = borderBox(page.border, width, height);
  return { x: box.x0, width: box.x1 - box.x0, inset: headerInsetIn(m, box.x0), frame: { top: box.y0, corner: box.corner, r: Math.round(box.r * 100) / 100 } };
}

// A page with a border (Page layout → Page borders): the header and the footer stay inside it. The exam header block is placed in the room
// inside the border (headerBox); the whole header is moved down, the whole footer up, when the border is nearer to the edge of the paper
// than the margin is; a text line is kept between the sides of the border.
const EDGE_PAD = 4;
function fitInBorder(blocks: Block[], kind: ChromeKind, page: Page, meta: ExamDoc["meta"]): Block[] {
  const r = borderReach(page.border);
  if (!r || !blocks.length) return blocks;
  const { width, height } = pageSize(page);
  const dy =
    kind === "header"
      ? Math.max(0, r - Math.min(...blocks.map((b) => b.layout.y)))
      : Math.min(0, height - r - Math.max(...blocks.map((b) => b.layout.y + blockHeight(b, 1, meta))));
  const hb = headerBox(page);
  return blocks.map((b) => {
    const layout = { ...b.layout, y: b.layout.y + dy };
    if (b.type === "header") return { ...b, inset: hb.inset, frame: hb.frame, layout: { ...layout, x: hb.x, width: hb.width } } as Block;
    const left = Math.max(layout.x, r + EDGE_PAD);
    const right = Math.min(layout.x + layout.width, width - r - EDGE_PAD);
    return { ...b, layout: { ...layout, x: left, width: Math.max(40, right - left) } } as Block;
  });
}

export const pageChromeBlocks = (doc: ExamDoc, i: number, t: T) => CHROME_KINDS.flatMap((kind) => buildChrome(doc, i, kind, t));

// What a page shows, to compare: off is off whatever its template.
const shown = (c: HeaderFooterConfig | undefined) => JSON.stringify(c?.enabled ? { id: c.templateId, data: c.data ?? {} } : null);

// Rebuild the header/footer blocks of the pages whose settings differ between `before` and `after`
// (with `pageCount`, also the ones that show the number of pages). A header of another height moves
// the rest of its page by the difference. New pages (not in `before`) are left to the caller.
export function syncChrome(before: ExamDoc, after: ExamDoc, t: T, opts: { pageCount?: boolean; all?: boolean } = {}): ExamDoc {
  let blocks = after.blocks;
  // (another language: every header and footer is written again, their default texts and words in it)
  const relang = !!opts.all || writtenLang(before) !== writtenLang(after) || before.meta.lang !== after.meta.lang;
  after.pages.forEach((page, i) => {
    const j = before.pages.findIndex((p) => p.id === page.id);
    if (j < 0) return;
    for (const kind of CHROME_KINDS) {
      const now = chromeConfig(after, i, kind);
      const counts = opts.pageCount && now?.enabled && chromeTemplate(kind, now.templateId).countsPages;
      // (a border that comes, goes or changes moves the header and the footer: they are placed again)
      const reach = borderReach(page.border);
      const edged = reach !== borderReach(before.pages[j].border) || JSON.stringify(headerBox(page).frame) !== JSON.stringify(headerBox(before.pages[j]).frame);
      if (!relang && !counts && !edged && shown(now) === shown(chromeConfig(before, j, kind))) continue;
      const old = blocks.filter((b) => b.layout.pageId === page.id && b.meta?.role === kind);
      // A rebuilt block of the same type keeps its id and height on the page: text being typed on the
      // page stays in its box, the selection stays, and a header moved down stays there.
      const fresh = buildChrome({ ...after, blocks }, i, kind, t).map((b, k) =>
        old[k]?.type === b.type ? ({ ...b, id: old[k].id, layout: { ...b.layout, y: edged ? b.layout.y : old[k].layout.y } } as Block) : b,
      );
      blocks = [...blocks.filter((b) => !old.includes(b)), ...fresh];
      if (kind !== "header") continue;
      // The body starts under the header (or at the top margin): keep the same room above it.
      const top = (list: Block[], r: number) => (list.length ? Math.max(...list.map((b) => b.layout.y + blockHeight(b, 1, after.meta))) + GAP : Math.max((page.margins ?? DEFAULT_MARGINS).top, r));
      const shift = top(fresh, reach) - top(old, borderReach(before.pages[j].border));
      if (shift) blocks = blocks.map((b) => (b.layout.pageId === page.id && !b.meta?.role ? { ...b, layout: { ...b.layout, y: Math.max(0, b.layout.y + shift) } } : b));
    }
  });
  return blocks === after.blocks ? after : { ...after, blocks };
}

// Every header and footer written again (an exam opened): ones saved by an older version keep no words of another language.
// (and the default texts saved as typed ones go: then they follow the exam's language)
export function refreshChrome(doc: ExamDoc, t: T = (text) => text): ExamDoc {
  const clean = (c: HeaderFooterConfig | undefined) => (c?.data && withoutDefaultTexts(c.data) !== c.data ? { ...c, data: withoutDefaultTexts(c.data) } : c);
  const d = withChromeConfig(doc);
  const cleaned: ExamDoc = {
    ...d,
    globalHeader: clean(d.globalHeader),
    pages: d.pages.map((p) => (p.header ? { ...p, header: clean(p.header) } : p)),
  };
  return syncChrome(doc, cleaned, t, { all: true });
}

// Change the document's header/footer (no `pageId`) or one page's own (`config` undefined = the page
// follows the document again), and rebuild what it changes on the pages.
export function setChrome(doc: ExamDoc, kind: ChromeKind, c: HeaderFooterConfig | undefined, pageId: string | undefined, t: T): ExamDoc {
  const base = withChromeConfig(doc);
  const next: ExamDoc = pageId
    ? {
        ...base,
        pages: base.pages.map((p) => {
          if (p.id !== pageId) return p;
          const rest = { ...p };
          delete rest[kind];
          return c ? { ...rest, [kind]: c } : rest;
        }),
      }
    : { ...base, [GLOBAL[kind]]: c };
  const same = JSON.stringify(next.pages) === JSON.stringify(base.pages) && JSON.stringify(next[GLOBAL[kind]]) === JSON.stringify(base[GLOBAL[kind]]);
  return same ? doc : syncChrome(base, next, t);
}

// ---- The exam header block and the settings: one thing ----

// The settings that draw this exam header block: its style's template and its texts.
export function headerConfigOf(b: HeaderBlock, templateId = headerTemplateForStyle(b.style).id): HeaderFooterConfig {
  const { autoOutOf, outOf, ...texts } = b.fields;
  // (its default texts are not kept as typed ones: see withoutDefaultTexts)
  const data: Record<string, string> = { ...withoutDefaultTexts(Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, String(v ?? "")]))), outOf: String(outOf) };
  if (autoOutOf) data.autoOutOf = "1";
  if (b.accent) data.accent = b.accent;
  if (b.font?.family) data.fontFamily = b.font.family;
  if (b.textScale && b.textScale !== 1) data.textScale = String(b.textScale);
  for (const [k, v] of Object.entries(b.sizes ?? {})) if (v && v !== 1) data[`size.${k}`] = String(v);
  for (const [k, a] of Object.entries(b.aligns ?? {})) if (a) data[`align.${k}`] = a;
  return { enabled: true, templateId, data };
}

// Exam headers that are plain blocks (from a template, an older file, "My blocks") become their
// page's header when the page shows none, so they are edited in Page layout → Header and footer.
// The block stays where it is. A page that already shows a header keeps the extra one as a block.
export function adoptHeaders(doc: ExamDoc): ExamDoc {
  let d = doc;
  for (const b of doc.blocks) {
    if (b.type !== "header" || b.meta?.role) continue;
    const i = d.pages.findIndex((p) => p.id === b.layout.pageId);
    if (i < 0 || chromeConfig(d, i, "header")?.enabled || d.blocks.some((o) => o.layout.pageId === b.layout.pageId && o.meta?.role === "header")) continue;
    d = adoptHeader(d, b.id);
  }
  return stretchHeaders(d);
}

// Page headers go from one edge of the paper to the other, their texts at the page margins (older
// files had them between the margins). Also after the margins change.
export function stretchHeaders(doc: ExamDoc): ExamDoc {
  let changed = false;
  const blocks = doc.blocks.map((b) => {
    if (b.type !== "header" || b.meta?.role !== "header") return b;
    const page = doc.pages.find((p) => p.id === b.layout.pageId);
    if (!page) return b;
    const hb = headerBox(page);
    const sameFrame = JSON.stringify(b.frame ?? null) === JSON.stringify(hb.frame ?? null);
    if (b.layout.x === hb.x && b.layout.width === hb.width && b.inset?.left === hb.inset.left && b.inset.right === hb.inset.right && sameFrame) return b;
    changed = true;
    const next = { ...b, inset: hb.inset, layout: { ...b.layout, x: hb.x, width: hb.width } };
    if (hb.frame) next.frame = hb.frame;
    else delete next.frame;
    return next;
  });
  return changed ? { ...doc, blocks } : doc;
}

// This exam header block becomes its page's header (any other header blocks of the page go).
export function adoptHeader(doc: ExamDoc, blockId: string): ExamDoc {
  const b = doc.blocks.find((x) => x.id === blockId);
  if (b?.type !== "header") return doc;
  const c = headerConfigOf(b);
  const base = withChromeConfig(doc);
  return {
    ...base,
    pages: base.pages.map((p) => (p.id === b.layout.pageId ? { ...p, header: c } : p)),
    blocks: base.blocks
      .filter((x) => x.id === b.id || x.layout.pageId !== b.layout.pageId || x.meta?.role !== "header")
      .map((x) => (x.id === b.id ? { ...x, meta: { role: "header" as const, templateId: c.templateId } } : x)),
  };
}

// The settings a header/footer block on the page comes from: its page's own, or the document's.
function sourceOf(doc: ExamDoc, blockId: string) {
  const b = doc.blocks.find((x) => x.id === blockId);
  const kind = b?.meta?.role;
  if (!b || !kind) return null;
  const i = doc.pages.findIndex((p) => p.id === b.layout.pageId);
  const config = i < 0 ? undefined : chromeConfig(doc, i, kind);
  if (!config?.enabled) return null;
  const own = withChromeConfig(doc).pages[i][kind] !== undefined;
  return { b, kind, i, config, pageId: own ? b.layout.pageId : undefined };
}

const HEADER_LOOK = ["accent", "autoOutOf", "fontFamily", "textScale"];
const withoutKeys = (data: Record<string, string>, drop: (k: string) => boolean) => Object.fromEntries(Object.entries(data).filter(([k]) => !drop(k)));
// The sizes kept when the header gets another style: those of its fields ("line.<n>", the texts that show no field, are the style's own)
const withoutLineSizes = (sizes: HeaderBlock["sizes"]) => {
  const kept = Object.fromEntries(Object.entries(sizes ?? {}).filter(([k]) => !k.startsWith("line.")));
  return Object.keys(kept).length ? kept : undefined;
};
/** The settings of a header with the sizes of the texts that show no field taken out (they belong to the style it had) */
export const withoutLineSizeData = (data: Record<string, string>) => withoutKeys(data, (k) => k.startsWith("size.line."));

// A change made on a page's header or footer (typed on the page, styled in its format bar, or in the
// right panel: style, color, font, alignment) changes the settings it comes from: the page's own, or
// the document's (then every page following it). Returns null for any other block or change. A footer
// filled in automatically (page numbers) keeps its text: only its look (one style for the whole line)
// can change.
export function chromeEdit(doc: ExamDoc, blockId: string, patch: Record<string, unknown>, t: T): ExamDoc | null {
  const src = sourceOf(doc, blockId);
  if (!src) return null;
  const { b, config } = src;
  let templateId = config.templateId;
  let data: Record<string, string>;
  if (b.type === "header" && ["fields", "style", "accent", "font", "aligns", "textScale", "sizes"].some((k) => k in patch)) {
    const changed = { ...b, ...patch, fields: { ...b.fields, ...(patch.fields as Partial<HeaderFields> | undefined) } } as HeaderBlock;
    if (changed.style !== b.style) {
      templateId = headerTemplateForStyle(changed.style).id;
      changed.sizes = withoutLineSizes(changed.sizes);
    }
    const kept = withoutKeys(config.data, (k) => HEADER_LOOK.includes(k) || k.startsWith("align.") || k.startsWith("size."));
    // Texts left as the template has them are not kept: another template then shows its own.
    const base = buildChrome(doc, src.i, "header", t, { enabled: true, templateId, data: {} }).find((x) => x.type === "header");
    const defaults = base?.type === "header" ? (base.fields as unknown as Record<string, unknown>) : {};
    const typed = withoutKeys(headerConfigOf(changed, templateId).data, (k) => k in defaults && String(defaults[k]) === headerConfigOf(changed, templateId).data[k]);
    data = { ...withoutKeys(kept, (k) => k in defaults), ...typed };
  } else if (b.type === "text" && ("text" in patch || "font" in patch)) {
    data = { ...config.data };
    if (typeof patch.text === "string") {
      const field = chromeTextField(b);
      if (field) data[field] = patch.text;
      else {
        const runs = parseRich(patch.text);
        if (plainText(patch.text) !== plainText(b.text) || runs.length > 1) return doc; // only the look of the whole line
        const look = encodeStyle(runs[0]?.style ?? {});
        if (look) data.style = look;
        else delete data.style;
      }
    }
    if ("font" in patch) {
      const font = (patch.font ?? {}) as BlockFont;
      const set = (k: string, v: string | number | undefined) => (v ? (data[k] = String(v)) : delete data[k]);
      set("fontFamily", font.family);
      set("fontSize", font.size);
      set("color", font.color);
    }
  } else return null;
  return setChrome(doc, src.kind, { ...config, templateId, data }, src.pageId, t);
}

// Change the settings a header/footer block comes from with `fn` (format bar of the page: alignment,
// size, bold…).
export function editChromeData(doc: ExamDoc, blockId: string, fn: (data: Record<string, string>, b: Block) => Record<string, string>, t: T): ExamDoc {
  const src = sourceOf(doc, blockId);
  return src ? setChrome(doc, src.kind, { ...src.config, data: fn({ ...src.config.data }, src.b) }, src.pageId, t) : doc;
}

// The header/footer of a page shown on every page ("all"), or only on this page ("page": the page gets
// its own copy, later changes stay on it).
export function chromeScope(doc: ExamDoc, blockId: string, to: "all" | "page", t: T): ExamDoc {
  const src = sourceOf(doc, blockId);
  if (!src) return doc;
  const page = src.b.layout.pageId;
  if (to === "page") return src.pageId ? doc : setChrome(doc, src.kind, src.config, page, t);
  if (!src.pageId) return doc;
  return setChrome(setChrome(doc, src.kind, src.config, undefined, t), src.kind, undefined, page, t);
}

// Deleting a header/footer on the page: a page's own goes (the page shows the document's again), the
// document's is turned off (on every page following it). Null for other blocks.
export function deleteChrome(doc: ExamDoc, blockId: string, t: T): ExamDoc | null {
  const src = sourceOf(doc, blockId);
  if (!src) return null;
  return src.pageId ? setChrome(doc, src.kind, undefined, src.pageId, t) : setChrome(doc, src.kind, { ...src.config, enabled: false }, undefined, t);
}
