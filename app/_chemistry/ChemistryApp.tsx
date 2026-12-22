"use client";

import "./chemistry.css";
import { useEffect, useMemo, useState } from "react";
import { loadAutosave, startAutosave } from "./core/autosave";
import { fileState } from "./core/labFiles";
import { startKeeping } from "./core/library";
import { startClock } from "./core/clock";
import { labStore } from "./core/store";
import { shown as onScreen } from "./core/shown";
import { useLab } from "./core/useLab";
import { I18nCtx, dirOf, makeT, saveLang, useLang, type I18n } from "./i18n";
import { Bench } from "./ui/Bench";
import { Properties } from "./ui/Properties";
import { Shelf } from "./ui/Shelf";
import { TopBar } from "./ui/TopBar";
import { usePanels } from "./ui/layout";
import { openDoubleClicked } from "./ui/fileActions";
import { FileDialogs } from "./ui/FileDialogs";
import { registerOpener } from "@/app/_labkit/openers";
import { loadTheme, saveTheme, type Theme } from "./ui/theme";
import { autosaveFileOf, ModeCtx, type LabMode } from "./ui/mode";

/** The chemistry lab: the top bar, then Properties (start side), the bench, and the shelf (end side). In Arabic the whole
 *  layout mirrors. The bench kept last time is opened first; then every change is kept. The clock runs while the lab is
 *  open; it only moves time while playing. `mode`: the 3D lab or the 2D one (diagrams): only the bench differs. */
export default function ChemistryApp({ mode = "2d" }: { mode?: LabMode }) {
  const snap = useLab();
  const lang = useLang();
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const [fitTick, setFitTick] = useState(0);
  const shown = usePanels();

  useEffect(() => startClock(labStore, undefined, undefined, onScreen.byClock), []);
  useEffect(() => {
    let stop: (() => void) | null = null;
    let gone = false;
    void loadAutosave(autosaveFileOf(mode)).then((saved) => {
      if (gone) return;
      if (saved) {
        labStore.actions.load(saved.bench, saved.clock);
        setFitTick((n) => n + 1); // show what was on it
      }
      fileState.set({ saved: labStore.getSnapshot().bench });
      // kept only once the old bench is back, so an empty bench never overwrites it; and kept in My labs
      const a = startAutosave(labStore, undefined, autosaveFileOf(mode));
      const b = startKeeping(labStore);
      const c = registerOpener("chemistry", (f) => openDoubleClicked(f).then(() => setFitTick((n) => n + 1)));
      stop = () => {
        c();
        a();
        b();
      };
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [mode]);

  const i18n = useMemo<I18n>(() => ({ lang, t: makeT(lang), setLang: saveLang }), [lang]);

  const toggleTheme = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    saveTheme(next);
    setTheme(next);
  };

  return (
    <ModeCtx.Provider value={mode}>
      <I18nCtx.Provider value={i18n}>
        <div
          className="chem flex h-screen flex-col overflow-hidden select-none"
          dir={dirOf(lang)}
          lang={lang}
          data-chem-theme={theme}
          data-testid="chemistry"
          data-lab={mode}
        >
          <TopBar snap={snap} theme={theme} onTheme={toggleTheme} onFit={() => setFitTick((n) => n + 1)} />
          <FileDialogs snap={snap} onOpened={() => setFitTick((n) => n + 1)} />
          <main className="flex min-h-0 flex-1">
            {shown.props && <Properties snap={snap} />}
            <Bench snap={snap} fitTick={fitTick} dark={theme === "dark"} />
            {shown.shelf && <Shelf level={snap.bench.level} />}
          </main>
        </div>
      </I18nCtx.Provider>
    </ModeCtx.Provider>
  );
}
