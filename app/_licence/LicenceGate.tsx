"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import WindowButtons from "@/app/_components/window-buttons/WindowButtons";
import { APP_LANGS, loadAppLang, saveAppLang, subscribeAppLang, type AppLang } from "@/app/_lang/appLang";
import { isTauri } from "@/app/_lib/isTauri";
import UpdateBar from "@/app/_update/UpdateBar";
import {
  activateLicence,
  closeLicenceDialog,
  formatDay,
  graceLeft,
  isLabRoute,
  licenceServerSnapshot,
  licenceSnapshot,
  noticeOf,
  openLicenceDialog,
  recheckLicence,
  startLicence,
  subscribeLicence,
  type ActivationError,
  type LicenceStatus,
} from "./licence";
import { LICENCE_STRINGS, fill, type LicenceStrings } from "./strings";

// Wraps every page (app/layout.tsx). In the desktop app: no activated key → the activation screen instead of the page
// (activating needs the internet once); an ended licence, or one not checked online for too long → the Labs are closed and
// the exam editor is read-only (useExam asks canEdit()); a floating notice near the end, in the grace days, while read-only
// and when a check online is due (with "Check now"); the licence window (File → Licence…, or Renew on the notice); the
// update bar (app/_update/UpdateBar.tsx).
// On the dev server in a browser it only passes the page through; a built app in a browser shows nothing.

function useLang() {
  const lang = useSyncExternalStore<AppLang>(subscribeAppLang, loadAppLang, () => "en");
  return { lang, s: LICENCE_STRINGS[lang], dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const) };
}

export default function LicenceGate({ children }: { children: ReactNode }) {
  const snap = useSyncExternalStore(subscribeLicence, licenceSnapshot, licenceServerSnapshot);
  const path = usePathname() ?? "/";
  useEffect(startLicence, []);

  if (snap.mode === "open") return <>{children}</>;
  if (snap.mode === "checking") return <div className="h-full bg-canvas" />;
  if (snap.mode === "locked") return snap.status ? <ActivationScreen status={snap.status} /> : <div className="h-full bg-canvas" />;
  const lab = snap.mode === "read-only" && isLabRoute(path);
  return (
    <>
      {lab ? <LabLocked /> : children}
      {snap.status && !lab && <Notice status={snap.status} nudge={snap.nudge} />}
      {/* the updates (app/_update): only once the app may work; the server answers licensed copies only */}
      <UpdateBar />
      {snap.dialog && snap.status && <LicenceDialog status={snap.status} />}
    </>
  );
}

// ---- pieces ----

function MachineCode({ code, s }: { code: string; s: LicenceStrings }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium text-muted">{s.machineLabel}</div>
      <div className="flex items-center gap-2 rounded-xl bg-subtle px-3 py-2">
        <code dir="ltr" data-testid="licence-machine" className="flex-1 select-all font-mono text-[17px] font-semibold tracking-[0.04em] whitespace-nowrap text-ink">
          {code || "—"}
        </code>
        <button type="button" onClick={copy} disabled={!code} className="rounded-lg bg-track px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-track-hover disabled:opacity-40">
          {copied ? s.copied : s.copy}
        </button>
      </div>
    </div>
  );
}

const ERRORS: Record<ActivationError, keyof LicenceStrings> = {
  format: "errFormat",
  signature: "errSignature",
  "other-machine": "errOtherMachine",
  expired: "errExpired",
  blocked: "errBlocked",
  offline: "errOffline",
  server: "errServer",
};

function KeyForm({ s, onDone, autoFocus }: { s: LicenceStrings; onDone?: () => void; autoFocus?: boolean }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ActivationError | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const err = await activateLicence(key);
      setError(err);
      if (!err) onDone?.();
    } catch {
      setError("server");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-2">
      <label className="block">
        <span className="mb-1.5 block text-[12px] font-medium text-muted">{s.keyLabel}</span>
        <textarea
          // the key reads left to right; the hint while it is empty, in the interface's direction
          dir={key ? "ltr" : undefined}
          data-testid="licence-key"
          autoFocus={autoFocus}
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            setError(null);
          }}
          rows={3}
          spellCheck={false}
          placeholder={s.keyPlaceholder}
          className="w-full resize-none rounded-xl bg-subtle px-3 py-2 font-mono text-[12px] leading-relaxed break-all text-ink outline-none placeholder:font-sans placeholder:text-faint focus:ring-2 focus:ring-accent"
        />
      </label>
      {error && (
        <p role="alert" data-testid="licence-error" className="text-[13px] font-medium text-[#d8432f]">
          {s[ERRORS[error]]}
        </p>
      )}
      <button
        type="submit"
        data-testid="licence-activate"
        disabled={!key.trim() || busy}
        className="w-full rounded-xl bg-accent py-2.5 text-[14px] font-semibold text-white hover:brightness-110 disabled:opacity-40"
      >
        {busy ? s.activating : s.activate}
      </button>
    </form>
  );
}

