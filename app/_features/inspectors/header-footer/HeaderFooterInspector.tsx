"use client";

import { MoreFold } from "@/app/_features/rail/QuestionStyleTemplates";
import { useDeferredValue, useMemo, useState } from "react";
import { BookmarkIcon, TrashIcon } from "@/app/_components/icons";
import { HeaderPicker, type HeaderPickItem } from "@/app/_components/HeaderPicker";
import { HeaderSketch } from "@/app/_components/HeaderSketch";
import { HeaderThumb } from "@/app/_components/HeaderThumb";
import { isColoredHeader } from "@/app/_components/inspector/ContentEditors";
import { ChoiceGrid, NumberInput, SmallButton } from "@/app/_components/inspector/fields";
import { ColorGrid, FontSelect } from "@/app/_components/rich/FormatBar";
import type { Ctx } from "@/app/_features/core/types";
import { defaultHeaderFields } from "@/app/_lib/blocks";
import { DEFAULT_FONT } from "@/app/_lib/fonts";
import { pageMargins } from "@/app/_lib/onboarding/applyOnboarding";
import { footerTemplates, headerTemplates } from "@/app/_lib/onboarding/headerFooterLibrary";
import type { HeaderFooterTemplate } from "@/app/_lib/onboardingTypes";
import { isRich, parseRich, plainText, serializeRich } from "@/app/_lib/richText";
import { buildChrome, chromeConfig, chromeTemplate, globalChrome, withoutLineSizeData, type ChromeKind } from "@/app/_lib/pageChrome";
import { headerTexts } from "@/app/_components/canvas/blocks/headerParts";
import { pageSize } from "@/app/_lib/pageFormats";
import type { ExamDoc, HeaderBlock, HeaderFooterConfig } from "@/app/_lib/types";

type Scope = "global" | "page";

const NONE = "__none__";
const OFF: HeaderFooterConfig = { enabled: false, templateId: "", data: {} };
const segment = (on: boolean) =>
  `flex-1 rounded-[6px] px-2 py-1 text-xs transition-colors ${on ? "bg-white font-semibold text-ink ring-1 ring-line" : "text-muted hover:text-ink"}`;
// The sizes the texts of an exam header can have (1: its style's own)
const TEXT_SCALES = [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5];
const inputCls = "rounded-[8px] border border-transparent bg-subtle px-2 py-1 text-xs text-ink outline-none hover:border-line focus:border-accent focus:bg-white";
// The scope chosen last (in the Templates tab or here): the other one opens on it, so a design picked for the whole document goes
// on being set for the whole document in Properties.
// (the switch is hidden for now: the header and footer are the whole document's)
let lastScope: Scope = "global";
const useScope = () => {
  const [scope, set] = useState<Scope>(() => lastScope);
  return [scope, (s: Scope) => set((lastScope = s))] as const;
};

// The page the panels work on: the page of a header / footer selected on the page, else the page in view.
function chromePage(ctx: Ctx) {
  const { doc, shell } = ctx;
  const picked = shell.selected?.type === "header" || shell.selected?.meta?.role ? shell.selected : undefined;
  const pageId = picked?.layout.pageId ?? ctx.activePageId;
  return { picked, index: Math.max(0, doc.pages.findIndex((p) => p.id === pageId)) };
}

// Hidden: one header and footer for the whole exam is simpler. Kept for when a page needs its own again (SHOW_SCOPE).
const SHOW_SCOPE = false;
// With the switch hidden, where each band is edited: the header of the whole document when every page shows one, else the first page's own
// (a new exam has its header on the first page only); the footer, the whole document's (it is on every page).
function target(doc: ExamDoc, kind: ChromeKind, scope: Scope, index: number): { scope: Scope; index: number } {
  if (SHOW_SCOPE) return { scope, index };
  if (kind === "footer" || globalChrome(doc, kind)?.enabled) return { scope: "global", index };
  return { scope: "page", index: 0 };
}

