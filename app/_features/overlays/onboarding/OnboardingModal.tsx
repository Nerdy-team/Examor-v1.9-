"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Ctx } from "@/app/_features/core/types";
import {
  applyChrome,
  defaultFooterId,
  defaultHeaderId,
  defaultMarginId,
  examFromLayout,
  footerTemplates,
  headerTemplates,
  marginMatching,
  onboardingRequests,
  subscribeOnboarding,
  wantsFooter,
  wantsHeader,
  type ChromeChoice,
} from "@/app/_lib/onboarding";
import type { BuildType } from "@/app/_lib/onboardingTypes";
import { chromeRuleOf } from "@/app/_lib/pageChrome";
import { templateById } from "@/app/_lib/templates";
import type { ExamDoc, PageScope } from "@/app/_lib/types";
import BuildCard from "./cards/BuildCard";
import ChromePicker from "./ChromePicker";

// (no margins step: a new exam gets the standard margins, changed later in Page → Margins)
type Step = "welcome" | "structure";
// "fresh" = no saved exam yet (a new one is created); "existing" = the current exam keeps its content.
type Mode = "fresh" | "existing";
type Draft = {
  step: Step;
  marginId: string;
  build: BuildType;
  headerId: string;
  footerId: string;
  headerScope: PageScope;
  footerScope: PageScope;
};

const ALL: PageScope = { mode: "all" };
// (the school, class and name boxes belong on the first page only; the footer — the page number — is on every page)
const FIRST: PageScope = { mode: "first" };
const FRESH: Draft = {
  step: "welcome",
  marginId: defaultMarginId,
  build: "header-footer",
  headerId: defaultHeaderId,
  footerId: defaultFooterId,
  headerScope: FIRST,
  footerScope: ALL,
};

// What the current exam already uses, so the window starts from it.
function draftFromDoc(doc: ExamDoc, step: Step): Draft {
  const rule = chromeRuleOf(doc);
  const h = !!rule && rule.header.mode !== "none";
  const f = !!rule && rule.footer.mode !== "none";
  const build: BuildType = h && f ? "header-footer" : h ? "header-only" : f ? "footer-only" : "none";
  const m = doc.pages[0]?.margins;
  return {
    step,
    marginId: (m && marginMatching(m)?.id) || defaultMarginId,
    build,
    headerId: rule?.headerId ?? defaultHeaderId,
    footerId: rule?.footerId ?? defaultFooterId,
    headerScope: h && rule ? rule.header : ALL,
    footerScope: f && rule ? rule.footer : ALL,
  };
}

const chromeOf = (d: Draft): ChromeChoice => ({
  header: wantsHeader(d.build) ? d.headerId : null,
  headerScope: d.headerScope,
  footer: wantsFooter(d.build) ? d.footerId : null,
  footerScope: d.footerScope,
});

// Only two choices for the page: with a header (and its page number at the bottom), or a blank page.
const SIMPLE_BUILDS: { id: BuildType; nameKey: string; recommended?: boolean }[] = [
  { id: "header-footer", nameKey: "With a header", recommended: true },
  { id: "none", nameKey: "Blank page" },
];

const DESCRIPTIONS: Record<BuildType, string> = {
  "header-footer": "The school, class and name boxes at the top of the page.",
  "header-only": "A band repeated at the top of every page.",
  "footer-only": "A band repeated at the bottom of every page.",
  none: "A blank page, with no repeated element.",
};