function LangPicker({ lang }: { lang: AppLang }) {
  return (
    <div dir="ltr" className="flex gap-0.5 rounded-lg bg-track p-0.5">
      {APP_LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          onClick={() => saveAppLang(l.value)}
          className={`rounded-md px-2.5 py-1 text-[12px] font-medium ${lang === l.value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

function WindowChrome({ s }: { s: LicenceStrings }) {
  if (!isTauri()) return null;
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[59] h-[18px]" data-tauri-drag-region="" aria-hidden="true" />
      <WindowButtons
        labels={{ minimize: s.minimize, maximize: s.maximize, restore: s.restore, close: s.closeWindow }}
        className="fixed top-1 right-1.5 z-[60]"
      />
    </>
  );
}

function Wordmark() {
  return <div className="text-[26px] font-semibold tracking-tight text-ink">Nerdy</div>;
}

/** No valid key: the whole window. */
function ActivationScreen({ status }: { status: LicenceStatus }) {
  const { lang, s, dir } = useLang();
  const lost = { freed: s.lostFreed, moved: s.lostMoved, blocked: s.lostBlocked };
  const before = status.state === "invalid" ? s.wasInvalid : status.state === "other-machine" ? s.wasOtherMachine : status.lost ? lost[status.lost] : null;
  return (
    <div dir={dir} lang={lang} className="fixed inset-0 flex items-center justify-center overflow-auto bg-canvas p-6" data-testid="licence-activation">
      <WindowChrome s={s} />
      <div className="w-full max-w-[440px] space-y-5 rounded-2xl bg-surface p-7 shadow-[0_10px_40px_rgb(0_0_0/0.08)]">
        <div className="flex items-center justify-between gap-3">
          <Wordmark />
          <LangPicker lang={lang} />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-[20px] font-semibold text-ink">{s.activateTitle}</h1>
          <p className="text-[14px] leading-relaxed text-muted">{s.activateLead}</p>
        </div>
        {before && (
          <p data-testid="licence-before" className="rounded-xl bg-accent-soft px-3 py-2 text-[13px] text-ink">
            {before}
          </p>
        )}
        <KeyForm s={s} autoFocus />
        <p className="text-[12px] leading-relaxed text-faint">{s.howToBuy}</p>
      </div>
    </div>
  );
}

/** A Lab while the licence is read-only. */
function LabLocked() {
  const { lang, s, dir } = useLang();
  return (
    <div dir={dir} lang={lang} className="fixed inset-0 flex items-center justify-center bg-canvas p-6" data-testid="licence-lab-locked">
      <WindowChrome s={s} />
      <div className="w-full max-w-[420px] space-y-4 rounded-2xl bg-surface p-7 text-center shadow-[0_10px_40px_rgb(0_0_0/0.08)]">
        <h1 className="text-[19px] font-semibold text-ink">{s.labLockedTitle}</h1>
        <p className="text-[14px] leading-relaxed text-muted">{s.labLockedLead}</p>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={openLicenceDialog} className="rounded-xl bg-accent py-2.5 text-[14px] font-semibold text-white hover:brightness-110">
            {s.renew}
          </button>
          {/* a full load: the start screen is a page of its own, and nothing of the Lab is kept. (Inline style: the
              global link rule in globals.css is unlayered and beats the utility classes.) */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" style={{ color: "var(--color-ink)", textDecoration: "none" }} className="rounded-xl bg-track py-2.5 text-[14px] font-medium hover:bg-track-hover">
            {s.backHome}
          </a>
        </div>
      </div>
    </div>
  );
}

/** The floating notice: near the end, in the grace days, while read-only, when a check online is due. A refused edit
 *  (nudge) brings it back. */
function Notice({ status, nudge }: { status: LicenceStatus; nudge: number }) {
  const { lang, s, dir } = useLang();
  const kind = noticeOf(status);
  const [hidden, setHidden] = useState(false);
  const [flash, setFlash] = useState(false);
  const [checking, setChecking] = useState(false);
  const [offline, setOffline] = useState(false);
  const firstNudge = useRef(nudge);
  useEffect(() => {
    if (nudge === firstNudge.current) return;
    setHidden(false);
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(t);
  }, [nudge]);
  if (!kind || hidden || status.expires === null) return null;
  const date = formatDay(status.expires, lang);
  const left = graceLeft(status);
  const text =
    kind === "remind"
      ? fill(s.remind, { date })
      : kind === "grace"
        ? fill(left > 0 ? s.grace : s.graceLast, { date, n: left })
        : kind === "check"
          ? s.check
          : kind === "check-soon"
            ? fill(s.checkSoon, { n: Math.max(0, (status.offlineLeft ?? 0) + 1) })
            : kind === "clock"
              ? s.clock
              : s.readOnly;
  const isCheck = kind === "check" || kind === "check-soon" || kind === "clock";
  const checkNow = async () => {
    setChecking(true);
    setOffline(false);
    const r = await recheckLicence(true);
    setChecking(false);
    setOffline(r === "offline");
  };
  return (
    <div
      dir={dir}
      lang={lang}
      role="status"
      data-testid="licence-notice"
      data-kind={kind}
      className={`fixed bottom-4 start-4 z-[70] flex max-w-[460px] items-center gap-3 rounded-2xl bg-pop py-2.5 ps-4 pe-2 text-[13px] leading-snug text-white shadow-lg backdrop-blur transition-transform duration-300 ${flash ? "scale-[1.04] ring-2 ring-accent" : ""}`}
    >
      <span className="flex-1">
        {text}
        {offline && <span className="mt-0.5 block text-white/70" data-testid="licence-still-offline">{s.stillOffline}</span>}
      </span>
      {isCheck ? (
        <button type="button" onClick={checkNow} disabled={checking} data-testid="licence-check-now" className="shrink-0 rounded-lg bg-white/15 px-3 py-1.5 font-semibold hover:bg-white/25 disabled:opacity-60">
          {checking ? s.checkingNow : kind === "clock" ? s.checkAgain : s.checkNow}
        </button>
      ) : (
        <button type="button" onClick={openLicenceDialog} className="shrink-0 rounded-lg bg-white/15 px-3 py-1.5 font-semibold hover:bg-white/25">
          {s.renew}
        </button>
      )}
      <button type="button" onClick={() => setHidden(true)} aria-label={s.close} className="grid size-7 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/15 hover:text-white">
        <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
          <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" />
        </svg>
      </button>
    </div>
  );
}

/** File → Licence…, or Renew: who it is for, until when, when it was last confirmed online, this computer's code (for
 *  help), a new key. */
function LicenceDialog({ status }: { status: LicenceStatus }) {
  const { lang, s, dir } = useLang();
  const [entering, setEntering] = useState(status.state !== "active");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeLicenceDialog();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-6" onMouseDown={(e) => e.target === e.currentTarget && closeLicenceDialog()}>
      <div dir={dir} lang={lang} role="dialog" aria-modal="true" aria-label={s.licenceTitle} data-testid="licence-dialog" className="w-full max-w-[420px] space-y-4 rounded-2xl bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-ink">{s.licenceTitle}</h2>
          <button type="button" onClick={closeLicenceDialog} className="rounded-lg px-2.5 py-1 text-[13px] text-muted hover:bg-hover hover:text-ink">
            {s.close}
          </button>
        </div>
        {status.name && (
          <dl className="space-y-1 rounded-xl bg-subtle px-3 py-2.5 text-[13px]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{s.licensedTo}</dt>
              <dd className="font-medium text-ink">{status.name}</dd>
            </div>
            {status.expires !== null && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{s.validUntil}</dt>
                <dd className="font-medium text-ink">{formatDay(status.expires, lang)}</dd>
              </div>
            )}
            {status.checked !== null && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{s.lastConfirmed}</dt>
                <dd className="font-medium text-ink">{formatDay(status.checked, lang)}</dd>
              </div>
            )}
          </dl>
        )}
        <MachineCode code={status.machine} s={s} />
        {entering ? (
          <KeyForm s={s} autoFocus onDone={closeLicenceDialog} />
        ) : (
          <button type="button" onClick={() => setEntering(true)} className="w-full rounded-xl bg-track py-2.5 text-[14px] font-medium text-ink hover:bg-track-hover">
            {s.enterNewKey}
          </button>
        )}
        {status.state !== "active" && <p className="text-[12px] leading-relaxed text-faint">{s.howToBuy}</p>}
      </div>
    </div>
  );
}