function ScopeSwitch({ ctx, scope, index, onChange }: { ctx: Ctx; scope: Scope; index: number; onChange: (s: Scope) => void }) {
  const { t } = ctx;
  if (!SHOW_SCOPE) return null;
  return (
    <div role="radiogroup" aria-label={t("Apply to")} className="mb-3 flex gap-0.5 rounded-[8px] bg-subtle p-0.5">
      {(["global", "page"] as const).map((s) => (
        <button key={s} type="button" role="radio" aria-checked={scope === s} onClick={() => onChange(s)} className={segment(scope === s)}>
          {s === "global" ? t("Whole document") : t("This page ({n})", { n: index + 1 })}
        </button>
      ))}
    </div>
  );
}

// The Templates tab of Header and footer: the header designs and the footer templates; picking one applies it (to the scope chosen)
// and `onPicked` goes on to the settings.
export function HeaderFooterTemplates({ ctx, onPicked }: { ctx: Ctx; onPicked: () => void }) {
  const { index } = chromePage(ctx);
  const [scope, setScope] = useScope();
  return (
    <div className="flex flex-col">
      <ScopeSwitch ctx={ctx} scope={scope} index={index} onChange={setScope} />
      <ChromeStylePicker ctx={ctx} kind="header" {...target(ctx.doc, "header", scope, index)} onPicked={onPicked} />
      <hr className="my-4 border-line" />
      <ChromeStylePicker ctx={ctx} kind="footer" {...target(ctx.doc, "footer", scope, index)} onPicked={onPicked} />
    </div>
  );
}

// Page layout → Header and footer, in the right panel: the one place for the exam header and the
// footer (an exam header selected on the page opens it too). "Whole document" edits what every page
// shows unless it has its own; "This page" gives a page its own (a copy of what it showed, then changed).
// Every change rebuilds the header/footer blocks of the pages it touches, so the canvas and the PDF
// show it at once (pageChrome.ts). Typing in a field is one undo step.
export default function HeaderFooterInspector({ ctx }: { ctx: Ctx }) {
  const { t, doc, shell } = ctx;
  // A header / footer selected on the page: its page is the one "This page" edits.
  const { picked, index } = chromePage(ctx);
  const selected = picked?.type === "header" ? picked : undefined;
  const page = doc.pages[index];
  const loose = !!selected && selected.meta?.role !== "header"; // a header block that is not its page's header
  const [scope, setScope] = useScope();
  const own = !!page && (page.header !== undefined || page.footer !== undefined);
  const ownCount = doc.pages.filter((p) => p.header !== undefined || p.footer !== undefined).length;

  return (
    <div className="flex flex-col">
      <ScopeSwitch ctx={ctx} scope={scope} index={index} onChange={setScope} />

      {selected && <SelectedHeader ctx={ctx} block={selected} loose={loose} index={index} />}

      {SHOW_SCOPE && scope === "page" && own && page && !loose && (
        <div className="mb-3 flex flex-col gap-2 rounded-[8px] border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
          {t("This page has its own settings.")}
          <button
            type="button"
            onClick={() => shell.resetPageChrome(page.id)}
            className="self-start rounded-md border border-amber-300 bg-white px-2 py-1 font-medium text-amber-900 hover:bg-amber-100"
          >
            {t("Reset to the document's settings")}
          </button>
        </div>
      )}
      {SHOW_SCOPE && scope === "global" && ownCount > 0 && (
        <p className="mb-3 text-xs leading-snug text-faint">{t("{n} page(s) have their own settings and don't follow these.", { n: ownCount })}</p>
      )}

      <ChromeSection ctx={ctx} kind="header" {...target(doc, "header", scope, index)} />
      <hr className="my-4 border-line" />
      <ChromeSection ctx={ctx} kind="footer" {...target(doc, "footer", scope, index)} />
    </div>
  );
}