// One band's settings (header or footer) in a shaded box, with a small page that shows where the band sits.
function BandRegion({ title, band, children }: { title: string; band: "top" | "bottom"; children: React.ReactNode }) {
  return (
    // (no title over it: the pictures are the header's styles, right under "With a header")
    <section aria-label={title} data-band={band} className="mt-4 rounded-2xl bg-subtle p-4 sm:p-5">
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

// The setup window, in two steps: welcome, then page structure. It opens only for a new exam (the app started with no
// exam of before), never over an exam that already exists; it can still be reopened with openOnboarding().
export function OnboardingModal({ ctx }: { ctx: Ctx }) {
  const [mode, setMode] = useState<Mode>(() => (ctx.shell.startedFresh ? "fresh" : "existing"));
  const [open, setOpen] = useState(() => ctx.shell.startedFresh);
  const [draft, setDraft] = useState<Draft>(() => (mode === "fresh" ? FRESH : draftFromDoc(ctx.doc, "welcome")));
  const requests = useSyncExternalStore(subscribeOnboarding, onboardingRequests, () => 0);
  const [seen, setSeen] = useState(requests);

  // Reopened from File → "Configure page layout…".
  if (requests !== seen) {
    setSeen(requests);
    setMode("existing");
    setDraft(draftFromDoc(ctx.doc, "structure"));
    setOpen(true);
  }

  const fresh = mode === "fresh";
  // An exam was opened from a file meanwhile (a double-click in Windows started Nerdy): nothing to set up any more.
  if (open && fresh && !ctx.shell.startedFresh) setOpen(false);
  const go = (step: Step) => setDraft((d) => ({ ...d, step }));

  // A new exam is a blank page with these settings; an existing one keeps its content (a copy goes to history first).
  const finish = (d: Draft) => {
    const chrome = chromeOf(d);
    const next = fresh ? examFromLayout(templateById("blank-fr"), d.marginId, chrome, ctx.t) : applyChrome(ctx.doc, d.marginId, chrome, ctx.t);
    ctx.shell.applyDoc(next, !fresh);
    setOpen(false);
  };

  // ✕ / Esc / "Custom": a first run gets a blank page; otherwise the exam stays as it is.
  const cancel = () => (fresh ? finish({ ...draft, build: "none" }) : setOpen(false));
  const cancelRef = useRef(cancel);
  useEffect(() => {
    cancelRef.current = cancel;
  });

  // Focus the main button of each step.
  useEffect(() => {
    if (open) document.querySelector<HTMLElement>("[data-onboarding-dialog] [data-autofocus]")?.focus();
  }, [draft.step, open]);

  // Lock page scroll, Esc cancels, Tab stays inside the window.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelRef.current();
      } else if (e.key === "Tab") {
        const nodes = [...document.querySelectorAll<HTMLElement>("[data-onboarding-dialog] button:not(:disabled), [data-onboarding-dialog] input")];
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const at = document.activeElement as HTMLElement;
        const target = e.shiftKey && at === first ? last : !e.shiftKey && at === last ? first : !nodes.includes(at) ? first : null;
        if (target) {
          e.preventDefault();
          target.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;
  const t = ctx.t;
  const linkBtn = "text-sm font-medium text-indigo-700 underline-offset-2 hover:underline";
  const primaryBtn = "rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40";

  let body;
  let footer;
  if (draft.step === "welcome") {
    body = (
      <div className="flex flex-col items-center gap-6 py-4 text-center">
        <h2 className="text-2xl font-bold text-ink">{t("Welcome to Nerdy")}</h2>
        <p className="max-w-xl text-base leading-relaxed text-muted">
          {t("One quick choice will set up your paper. You can change everything later.")}
        </p>
        <svg width="120" height="160" viewBox="0 0 120 160" aria-hidden="true" className="mt-2">
          <rect x="1.5" y="1.5" width="117" height="157" rx="6" fill="#fff" stroke="#0071e3" strokeWidth="2.5" />
          <rect x="18" y="20" width="84" height="3" rx="1.5" fill="#0071e3" />
          <rect x="18" y="30" width="84" height="2" rx="1" fill="#c6dff9" />
          {[52, 60, 68].map((y) => (
            <rect key={y} x="18" y={y} width="84" height="2" rx="1" fill="#c6dff9" />
          ))}
          <rect x="18" y="68" width="50" height="2" rx="1" fill="#c6dff9" />
          {[90, 98, 106].map((y) => (
            <rect key={y} x="18" y={y} width="84" height="2" rx="1" fill="#c6dff9" />
          ))}
          <rect x="18" y="138" width="40" height="3" rx="1.5" fill="#0071e3" />
        </svg>
      </div>
    );
    footer = (
      <>
        {/* (no "Custom" link: it was not clear what it did — ✕ still closes the window on a blank page) */}
        <span />
        <button type="button" data-autofocus onClick={() => go("structure")} className={primaryBtn}>
          {t("Get started")}
        </button>
      </>
    );
  } else {
    body = (
      <>
        <h2 className="text-2xl font-bold text-ink">{t("Page structure")}</h2>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SIMPLE_BUILDS.map((b) => (
            <BuildCard
              key={b.id}
              ctx={ctx}
              name={b.nameKey}
              description={DESCRIPTIONS[b.id]}
              recommended={b.recommended}
              selected={draft.build === b.id}
              header={b.id === "header-footer" || b.id === "header-only"}
              footer={b.id === "header-footer" || b.id === "footer-only"}
              onSelect={() => setDraft((d) => ({ ...d, build: b.id }))}
            />
          ))}
        </div>
        {/* Law of common region: each band gets one shaded box holding everything about it (where it goes, what it looks like). */}
        {wantsHeader(draft.build) && (
          <BandRegion title={t("Header")} band="top">
            <ChromePicker ctx={ctx} label="Style" items={headerTemplates} value={draft.headerId} onChange={(headerId) => setDraft((d) => ({ ...d, headerId }))} />
          </BandRegion>
        )}
        {wantsFooter(draft.build) && (
          <BandRegion title={t("Footer")} band="bottom">
            <ChromePicker ctx={ctx} label="Text" items={footerTemplates} value={draft.footerId} onChange={(footerId) => setDraft((d) => ({ ...d, footerId }))} />
          </BandRegion>
        )}
      </>
    );
    footer = (
      <>
        <button type="button" onClick={() => go("welcome")} className={linkBtn}>
          {t("Back")}
        </button>
        <button type="button" data-autofocus onClick={() => finish(draft)} className={primaryBtn}>
          {fresh ? t("Create exam") : t("Apply")}
        </button>
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("Configure page layout")}
        data-onboarding-dialog
        className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {/* Nerdy's cat, the same picture as the app's icon (public/brand/nerdy-cat.png) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/nerdy-cat.png" width={32} height={32} alt="" aria-hidden="true" draggable={false} className="size-8 shrink-0 rounded-[8px]" />
            <span className="text-lg font-bold text-indigo-700">Nerdy</span>
          </div>
          <button
            type="button"
            onClick={cancel}
            title={t("Close (Esc)")}
            aria-label={t("Close (Esc)")}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-subtle text-muted hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto py-6">{body}</div>

        <div className="-mx-6 flex flex-col gap-5 border-t border-line px-6 pt-5 sm:-mx-8 sm:px-8">
          <div className="flex items-center justify-between gap-3">{footer}</div>
        </div>
      </div>
    </div>
  );
}
