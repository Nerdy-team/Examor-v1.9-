"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadAppLang, subscribeAppLang, type AppLang } from "@/app/_lang/appLang";
import { isTauri } from "@/app/_lib/isTauri";
import { fill } from "@/app/_licence/strings";
import { barShown, installUpdate, notesFor, putOff, startUpdates, subscribeUpdate, updateServerSnapshot, updateSnapshot } from "./update";
import { UPDATE_STRINGS, type UpdateStrings } from "./strings";

// The update bar (update.ts): one row in the bottom corner, opposite the licence notice. "Update now" / "Later"; the notes
// and why it is required (or why Nerdy goes back) open above the row. A required update has only "Update now", and an
// edit refused meanwhile makes the bar flash and open its details. Shown in the desktop app when the licence lets
// the app work (LicenceGate draws it).

async function askLoseChanges(s: UpdateStrings): Promise<boolean> {
  if (!isTauri()) return window.confirm(s.notSaved);
  const { ask } = await import("@tauri-apps/plugin-dialog");
  return ask(s.notSaved, { title: "Nerdy", kind: "warning", okLabel: s.updateAnyway, cancelLabel: s.cancel });
}

export default function UpdateBar() {
  const snap = useSyncExternalStore(subscribeUpdate, updateSnapshot, updateServerSnapshot);
  const lang = useSyncExternalStore<AppLang>(subscribeAppLang, loadAppLang, () => "en");
  const s = UPDATE_STRINGS[lang];
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const firstNudge = useRef(snap.nudge);
  useEffect(startUpdates, []);
  useEffect(() => {
    if (snap.nudge === firstNudge.current) return;
    // (an edit refused while a required update waits: the bar says why)
    setDetailsOpen(true);
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(t);
  }, [snap.nudge]);

  const offer = snap.offer;
  if (!offer || !barShown(snap)) return null;
  const notes = notesFor(offer.texts, lang);
  const why = offer.kind === "back" ? fill(s.back, { current: offer.current, version: offer.version }) : offer.required ? s.required : "";
  const busy = snap.phase === "saving" || snap.phase === "downloading" || snap.phase === "installing";
  const pct = snap.progress?.total ? Math.min(100, Math.round((snap.progress.done / snap.progress.total) * 100)) : null;
  const title =
    snap.phase === "saving"
      ? s.saving
      : snap.phase === "downloading"
        ? pct === null
          ? s.downloadingPlain
          : fill(s.downloading, { pct })
        : snap.phase === "installing"
          ? s.installing
          : snap.phase === "failed"
            ? s.failed
            : offer.kind === "back"
              ? fill(s.backTitle, { version: offer.version })
              : fill(offer.required ? s.requiredTitle : s.ready, { version: offer.version });
  const open = detailsOpen && !!(why || notes);

  // One row (it must not cover the page's own buttons in the corner); the longer text opens above it.
  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
      role="status"
      data-testid="update-bar"
      data-required={offer.required ? "1" : "0"}
      data-kind={offer.kind}
      className={`fixed bottom-4 end-4 z-[70] max-w-[min(480px,calc(100vw-2rem))] rounded-2xl bg-pop text-[13px] leading-snug text-white shadow-lg backdrop-blur transition-transform duration-300 ${flash ? "scale-[1.04] ring-2 ring-accent" : ""}`}
    >
      {open && (
        <div data-testid="update-details" className="max-h-48 space-y-2 overflow-auto border-b border-white/10 px-4 pt-3 pb-2.5">
          {why && (
            <p data-testid="update-why" className="text-white/85">
              {why}
            </p>
          )}
          {notes && (
            <p data-testid="update-notes" className="rounded-lg bg-white/10 px-3 py-2 whitespace-pre-line text-white/90">
              {notes}
            </p>
          )}
        </div>
      )}
      <div className="flex items-center gap-2 py-2 ps-4 pe-2">
        <span data-testid="update-status" data-phase={snap.phase} className={`min-w-0 flex-1 font-semibold ${snap.phase === "failed" ? "" : "whitespace-nowrap"}`}>
          {title}
        </span>
        {(why || notes) && !busy && (
          <button type="button" data-testid="update-whats-new" onClick={() => setDetailsOpen((o) => !o)} className="shrink-0 rounded-lg px-2.5 py-1.5 text-white/80 hover:bg-white/15 hover:text-white">
            {open ? s.hideNotes : notes ? s.whatsNew : s.details}
          </button>
        )}
        {!offer.required && !busy && (
          <button type="button" data-testid="update-later" onClick={putOff} className="shrink-0 rounded-lg bg-white/15 px-3 py-1.5 font-semibold hover:bg-white/25">
            {s.later}
          </button>
        )}
        <button
          type="button"
          data-testid="update-now"
          disabled={busy}
          onClick={() => void installUpdate(() => askLoseChanges(s))}
          className="shrink-0 rounded-lg bg-white px-3 py-1.5 font-semibold text-[#1d1d1f] hover:bg-white/90 disabled:opacity-60"
        >
          {snap.phase === "failed" ? s.tryAgain : s.updateNow}
        </button>
      </div>
      {snap.phase === "downloading" && (
        <div className="mx-4 mb-2 h-1 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
          <div className="h-full rounded-full bg-white transition-[width] duration-200" style={{ width: `${pct ?? 8}%` }} />
        </div>
      )}
    </div>
  );
}