// The exam header clicked on the page: keep it in "My blocks", take it off the page. A header block that
// is not its page's header (an extra copy) can become it.
function SelectedHeader({ ctx, block, loose, index }: { ctx: Ctx; block: HeaderBlock; loose: boolean; index: number }) {
  const { t, shell, doc } = ctx;
  const remove = () => {
    if (loose) return shell.deleteBlock(block.id);
    const c = chromeConfig(doc, index, "header");
    if (c) shell.setChrome("header", { ...c, enabled: false }, block.layout.pageId);
  };
  return (
    <div className="mb-3 flex flex-col gap-2 rounded-[8px] border border-line p-2.5 text-xs text-ink">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{t("Exam header of page {n}", { n: index + 1 })}</span>
        <span className="flex gap-1">
          <SmallButton title={t("Save to my library (reuse it in other exams)")} onClick={() => shell.saveToLibrary(block)}>
            <BookmarkIcon />
          </SmallButton>
          <SmallButton danger title={t(loose ? "Delete" : "Remove from this page")} onClick={remove}>
            <TrashIcon />
          </SmallButton>
        </span>
      </div>
      {loose && (
        <>
          <span>{t("This exam header isn't the page's header: its settings below are the page's.")}</span>
          <button
            type="button"
            onClick={() => shell.adoptHeader(block.id)}
            className="self-start rounded-md border border-line bg-white px-2 py-1 font-medium text-ink hover:bg-hover"
          >
            {t("Use it as this page's header")}
          </button>
        </>
      )}
    </div>
  );
}

// One of the two: on/off, template, color, its texts, the full mark (exam headers) and a preview (footers).
function ChromeSection({ ctx, kind, scope, index }: { ctx: Ctx; kind: ChromeKind; scope: Scope; index: number }) {
  const { t, doc, shell } = ctx;
  const page = doc.pages[index];
  const global = scope === "global";
  const current = (global ? globalChrome(doc, kind) : chromeConfig(doc, index, kind)) ?? OFF;
  const template = chromeTemplate(kind, current.templateId);

  const save = (c: HeaderFooterConfig, key?: string) => shell.setChrome(kind, c, global ? undefined : page?.id, key && `chrome-${kind}-${global ? "all" : page?.id}-${key}`);
  const change = (patch: Partial<HeaderFooterConfig>, key?: string) => save({ ...current, templateId: template.id, ...patch }, key);
  const setData = (key: string, value: string | undefined) => {
    const data = { ...current.data };
    if (value === undefined) delete data[key];
    else data[key] = value;
    change({ data }, key);
    // (what the whole exam is graded out of follows the header of the exam)
    if (kind === "header" && global && key === "outOf" && value !== undefined && Number(value) >= 1) shell.setMeta({ fullMark: Math.round(Number(value)) }, "fullMark");
  };
  // (in the language of the typed texts, as the page: an Arabic header typed on an exam set to French shows the Arabic ones)
  const defaults = defaultTexts(doc, index, kind, template.id, ctx.t, current.data);
  const texts = template.fields?.filter((f) => f.key !== "outOf") ?? [];
  const graded = template.fields?.some((f) => f.key === "outOf");
  const colored = !!template.sketch && isColoredHeader(template.sketch);
  const id = (key: string) => `chrome-${kind}-${key}`;
  // The color: for the whole document it is the paper's theme color (every header follows it); a page can have its own.
  const setColor = (accent: string | undefined) => {
    if (!global) return setData("accent", accent);
    shell.setMeta({ accent }, "accent");
    if (current.data.accent) setData("accent", undefined);
  };

  return (
    <section className="flex flex-col gap-2.5">
      <ChromeStylePicker ctx={ctx} kind={kind} scope={scope} index={index} />

      {current.enabled && (
      <div className="flex flex-col gap-2.5">

        {colored && (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">{t(global ? "Theme color" : "Color")}</span>
            <ColorGrid value={current.data.accent || doc.meta.accent || undefined} autoLabel={t("Design's own")} onChange={setColor} />
            {global && <p className="text-[11px] leading-snug text-faint">{t("Every header design is drawn in this color.")}</p>}
          </div>
        )}

        {kind === "footer" && <Preview ctx={ctx} kind={kind} index={index} config={{ ...current, enabled: true, templateId: template.id }} />}

        {texts.map((f) => {
          const value = current.data[f.key];
          // Words styled differently on the page: typed there only (a plain field would lose the styles).
          const mixed = !!value && parseRich(value).length > 1;
          return (
            <label key={f.key} htmlFor={id(f.key)} className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">{t(f.label)}</span>
              <input
                id={id(f.key)}
                dir="auto"
                autoComplete="off"
                disabled={!current.enabled || mixed}
                title={mixed ? t("Some words are styled on the page: change this text there.") : undefined}
                value={value !== undefined ? plainText(value) : (defaults[f.key] ?? "")}
                placeholder={defaults[f.key]}
                onChange={(e) => setData(f.key, restyled(value, e.target.value))}
                className={`${inputCls} disabled:bg-subtle`}
              />
            </label>
          );
        })}

        {/* (the header's font settings, after its texts and folded: they came before the school and class fields) */}
        {template.sketch && (
          <MoreFold ctx={ctx}>
        {template.sketch && (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">{t("Text style")}</span>
            <FontSelect
              value={current.data.fontFamily || undefined}
              onChange={(family) => setData("fontFamily", family)}
              defaultLabel={`${t("Exam font")} (${doc.meta.fontFamily ?? DEFAULT_FONT})`}
              className={inputCls}
            />
          </div>
        )}

        {template.sketch && (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">{t("Text size")}</span>
            <select
              value={String(Number(current.data.textScale) || 1)}
              onChange={(e) => setData("textScale", e.target.value === "1" ? undefined : e.target.value)}
              className={inputCls}
            >
              {TEXT_SCALES.map((k) => (
                <option key={k} value={String(k)}>
                  {`${Math.round(k * 100)} %`}
                </option>
              ))}
            </select>
          </label>
        )}

        {kind === "header" && template.sketch && <TextSizes ctx={ctx} index={index} config={{ ...current, enabled: true, templateId: template.id }} onSize={(key, v) => setData(`size.${key}`, v)} />}
          </MoreFold>
        )}

        {graded && <GradedOutOf ctx={ctx} data={current.data} fallback={Number(defaults.outOf) || 20} onData={setData} />}
        {!template.fields?.length && <p className="text-xs leading-snug text-faint">{t("Filled in automatically on every page.")}</p>}
      </div>
      )}
    </section>
  );
}

// The style of the header (its library of designs) or the template of the footer, with "None" to turn it off. `onPicked`: called
// after a pick (the Templates tab goes on to the settings).
function ChromeStylePicker({ ctx, kind, scope, index, onPicked }: { ctx: Ctx; kind: ChromeKind; scope: Scope; index: number; onPicked?: () => void }) {
  const { t, doc, shell } = ctx;
  const page = doc.pages[index];
  const global = scope === "global";
  const current = (global ? globalChrome(doc, kind) : chromeConfig(doc, index, kind)) ?? OFF;
  const template = chromeTemplate(kind, current.templateId);
  const templates = kind === "header" ? headerTemplates : footerTemplates;
  const change = (patch: Partial<HeaderFooterConfig>) => shell.setChrome(kind, { ...current, templateId: template.id, ...patch }, global ? undefined : page?.id);
  // (another style: the sizes given to its texts that show no field go, they were the old style's)
  const pick = (templateId: string) => {
    if (templateId === NONE) change({ enabled: false });
    else change({ templateId, enabled: true, data: templateId === current.templateId ? current.data : withoutLineSizeData(current.data) });
    onPicked?.();
  };
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-muted">{t(kind === "header" ? "Header style" : "Template")}</span>
      {kind === "header" ? (
        <HeaderLibrary ctx={ctx} index={index} config={current} value={current.enabled ? template.id : NONE} onChange={pick} />
      ) : (
        <ChoiceGrid<string>
          cols={2}
          value={current.enabled ? template.id : NONE}
          // Another template keeps the texts it shares with this one (same field keys). "None" turns it off.
          onChange={pick}
          options={[
            { value: NONE, label: t("None"), preview: <span className="text-[9px] text-slate-400">—</span> },
            ...templates.map((tp) => ({ value: tp.id, label: t(tp.nameKey), preview: <TemplatePreview t={t} template={tp} accent={current.data.accent} /> })),
          ]}
        />
      )}
    </div>
  );
}

// The full mark of an exam header: a number, or the total of the questions (as in the header's properties).
function GradedOutOf({ ctx, data, fallback, onData }: { ctx: Ctx; data: Record<string, string>; fallback: number; onData: (key: string, value: string | undefined) => void }) {
  const t = ctx.t;
  const total = ctx.shell.stats.points;
  const auto = data.autoOutOf === "1";
  const outOf = Number(data.outOf) >= 1 ? Math.round(Number(data.outOf)) : fallback;
  const mismatch = !auto && total > 0 && total !== outOf;
  return (
    <div className="flex flex-col gap-1.5 border-t border-line pt-2.5">
      <span className="text-xs font-semibold text-muted">{t("Graded out of")}</span>
      <label className="flex items-center gap-2 text-xs text-ink">
        <input type="checkbox" checked={auto} onChange={(e) => onData("autoOutOf", e.target.checked ? "1" : undefined)} className="accent-accent" />
        {t("Use the total of the questions ({n} pts)", { n: total })}
      </label>
      {auto ? (
        <p className="text-[11px] leading-snug text-faint">
          {total > 0 ? t("The score follows the points of the questions.") : t("No points yet: /{n} is shown until you add questions.", { n: outOf })}
        </p>
      ) : (
        <NumberInput value={outOf} min={1} max={100} onChange={(v) => onData("outOf", String(v))} />
      )}
      {mismatch && (
        <p className="rounded-md bg-amber-50 px-2 py-1.5 text-xs leading-snug text-amber-800 ring-1 ring-amber-200">
          {t("The questions add up to {total} pts, not {outOf}.", { total, outOf })}
        </p>
      )}
    </div>
  );
}

// The header designs shown first (the rest: "Show all styles").
const MAIN_HEADERS = ["header.classic-school", "header.exam-standard", "header.exam-arabic-official", "header.exam-bac", "header.exam-basmala", "header.exam-primary-dz"];

// The header library: every design as a live picture of this exam's header (its texts, color, font and language), by family.
function HeaderLibrary({ ctx, index, config, value, onChange }: { ctx: Ctx; index: number; config: HeaderFooterConfig; value: string; onChange: (id: string) => void }) {
  const { t } = ctx;
  // (typing in a field does not hold the panel up: the pictures follow a moment later)
  const doc = useDeferredValue(ctx.doc);
  const data = useDeferredValue(config.data);
  const items = useMemo<HeaderPickItem[]>(() => {
    const meta = doc.meta;
    return [
      { value: NONE, label: t("None"), category: "", preview: <span className="py-2 text-[10px] text-slate-400">{t("No header")}</span> },
      ...headerTemplates.map((tp) => {
        const built = buildChrome(doc, index, "header", t, { enabled: true, templateId: tp.id, data });
        const header = built.find((b): b is HeaderBlock => b.type === "header");
        return {
          value: tp.id,
          label: t(tp.nameKey),
          category: tp.category ?? "earlier",
          preview: header ? <HeaderThumb block={header} meta={meta} /> : <TemplatePreview t={t} template={tp} accent={data.accent} />,
        };
      }),
    ];
  }, [doc, index, data, t]);
  const [all, setAll] = useState(false);
  // The few designs teachers print most first; the whole library (about 70) behind "Show all styles". The one in use is always shown.
  const short = items.filter((i) => i.value === NONE || MAIN_HEADERS.includes(i.value) || i.value === value).map((i) => ({ ...i, category: "" }));
  return (
    <div className="flex flex-col gap-2">
      {all ? <HeaderPicker items={items} value={value} onChange={onChange} t={t} /> : <HeaderPicker items={short} value={value} onChange={onChange} t={t} />}
      <button
        type="button"
        aria-expanded={all}
        onClick={() => setAll(!all)}
        className="self-start rounded-[8px] px-2 py-1.5 text-sm font-medium text-accent outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent"
      >
        {all ? t("Show fewer styles") : t("Show all styles")}
      </button>
    </div>
  );
}

// A small picture of a template: the exam header style, or its text.
function TemplatePreview({ t, template, accent }: { t: Ctx["t"]; template: HeaderFooterTemplate; accent?: string }) {
  return template.sketch ? (
    <HeaderSketch style={template.sketch} accent={accent || undefined} />
  ) : (
    <span className="truncate px-1 text-[9px] text-slate-500" dir="auto">
      {t(template.sample ?? template.nameKey)}
    </span>
  );
}

// A field typed in the panel keeps the look set for the whole text on the page (one style for all of it).
function restyled(old: string | undefined, typed: string): string {
  if (!old || !isRich(old)) return typed;
  const [run] = parseRich(old);
  return serializeRich([{ text: typed, style: run?.style ?? {} }]);
}

// The texts a template shows when nothing is typed: its exam header's texts, and its text lines.
function defaultTexts(doc: ExamDoc, index: number, kind: ChromeKind, templateId: string, t: Ctx["t"], data: Record<string, string> = {}): Record<string, string> {
  const built = buildChrome(doc, index, kind, t, { enabled: true, templateId, data });
  const header = built.find((b) => b.type === "header");
  const fields = header?.type === "header" ? header.fields : defaultHeaderFields(doc.meta.lang);
  const out: Record<string, string> = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v)]));
  for (const b of built) if (b.type === "text") out[b.meta?.field ?? "text"] = plainText(b.text);
  return out;
}

// The size of each text of the exam header, one by one (× the size of all of them): its fields, the name line, the labels.
function TextSizes({ ctx, index, config, onSize }: { ctx: Ctx; index: number; config: HeaderFooterConfig; onSize: (key: string, value: string | undefined) => void }) {
  const { t } = ctx;
  const header = buildChrome(ctx.doc, index, "header", t, config).find((b): b is HeaderBlock => b.type === "header");
  const texts = header ? headerTexts(header, ctx.doc.meta) : [];
  if (!texts.length) return null;
  const changed = texts.filter((x) => Number(config.data[`size.${x.key}`]) > 0).length;
  return (
    <details className="group rounded-[8px] bg-subtle/60 px-2 py-1.5">
      <summary className="cursor-pointer select-none text-xs font-semibold text-muted">
        {t("Size of each text")}
        {changed > 0 && <span className="ms-1 font-normal text-faint">({changed})</span>}
      </summary>
      <div className="mt-1.5 flex flex-col gap-1">
        {texts.map((x) => (
          <div key={x.key} className="flex items-center gap-2">
            <span dir="auto" title={x.text} className="min-w-0 flex-1 truncate text-xs text-ink">
              {x.text}
            </span>
            <select
              aria-label={`${t("Text size")}: ${x.text}`}
              value={String(Number(config.data[`size.${x.key}`]) || 1)}
              onChange={(e) => onSize(x.key, e.target.value === "1" ? undefined : e.target.value)}
              className={`${inputCls} w-[76px] shrink-0`}
            >
              {TEXT_SCALES.map((k) => (
                <option key={k} value={String(k)}>
                  {`${Math.round(k * 100)} %`}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </details>
  );
}

// What the page will show: the exam header's look, and the text lines as they read.
function Preview({ ctx, kind, index, config }: { ctx: Ctx; kind: ChromeKind; index: number; config: HeaderFooterConfig }) {
  const blocks = buildChrome(ctx.doc, index, kind, ctx.t, config);
  const rtl = ctx.doc.meta.lang === "ar";
  const m = pageMargins(ctx.doc, index);
  const full = pageSize(ctx.doc.pages[index]).width - m.left - m.right; // narrower lines are centered
  return (
    <div
      aria-label={ctx.t("Preview")}
      dir={rtl ? "rtl" : "ltr"}
      className="flex min-h-12 flex-col justify-center gap-1 rounded-md bg-white px-3 py-2 ring-1 ring-black/10"
    >
      {blocks.map((b) =>
        b.type === "header" ? (
          <span key={b.id} className="flex h-9 items-center justify-center">
            <HeaderSketch style={b.style} accent={b.accent} />
          </span>
        ) : b.type === "text" ? (
          <span
            key={b.id}
            className={`truncate text-slate-700 ${b.style === "title" ? "text-xs font-bold" : b.style === "heading" ? "text-xs font-semibold" : "text-xs"} ${
              b.layout.width < full - 1 ? "text-center" : ""
            }`}
          >
            {b.text}
          </span>
        ) : null,
      )}
    </div>
  );
}
