"use client";

import { ArrowLeft, ChartLine, ChevronDown, Gauge, House, LayoutGrid, Maximize, Minimize, PanelLeftClose, PanelLeftOpen, PanelRightOpen, Pause, Play, Redo2, RotateCcw, Save, Scan, SkipBack, StepBack, StepForward, Table, Timer, TriangleAlert, Undo2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { renderGraphSvg } from "@/app/_lib/graph/svg";
import { svgUrl } from "@/app/_lib/library";
import { applyTheme, loadThemeMode } from "@/app/_lib/theme";
import { enterFullscreen, exitFullscreen } from "@/app/_labkit/fullscreen";
import { InkBar, InkLayer, type InkMode } from "@/app/_components/ink/LabInk";
import { useEraserTool } from "@/app/_lib/ink/useEraserTool";
import { useInkTools } from "@/app/_lib/ink/useInkTools";
import { parseVecId, removeVec, vecNow } from "./vectors";
import { followSurfaces, isSurface, linkSurfaces, regroupTracks, withGroupsNotTracks } from "./links";
import { connectClick, copyOf, dragHandle, duplicate, fitView, followView, makePiece, moveMany, paste, pinLaunch, placePiece, placeTool, removeElements, setGroup, setOrigin, studyOf, withGroups, type ConnectState } from "./edit";
import { Sim, checkSetup } from "./engine";
import { cellsAsText, downloadCsv, downloadPng, downloadSvg, graphAsset, graphConfig, motionCols, motionDefaults, motionPicture, pictureAsset, saveToLibrary, scenePicture, tableAsset, tableCells } from "./exporter";
import { registerOpener } from "@/app/_labkit/openers";
import { APP_LANGS, saveAppLang, useAppLang } from "@/app/_lang/appLang";
import { LabCtx, makeT } from "./i18n";
import { addVersion, exportExperiment, forgetLast, importExperiment, keepExperiment, lastOpened, listExperiments, listVersions, loadExperiment, loadPieces, readExperiment, rememberLast, removeExperiment, savePieces, type ExpInfo, type ExpVersion, type Piece } from "./labStore";
import Properties, { ConditionsPane, ObstaclesPane, type PanelApi } from "./Properties";
import { blankExperiment, openReadyMade, uid, type ReadyMade } from "./presets";
import Scene from "./Scene";
import { LEVELS, SCENES, minZoom } from "./scenes";
import StartScreen from "./StartScreen";
import { BuildBox, ReadyMadeSetups } from "./Toolbox";
import { Btn, Field, IconBtn, Pane, Seg, Select } from "./ui";

/** the width the box on the right of the scene covers (it stands 12 px from the edge, 300 px wide) */
const BOX_COVER = 312;
/** the floating time controls: the look of the editor's tool bar at the bottom of the worksheet */
const RUN_BAR = "lab-glass pointer-events-auto flex items-center gap-0.5 rounded-[14px] p-1.5";
const runBtn = (main: boolean) =>
  `grid size-8 shrink-0 place-items-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35 ${main ? "rounded-full bg-accent text-white shadow-[0_1px_3px_rgb(0_0_0/0.18)] hover:brightness-110" : "rounded-[9px] text-ink hover:bg-hover disabled:hover:bg-transparent"}`;
import { EnergyView, ExportTools, FloatingWindow, GraphView, InstrumentsView, MotionView, TableView, type WindowActions } from "./Windows";
import type { Element, Experiment, LabWindow, SceneKind, Vec, WindowType } from "./types";

// Examor Lab, preview page (/lab). A separate section from exam making: build a mechanics experiment piece by piece, run it,
// watch its data. The screen keeps the exam editor's arrangement: top bar, toolbox on the left, scene in the middle,
// properties on the right, time controls under the scene, floating windows for the table and graphs.

/** room taken by the Conditions box over the scene (its width and margins), in the projectile experiment */
const CONDITIONS_W = 324;
// the Workbench box folded away (kept for the next visit: a convenience of this browser only)
const BOX_HIDDEN_KEY = "examor.lab.workbenchHidden";
function loadBoxHidden() {
  try {
    return localStorage.getItem(BOX_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}
const WIN_SIZE: Record<WindowType, [number, number]> = { graph: [470, 300], table: [400, 300], instruments: [300, 230], energy: [250, 240], motion: [640, 480] };

/** A new view of the scene. Fitted (the whole setup in view, an experiment opened): the vectors have the length their scale
 *  says at this zoom. Zoomed by the teacher: they grow and shrink with the picture, from the zoom of the scale (the first zoom
 *  of an experiment that has none yet takes the zoom it had). */
function viewTo(e: Experiment, view: Experiment["view"], fitted = false): Experiment {
  if (fitted) return { ...e, view, display: { ...e.display, vecZoom: view.zoom } };
  if (e.display.vecZoom === undefined && view.zoom !== e.view.zoom) return { ...e, view, display: { ...e.display, vecZoom: e.view.zoom } };
  return { ...e, view };
}

function physicsKey(e: Experiment) {
  return JSON.stringify({
    v: 1,
    scene: e.scene,
    g: e.g,
    air: e.air,
    bounce: e.bounce,
    duration: e.duration,
    dt: e.dt ?? null,
    stopOnLanding: !!e.stopOnLanding,
    landing: e.landing ?? null,
    readyMade: e.readyMade ?? null,
    changes: e.changes,
    elements: e.elements.map((x) => (x.kind === "body" ? { ...x, show: {}, label: "", chronoName: "", group: "" } : x.kind === "ruler" || x.kind === "stopwatch" || x.kind === "protractor" || x.kind === "dynamometer" ? { id: x.id, kind: x.kind } : { ...x, group: "" })),
  });
}

interface MenuItem {
  label: string;
  hint?: string;
  run?: () => void;
  disabled?: boolean;
  check?: boolean;
  sep?: boolean;
  danger?: boolean;
}

function MenuList({ items, close }: { items: MenuItem[]; close: () => void }) {
  return (
    <div role="menu" className="lab-menu min-w-[240px] rounded-xl p-1.5">
      {items.map((it, i) =>
        it.sep ? (
          <div key={i} className="mx-2.5 my-1 h-px bg-line" />
        ) : (
          <button
            key={i}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            onClick={() => {
              close();
              it.run?.();
            }}
            className={`group flex min-h-7 w-full items-center gap-2 rounded-md px-2 py-1 text-start text-[13px] hover:bg-accent hover:text-white disabled:opacity-40 disabled:hover:bg-transparent ${it.danger ? "text-(--lab-red) disabled:hover:text-(--lab-red)" : "text-ink disabled:hover:text-ink"}`}
          >
            <span className="w-3.5 shrink-0 text-[12px] font-semibold">{it.check ? "✓" : ""}</span>
            <span className="flex-1">{it.label}</span>
            {it.hint && <span className="text-[12px] text-faint group-hover:text-white/80">{it.hint}</span>}
          </button>
        ),
      )}
    </div>
  );
}

function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`flex h-7 items-center gap-1 rounded-md px-2.5 text-[13px] font-medium text-ink transition-colors ${open ? "bg-hover" : "hover:bg-hover"}`}>
        {label}
        <ChevronDown size={12} strokeWidth={2.2} className="text-faint" />
      </button>
      {open && (
        <div className="absolute start-0 top-8 z-50">
          <MenuList items={items} close={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="lab-scrim fixed inset-0 z-[80] grid place-items-center p-6" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title} className={`lab-sheet flex max-h-full ${wide ? "w-[720px]" : "w-[420px]"} max-w-full flex-col overflow-hidden rounded-[14px]`}>
        <div className="flex h-12 shrink-0 items-center ps-5 pe-3">
          <span className="flex-1 text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</span>
          <button type="button" onClick={onClose} aria-label="×" className="grid h-7 w-7 place-items-center rounded-full bg-subtle text-muted transition-colors hover:bg-hover hover:text-ink">
            <X size={14} strokeWidth={2.4} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-5 pt-1 pb-5">{children}</div>
      </div>
    </div>
  );
}

// The question before leaving an experiment with changes: a small sheet that pops in, its choices one under the other
// (Save first, as Enter does; Escape or a click outside cancels).
function LeaveSheet(p: { title: string; text: string; name: string; save: string; discard: string; cancel: string; onSave: () => void; onDiscard: () => void; onCancel: () => void }) {
  const { onCancel } = p;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onCancel]);
  return (
    <div className="lab-scrim lab-scrim-in fixed inset-0 z-[80] grid place-items-center p-6" onPointerDown={(e) => e.target === e.currentTarget && p.onCancel()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="leave-title" aria-describedby="leave-text" className="lab-sheet lab-pop w-[340px] max-w-full rounded-[20px] px-6 pt-7 pb-5 text-center">
        <div className="lab-leave-icon mx-auto grid h-12 w-12 place-items-center rounded-full">
          <Save size={22} strokeWidth={2} />
        </div>
        <h2 id="leave-title" className="mt-4 text-[17px] font-semibold tracking-[-0.015em] text-ink">
          {p.title}
        </h2>
        {p.name && <p className="mt-1 truncate text-[13px] font-medium text-ink/80">{p.name}</p>}
        <p id="leave-text" className="mt-2 text-[13px] leading-relaxed text-muted">
          {p.text}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" autoFocus onClick={p.onSave} className="h-10 rounded-[11px] bg-accent text-[14px] font-semibold text-white transition-[filter,transform] outline-none hover:brightness-110 focus-visible:ring-[3px] focus-visible:ring-accent/40 active:scale-[0.98]">
            {p.save}
          </button>
          <button type="button" onClick={p.onDiscard} className="h-10 rounded-[11px] bg-(--lab-red-soft) text-[14px] font-semibold text-(--lab-red) transition-[filter,transform] outline-none hover:brightness-95 focus-visible:ring-[3px] focus-visible:ring-(--lab-red)/30 active:scale-[0.98]">
            {p.discard}
          </button>
          <button type="button" onClick={p.onCancel} className="h-10 rounded-[11px] text-[14px] font-medium text-muted transition-colors outline-none hover:bg-hover hover:text-ink focus-visible:ring-[3px] focus-visible:ring-accent/40">
            {p.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

type Dialog = { kind: "piece"; ids: string[] } | { kind: "versions"; list: ExpVersion[] } | { kind: "export"; what: "setup" | "chrono" } | { kind: "keys" } | { kind: "name"; then: "copy" | "file" } | { kind: "leave"; then: () => void };

/** What counts as a change to save: everything but where the view is (zooming and moving the view is not a change) */
const savedKeyOf = (e: Experiment) => JSON.stringify({ ...e, view: null });

export default function LabApp() {
  const lang = useAppLang();
  const t = useMemo(() => makeT(lang), [lang]);
  const ctx = useMemo(() => ({ lang, t }), [lang, t]);
  const [ready, setReady] = useState(false);
  const [exp, setExpRaw] = useState<Experiment | null>(null);
  // every change goes through here: the projectile keeps its launch point and its axes at O
  const setExp = useCallback((next: Experiment | null | ((e: Experiment | null) => Experiment | null)) => setExpRaw((cur) => {
    const e = typeof next === "function" ? next(cur) : next;
    return e ? pinLaunch(e) : e;
  }), []);
  const [list, setList] = useState<ExpInfo[]>([]);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [past, setPast] = useState<Experiment[]>([]);
  const [future, setFuture] = useState<Experiment[]>([]);
  const dragBase = useRef<Experiment | null>(null);
  // the Draw tool over the scene: which of its tools is in hand (null: the scene's own pointer), how each draws
  const [inkMode, setInkMode] = useState<InkMode | null>(null);
  const inkTools = useInkTools();
  const eraserTool = useEraserTool();
  const eraseBase = useRef<Experiment | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [connect, setConnect] = useState<ConnectState | null>(null);
  const [clip, setClip] = useState<Element[]>([]);
  const [time, setTimeState] = useState(0);
  const timeRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [, setComputed] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "failed">("saved");
  // nothing is saved by itself: the experiment as it was last saved (Ctrl+S, File → Save), null when it never was
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  const [order, setOrder] = useState<string[]>([]);
  const [full, setFull] = useState(false);
  const [cardOpen, setCardOpen] = useState(true);
  // the side panel of the projectile experiment can be hidden (remembered on this computer)
  const [sideOn, setSideOn] = useState(() => {
    try {
      return localStorage.getItem("examor.lab.side") !== "off";
    } catch {
      return true;
    }
  });
  const showSide = (on: boolean) => {
    setSideOn(on);
    try {
      localStorage.setItem("examor.lab.side", on ? "on" : "off");
    } catch {}
  };
  const [bw, setBw] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const [pieceName, setPieceName] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [sceneSize, setSceneSize] = useState({ w: 900, h: 600 });
  const root = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const setTime = useCallback((v: number) => {
    timeRef.current = v;
    setTimeState(v);
  }, []);
  // a ready-made experiment that opens framed on its motion: fitted once the scene has its real size
  const fitOnShow = useRef(false);
  // the projectile experiment keeps its Conditions in a box over the right of the scene (in Arabic too: x goes to the right): fitting leaves room for it
  // every experiment has its box over the right of the scene (the conditions of a study, the pieces of a Workbench)
  // (the Workbench folded away leaves the whole width to the scene; a study keeps its Conditions box)
  const [boxHidden, setBoxHiddenState] = useState(loadBoxHidden);
  const setBoxHidden = useCallback((v: boolean) => {
    setBoxHiddenState(v);
    try {
      localStorage.setItem(BOX_HIDDEN_KEY, v ? "1" : "0");
    } catch {}
  }, []);
  const reserveFor = useCallback((e: Experiment) => (!e.scene ? 0 : boxHidden && studyOf(e) === null ? 0 : CONDITIONS_W), [boxHidden]);
  const onSize = useCallback((w: number, h: number) => {
    setSceneSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    if (fitOnShow.current) {
      fitOnShow.current = false;
      setExp((e) => (e ? viewTo(e, fitView(e, w, h, 90, reserveFor(e)), true) : e));
    }
  }, [setExp, reserveFor]);

  // what the Lab opens with: the experiment being worked on, the list, the personal pieces
  useEffect(() => {
    let alive = true;
    void Promise.all([lastOpened().catch(() => null), listExperiments().catch(() => []), loadPieces().catch(() => [])]).then(([e, l, p]) => {
      if (!alive) return;
      if (e) {
        setExp(e);
        setSavedKey(savedKeyOf(pinLaunch(e)));
        setRate(e.display.rate ?? SCENES[e.scene].rate);
      }
      setList(l);
      setPieces(p);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [setExp]);

  // the app's light / dark / system look
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(document.documentElement.dataset.theme === "dark"));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onSys = () => loadThemeMode() === "system" && applyTheme();
    mq.addEventListener("change", onSys);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", onSys);
    };
  }, []);

  useEffect(() => {
    document.title = exp ? `${exp.name} · Nerdy Lab` : "Nerdy Lab";
  }, [exp]);

  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);

  // no autosave: the experiment goes to My experiments when the teacher saves it (Ctrl+S, File → Save); until then the top
  // bar says it is not saved, and leaving the page asks first
  const dirty = !!exp && savedKey !== savedKeyOf(exp);
  const leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (leaving.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!notice) return;
    const h = setTimeout(() => setNotice(null), 3800);
    return () => clearTimeout(h);
  }, [notice]);

  useEffect(() => {
    if (!menu) return;
    const away = () => setMenu(null);
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [menu]);

  const key = exp ? physicsKey(exp) : "";
  const studied = exp ? studyOf(exp) : null;
  const sim = useMemo(() => {
    if (!key) return null;
    const s = new Sim(JSON.parse(key) as Experiment);
    // a run that stops at the impact is computed at once, so its end (the impact) is known before Play; the falling ball
    // too (its graphs have their scales from the start)
    if (s.stopOnLanding || studied) s.runTo(s.maxT, 400000);
    return s;
  }, [key, studied]);
  // where the run ends: the longest run, or the impact
  const endT = sim ? sim.maxT : (exp?.duration ?? 0);
  const running = time > 0 || playing;
  // the record must reach the time shown (after a live change the run is recomputed from the start: same setup, same numbers)
  if (sim && running && sim.t < Math.min(time, sim.maxT) - sim.dt / 2) sim.runTo(time);
  const frame = sim ? Math.max(0, Math.min(sim.n - 1, Math.round(time / sim.dt))) : 0;

  // compute the whole run in the background once it starts (graphs and automatic scales need it)
  useEffect(() => {
    if (!sim || !running || sim.done) return;
    let raf = 0;
    const tick = () => {
      sim.runTo(sim.t + 25000 * sim.dt, 25000);
      setComputed(sim.n);
      if (!sim.done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sim, running]);

  // playback: only the display speed changes, never the calculation
  useEffect(() => {
    if (!playing || !sim) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // a frame's timestamp can be a little earlier than the moment Play was pressed
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      let n = Math.min(timeRef.current + dt * rate, sim.t);
      if (n >= sim.maxT - sim.dt / 2) {
        n = sim.maxT;
        setPlaying(false);
      }
      setTime(n);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, sim, rate, setTime]);

  // ---------- changing the experiment ----------
  const commit = useCallback(
    (next: Experiment, record = true) => {
      if (record && exp) {
        setPast((p) => [...p.slice(-80), exp]);
        setFuture([]);
      }
      setExp(next);
    },
    [exp, setExp],
  );

  const backToStart = (why?: string) => {
    if (time > 0 || playing) {
      setPlaying(false);
      setTime(0);
      if (why) setNotice(why);
    }
  };

  const undo = () => {
    const prev = past[past.length - 1];
    if (!prev || !exp) return;
    setPast(past.slice(0, -1));
    setFuture([...future, exp]);
    setExp(prev);
    setSelected((s) => s.filter((id) => prev.elements.some((e) => e.id === id)));
  };
  const redo = () => {
    const next = future[future.length - 1];
    if (!next || !exp) return;
    setFuture(future.slice(0, -1));
    setPast([...past, exp]);
    setExp(next);
  };

  const issues = useMemo(() => (exp ? checkSetup(exp) : []), [exp]);

  const valueNow = (target: string, prop: string, base: number) => {
    if (!sim || !running) return base;
    const ep = sim.epochAt(frame);
    if (target === "exp") return prop === "g" ? ep.g : prop === "airK" ? ep.air.k : prop === "bounceE" ? ep.bounce.e : base;
    const el = ep.els.get(target) as unknown as Record<string, number> | undefined;
    return el && typeof el[prop] === "number" ? el[prop] : base;
  };

  const setBase = (e: Experiment, target: string, prop: string, value: number): Experiment => {
    if (target === "exp") {
      if (prop === "g") return { ...e, g: value };
      if (prop === "airK") return { ...e, air: { ...e.air, k: value } };
      if (prop === "bounceE") return { ...e, bounce: { ...e.bounce, e: value } };
      return e;
    }
    return { ...e, elements: e.elements.map((x) => (x.id === target ? ({ ...x, [prop]: value } as typeof x) : x)) };
  };

  const tolM = exp ? 26 / (SCENES[exp.scene].pxPerM * exp.view.zoom) : 0.05;

  const openWindow = (type: WindowType, body?: string) => {
    if (!exp) return;
    const k = exp.display.windows.length;
    const [w, h] = WIN_SIZE[type];
    const selBody = selected.find((id) => exp.elements.find((e) => e.id === id)?.kind === "body");
    const win: LabWindow = { id: uid("w"), type, x: 20 + (k % 6) * 26, y: 64 + (k % 6) * 26, w, h, body: body ?? selBody, qty: type === "graph" ? "v" : undefined, cols: type === "motion" ? motionDefaults(exp) : undefined };
    commit({ ...exp, display: { ...exp.display, windows: [...exp.display.windows, win] } });
    setOrder((o) => [...o, win.id]);
  };
  const changeWindow = (w: LabWindow) => exp && commit({ ...exp, display: { ...exp.display, windows: exp.display.windows.map((x) => (x.id === w.id ? w : x)) } }, false);
  const closeWindow = (id: string) => exp && commit({ ...exp, display: { ...exp.display, windows: exp.display.windows.filter((x) => x.id !== id) } });

  const removeSelected = (ids = selected) => {
    if (!exp || running || !ids.length) return;
    const vs = ids.length === 1 ? parseVecId(ids[0]) : null;
    if (vs) {
      const now = sim ? vecNow(exp, sim, frame, vs) : null;
      if (now) commit(removeVec(exp, now));
      setSelected([]);
      return;
    }
    // one piece of a track is deleted alone; the track splits where it no longer meets
    const gone = withGroupsNotTracks(exp, ids, withGroups);
    const groups = exp.elements.filter((e) => gone.includes(e.id)).map((e) => e.group);
    commit(regroupTracks(removeElements(exp, gone), groups));
    setSelected([]);
  };
  const duplicateSelected = (ids = selected) => {
    if (!exp || running || !ids.length) return;
    const r = duplicate(exp, ids);
    commit(r.exp);
    setSelected(r.select);
  };
  const copySelected = (ids = selected) => {
    if (!exp || !ids.length) return;
    setClip(copyOf(exp, ids));
    setNotice(t("Copied."));
  };
  const pasteClip = (at?: Vec) => {
    if (!exp || running || !clip.length) return;
    const r = paste(exp, clip, at);
    commit(r.exp);
    setSelected(r.select);
  };
  const groupSelected = (on: boolean, ids = selected) => exp && !running && commit(setGroup(exp, ids, on));
  const isGrouped = (ids: string[]) => !!exp && ids.length > 0 && ids.every((id) => exp.elements.find((e) => e.id === id)?.group);

  const api: PanelApi = {
    running,
    sim,
    frame,
    live: (target, prop, value) => {
      if (!exp) return;
      if (!running || !sim) return commit(setBase(exp, target, prop, value));
      const tc = frame * sim.dt;
      const from = valueNow(target, prop, NaN);
      const changes = exp.changes.filter((c) => c.t < tc - 1e-12 || (Math.abs(c.t - tc) < 1e-12 && !(c.target === target && c.prop === prop)));
      if (exp.changes.length > changes.length) setNotice(t("Later changes were replaced by this one."));
      commit({ ...exp, changes: [...changes, { t: +tc.toFixed(9), target, prop, from, to: value }] });
    },
    setup: (fn) => {
      if (!exp) return;
      backToStart(t("Back to the start: the setup changed."));
      // a linked surface changed its shape: the rest of its track follows so the joints stay closed
      commit(followSurfaces(exp, fn(exp)));
    },
    display: (fn) => exp && commit(fn(exp)),
    fitted: (e) => viewTo(e, fitView(e, sceneSize.w, sceneSize.h, 90, reserveFor(e)), true),
    cur: valueNow,
    remove: (id) => removeSelected([id]),
    openWindow,
    selection: selected,
    select: setSelected,
    multi:
      selected.length > 1
        ? {
            count: selected.length,
            grouped: isGrouped(selected),
            group: () => groupSelected(true),
            ungroup: () => groupSelected(false),
            duplicate: () => duplicateSelected(),
            savePiece: () => {
              setPieceName("");
              setDialog({ kind: "piece", ids: selected });
            },
            remove: () => removeSelected(),
            // two surfaces or more: link them end to end into one track
            link:
              selected.filter((id) => isSurface(exp?.elements.find((e) => e.id === id))).length > 1
                ? () => {
                    if (!exp || running) return;
                    commit(followSurfaces(exp, linkSurfaces(exp, selected)));
                  }
                : undefined,
          }
        : undefined,
  };

  const addTool = (tool: string, p?: Vec) => {
    if (!exp || running) return;
    const at = p ?? { x: exp.view.cx, y: exp.view.cy };
    if (tool.startsWith("piece:")) {
      const piece = pieces.find((x) => x.id === tool.slice(6));
      if (!piece) return;
      const r = placePiece(exp, piece, at);
      commit(r.exp);
      setSelected(r.select);
      return;
    }
    const r = placeTool(exp, tool, at, selected[0] ?? null, p ? tolM : 1e9);
    if (r.error) return setNotice(t(r.error));
    if (r.connect) {
      setConnect(r.connect);
      setSelected([]);
      return;
    }
    commit(r.exp);
    if (r.select) setSelected(r.select);
  };

  const fit = () => exp && commit(viewTo(exp, fitView(exp, sceneSize.w, sceneSize.h, 90, reserveFor(exp)), true), false);
  const zoomBy = (k: number) => exp && commit(viewTo(exp, { ...exp.view, zoom: Math.min(40, Math.max(minZoom(exp.scene), +(exp.view.zoom * k).toPrecision(3))) }), false);

  // ---------- files ----------
  const refreshList = () => void listExperiments().then(setList);

  const openExp = (e: Experiment, saved = false) => {
    setSavedKey(saved ? savedKeyOf(pinLaunch(e)) : null);
    if (saved) rememberLast(e.id);
    else forgetLast();
    setPast([]);
    setFuture([]);
    setSelected([]);
    setConnect(null);
    setPlaying(false);
    setTime(0);
    setRate(e.display.rate ?? SCENES[e.scene].rate);
    setOrder([]);
    setCardOpen(true);
    setExp(e);
  };
  // changes not saved: ask before they are left behind (Save / Don't save / Cancel)
  const leaveWith = (go: () => void) => (dirty ? setDialog({ kind: "leave", then: go }) : go());
  // out of the lab, to the Labs hub: changes not saved are asked about first (in the app, not the browser's own box)
  const toLabs = () =>
    leaveWith(() => {
      leaving.current = true;
      window.location.assign(new URL("/labs", window.location.href).toString());
    });
  const goHome = () =>
    leaveWith(() => {
      setPlaying(false);
      forgetLast();
      setExp(null);
      refreshList();
    });
  const saveVersion = (then?: () => void) => {
    if (!exp) return;
    const saving = exp;
    setSaveState("saving");
    void keepExperiment(saving)
      .then(() => addVersion(saving, t("Saved")))
      .then(
        () => {
          setSaveState("saved");
          setSavedKey(savedKeyOf(saving));
          refreshList();
          setNotice(t("Saved in My experiments. A version is kept in the history."));
          then?.();
        },
        () => setSaveState("failed"),
      );
  };
  const saveAsCopy = (name: string) => {
    if (!exp) return;
    const copy = { ...structuredClone(exp), id: uid("x"), name };
    void keepExperiment(copy).then(
      () => {
        openExp(copy, true);
        refreshList();
        setNotice(t("Saved as a copy in My experiments."));
      },
      () => setSaveState("failed"),
    );
  };
  // the name asked before saving a copy or a file
  const confirmName = (then: "copy" | "file") => {
    const name = nameDraft.trim();
    if (!exp || !name) return;
    setDialog(null);
    if (then === "copy") saveAsCopy(name);
    else {
      const named = { ...exp, name };
      commit(named, false);
      void exportExperiment(named);
    }
  };
  const showFile = (r: Experiment | "invalid" | null) => {
    if (r === "invalid") setNotice(t("This file is not a Nerdy Lab experiment."));
    else if (r) leaveWith(() => openExp({ ...r, id: uid("x") }));
  };
  const openFile = () => void importExperiment().then(showFile);
  // a .nerdy file double-clicked in Windows (app/_lib/openedFile.ts), once what the Lab opens with is there
  const showFileRef = useRef(showFile);
  useEffect(() => {
    showFileRef.current = showFile;
  });
  useEffect(() => (ready ? registerOpener("experiment", (f) => showFileRef.current(readExperiment(f.text))) : undefined), [ready]);

  // ---------- pictures and library ----------
  const picture = (what: "setup" | "chrono") => (exp && sim ? scenePicture(exp, sim, frame, sceneSize.w, sceneSize.h, { bw, chrono: what === "chrono" }) : null);
  const said = (r: "added" | "updated" | "failed") => setNotice(r === "failed" ? t("The library could not be written.") : r === "updated" ? t("Updated in the library (Library → My blocks).") : t("Saved in the library (Library → My blocks)."));

  const actions: WindowActions = {
    library: (w) => {
      if (!exp || !sim) return;
      if (w.type === "table") return void saveToLibrary(tableAsset(exp, tableCells(exp, sim, frame, w), `${exp.name} · ${t("Table")}`)).then(said);
      if (w.type === "motion") {
        const pic = motionPicture(exp, sim, frame, w, bw);
        if (!pic) return setNotice(t("Run the experiment first: there is nothing to draw yet."));
        return void saveToLibrary(pictureAsset(exp, pic, "motion", `${exp.name} · ${t("Graphs x, y, vₓ, vᵧ against t")}`)).then(said);
      }
      const cfg = graphConfig(exp, sim, frame, w, bw);
      const asset = cfg && graphAsset(exp, cfg, w, `${exp.name} · ${t("Graph")}`);
      if (!asset) return setNotice(t("Run the experiment first: there is nothing to draw yet."));
      void saveToLibrary(asset).then(said);
    },
    file: (w) => {
      if (!exp || !sim) return;
      if (w.type === "table") return void downloadCsv(exp, tableCells(exp, sim, frame, w));
      if (w.type === "motion") {
        const pic = motionPicture(exp, sim, frame, w, bw);
        if (!pic) return setNotice(t("Run the experiment first: there is nothing to draw yet."));
        return void downloadSvg(exp, pic.svg, t("Graphs x, y, vₓ, vᵧ against t"));
      }
      const cfg = graphConfig(exp, sim, frame, w, bw);
      const img = cfg && renderGraphSvg(cfg);
      if (!img) return setNotice(t("Run the experiment first: there is nothing to draw yet."));
      void downloadSvg(exp, img.svg, t("Graph"));
    },
    copy: (w) => {
      if (!exp || !sim) return;
      // the four graphs: their values, t, x, y, vx, vy
      const cells = tableCells(exp, sim, frame, w.type === "motion" ? { ...w, cols: motionCols(exp, w) } : w);
      void navigator.clipboard.writeText(cellsAsText(cells)).then(
        () => setNotice(t("Table copied: paste it in a spreadsheet.")),
        () => setNotice(t("Copying is not allowed here.")),
      );
    },
  };

  const stepTo = (dir: 1 | -1) => {
    if (!exp || !sim) return;
    const tau = exp.display.tau;
    setPlaying(false);
    const n = dir > 0 ? Math.min(endT, (Math.floor(time / tau + 1e-6) + 1) * tau) : Math.max(0, (Math.ceil(time / tau - 1e-6) - 1) * tau);
    sim.runTo(n);
    setTime(n);
  };

  // ---------- keyboard ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!exp || dialog) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (e.key === "Escape" && inkMode) setInkMode(null);
      else if (!mod && !e.altKey && k === "p") setInkMode((m) => (m === "draw" ? null : "draw"));
      else if (!mod && !e.altKey && k === "e") setInkMode((m) => (m === "eraser" ? null : "eraser"));
      else if (e.key === "Escape") {
        setConnect(null);
        setSelected([]);
        setMenu(null);
      } else if (e.key === " ") {
        e.preventDefault();
        if (!issues.length) setPlaying((p) => !p);
      } else if (e.key === "Delete" || e.key === "Backspace") removeSelected();
      else if (mod && k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && k === "y") {
        e.preventDefault();
        redo();
      } else if (mod && k === "s") {
        e.preventDefault();
        saveVersion();
      } else if (mod && k === "d") {
        e.preventDefault();
        duplicateSelected();
      } else if (mod && k === "c") copySelected();
      else if (mod && k === "v") pasteClip();
      else if (mod && k === "g") {
        e.preventDefault();
        groupSelected(!e.shiftKey);
      } else if (mod && k === "a") {
        e.preventDefault();
        setSelected(exp.elements.filter((x) => x.kind !== "force" && !(x.kind === "floor" && !x.bench)).map((x) => x.id));
      } else if (mod && k === "0") {
        e.preventDefault();
        fit();
      } else if (e.key.startsWith("Arrow") && selected.length && !running) {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) / (SCENES[exp.scene].pxPerM * exp.view.zoom);
        const d = { x: e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0, y: e.key === "ArrowDown" ? -step : e.key === "ArrowUp" ? step : 0 };
        commit(followSurfaces(exp, moveMany(exp, selected, d, 0)));
      } else if (e.key === "ArrowRight" && running) stepTo(1);
      else if (e.key === "ArrowLeft" && running) stepTo(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const langPicker = (
    <div className="w-[104px]">
      <Select
        value={lang}
        options={[...APP_LANGS]}
        onChange={saveAppLang}
      />
    </div>
  );

  const dir = lang === "ar" ? "rtl" : "ltr";

  if (!ready) return <div className="lab grid h-full place-items-center text-sm text-muted">Nerdy Lab…</div>;

  if (!exp || !sim) {
    return (
      <LabCtx value={ctx}>
        <div dir={dir} className="lab h-full">
          <StartScreen
            list={list}
            langPicker={langPicker}
            onNew={(s: SceneKind) => {
              // the Workbench framed beside the box over the scene once the scene has its size (Space keeps its wide view)
              fitOnShow.current = s !== "space";
              openExp(blankExperiment(s, t("Untitled experiment")));
            }}
            onReadyMade={(r: ReadyMade) => {
              fitOnShow.current = !!r.fit;
              openExp(openReadyMade(r, lang));
            }}
            onOpen={(id) => void loadExperiment(id).then((e) => (e ? openExp(e, true) : setNotice(t("This experiment could not be read."))))}
            onOpenFile={openFile}
            onDuplicate={(id) => void loadExperiment(id).then((e) => e && keepExperiment({ ...e, id: uid("x"), name: `${e.name} (${t("copy")})` }).then(refreshList))}
            onDelete={(id) => void removeExperiment(id).then(refreshList)}
          />
          {notice && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-pop px-4 py-2 text-[13px] font-medium text-white shadow-lg backdrop-blur-xl">{notice}</div>}
        </div>
      </LabCtx>
    );
  }

  const scene = SCENES[exp.scene];
  const sel = selected.length === 1 ? (exp.elements.find((e) => e.id === selected[0]) ?? null) : null;
  // a vector picked on the scene ("vec:<object>:<kind>:<n>")
  const vecSel = selected.length === 1 && selected[0].startsWith("vec:") ? selected[0] : null;
  // every experiment has the same layout: the panel at the start, a box over the right of the scene
  const study = studyOf(exp) !== null;
  // built from scratch: the box holds the pieces and the ready-made setups, or the settings of what is selected
  const toolsProps = {
    scene: exp.scene,
    onAdd: (k: string) => addTool(k),
    active: connect?.kind ?? null,
    locked: running,
    pieces,
    onRemovePiece: (id: string) => {
      const next = pieces.filter((x) => x.id !== id);
      setPieces(next);
      void savePieces(next);
    },
  };
  const fitted = (e: Experiment) => viewTo(e, fitView(e, sceneSize.w, sceneSize.h, 90, CONDITIONS_W), true);
  const setSurface = (s: SceneKind) => {
    const b = blankExperiment(s);
    setSelected([]);
    api.setup((e) => fitted({ ...e, scene: s, elements: b.elements, changes: [], view: b.view, duration: b.duration, display: { ...e.display, axes: b.display.axes, origin: undefined, tau: b.display.tau, windows: [] } }));
  };
  const clearScene = () => {
    setSelected([]);
    api.setup((e) => ({ ...e, elements: blankExperiment(e.scene).elements, changes: [], display: { ...e.display, windows: [] } }));
  };
  const loadSetup = (r: ReadyMade) => {
    const b = r.build();
    setSelected([]);
    boxRef.current?.scrollTo({ top: 0 });
    api.setup((e) => fitted({ ...b, id: e.id, name: e.name, look: e.look, style: e.style, readyMade: undefined, card: undefined, display: { ...b.display, axes: { ...b.display.axes, on: false }, windows: [] } }));
  };
  const fmtTime = (x: number) => (exp.scene === "space" ? `${Math.floor(x / 3600)} h ${String(Math.floor((x % 3600) / 60)).padStart(2, "0")} min ${String(Math.floor(x % 60)).padStart(2, "0")} s` : `${x.toFixed(Math.max(2, exp.display.decimals))} s`);
  const rateLabel = (r: number) => (exp.scene === "space" ? `×${r}` : r < 1 ? `×${r} (${t("slow")})` : `×${r}`);
  const winTitle = (w: LabWindow) => {
    const b = exp.elements.find((e) => e.id === w.body);
    const who = b?.kind === "body" ? ` (${b.label})` : "";
    return w.type === "graph" ? t("Graph") : w.type === "motion" ? `${t("Graphs against t")}${who}` : w.type === "table" ? `${t("Data table")}${who}` : w.type === "energy" ? `${t("Energy")}${who}` : t("Instruments");
  };

  const fileMenu: MenuItem[] = [
    { label: t("All experiments"), run: goHome },
    { sep: true, label: "" },
    { label: t("Save"), hint: "Ctrl+S", run: () => saveVersion() },
    {
      label: t("Save as a copy…"),
      run: () => {
        setNameDraft(`${exp.name} (${t("copy")})`);
        setDialog({ kind: "name", then: "copy" });
      },
    },
    { label: t("Version history…"), run: () => void listVersions(exp.id).then((l) => setDialog({ kind: "versions", list: l })) },
    { sep: true, label: "" },
    {
      label: t("Save to a file…"),
      run: () => {
        setNameDraft(exp.name);
        setDialog({ kind: "name", then: "file" });
      },
    },
    { label: t("Open a file…"), run: openFile },
  ];
  const exportMenu: MenuItem[] = [
    { label: t("Picture of the setup…"), run: () => setDialog({ kind: "export", what: "setup" }) },
    { label: t("Chronophotography record…"), run: () => setDialog({ kind: "export", what: "chrono" }) },
    { sep: true, label: "" },
    { label: t("Black and white"), check: bw, run: () => setBw(!bw) },
    { sep: true, label: "" },
    { label: t("Graphs and tables: use the buttons of their window"), disabled: true },
  ];
  const viewMenu: MenuItem[] = [
    { label: t("Fit the setup in the view"), hint: "Ctrl+0", run: fit },
    { label: t("Millimetre grid"), check: exp.display.grid, run: () => commit({ ...exp, display: { ...exp.display, grid: !exp.display.grid } }) },
    { label: t("Axes and origin"), check: exp.display.axes.on, run: () => commit({ ...exp, display: { ...exp.display, axes: { ...exp.display.axes, on: !exp.display.axes.on } } }) },
    { label: t("Plain white background"), check: exp.display.plainBg, run: () => commit({ ...exp, display: { ...exp.display, plainBg: !exp.display.plainBg } }) },
    { sep: true, label: "" },
    { label: full ? t("Leave full screen") : t("Full screen"), run: () => (full ? void exitFullscreen() : void enterFullscreen(root.current)) },
    { label: t("Keyboard shortcuts"), run: () => setDialog({ kind: "keys" }) },
  ];

  const contextItems = (m: { ids: string[]; world: Vec }): MenuItem[] => {
    if (!m.ids.length)
      return [
        { label: t("Paste here"), hint: "Ctrl+V", run: () => pasteClip(m.world), disabled: running || !clip.length },
        { label: t("Fit the setup in the view"), run: fit },
        { label: t("Put the origin of the axes here"), run: () => commit(setOrigin(exp, { x: +m.world.x.toPrecision(5), y: +m.world.y.toPrecision(5) })) },
      ];
    const one = m.ids.length === 1 ? exp.elements.find((e) => e.id === m.ids[0]) : undefined;
    const items: MenuItem[] = [];
    if (one?.kind === "body") {
      items.push({ label: t("Graph"), run: () => openWindow("graph", one.id) }, { label: t("Data table"), run: () => openWindow("table", one.id) }, { label: t("Energy"), run: () => openWindow("energy", one.id) });
      items.push({ label: t("Fixed in place"), check: one.fixed, disabled: running, run: () => api.setup((e) => ({ ...e, elements: e.elements.map((x) => (x.id === one.id && x.kind === "body" ? { ...x, fixed: !x.fixed } : x)) })) });
      items.push({ label: t("Put the origin of the axes on it"), run: () => commit(setOrigin(exp, { x: one.x, y: one.y })) });
      items.push({ sep: true, label: "" });
    }
    items.push({ label: t("Copy"), hint: "Ctrl+C", run: () => copySelected(m.ids) }, { label: t("Duplicate"), hint: "Ctrl+D", disabled: running, run: () => duplicateSelected(m.ids) });
    if (m.ids.length > 1) {
      items.push(isGrouped(m.ids) ? { label: t("Ungroup"), hint: "Ctrl+Shift+G", disabled: running, run: () => groupSelected(false, m.ids) } : { label: t("Group"), hint: "Ctrl+G", disabled: running, run: () => groupSelected(true, m.ids) });
    }
    items.push({
      label: t("Save as a piece"),
      run: () => {
        setPieceName("");
        setDialog({ kind: "piece", ids: m.ids });
      },
    });
    items.push({ sep: true, label: "" }, { label: t("Delete"), hint: "Del", danger: true, disabled: running, run: () => removeSelected(m.ids) });
    return items;
  };

  const exportPic = dialog?.kind === "export" ? picture(dialog.what) : null;

  return (
    <LabCtx value={ctx}>
      <div ref={root} dir={dir} className="lab flex h-full flex-col">
        {/* top bar */}
        <header className="lab-toolbar relative z-[70] flex h-12 shrink-0 items-center gap-1 px-2">
          {/* out of the lab, to the Labs hub (leaving with changes not saved asks first: see beforeunload above) */}
          <button type="button" title={t("All labs")} onClick={toLabs} className="flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-ink transition-colors outline-none hover:bg-hover focus-visible:ring-[3px] focus-visible:ring-accent/40">
            <ArrowLeft size={15} strokeWidth={2.2} className="rtl:-scale-x-100" />
            {t("All labs")}
          </button>
          <span className="mx-1 h-5 w-px bg-line" />
          <IconBtn title={t("All experiments")} onClick={goHome}>
            <House size={17} />
          </IconBtn>
          <Menu label={t("File")} items={fileMenu} />
          <Menu label={t("View")} items={viewMenu} />
          <Menu label={t("Export")} items={exportMenu} />
          <span className="mx-1.5 h-5 w-px bg-line" />
          <input value={exp.name} onChange={(e) => commit({ ...exp, name: e.target.value }, false)} className="h-7 w-[190px] min-w-0 rounded-md bg-transparent px-2 text-[14px] font-semibold tracking-[-0.01em] text-ink outline-none transition-colors hover:bg-hover focus:bg-subtle focus:ring-2 focus:ring-accent/40" />
          <div className="w-[70px]">
            <Select value={exp.level} options={LEVELS.map((l) => ({ value: l, label: l }))} onChange={(v) => commit({ ...exp, level: v })} />
          </div>
          <span className="hidden rounded-full bg-subtle px-2.5 py-0.5 text-[12px] font-medium text-muted lg:inline">{t(scene.name)}</span>
          <button
            type="button"
            onClick={() => dirty && saveVersion()}
            title={dirty ? t("Not in My experiments until you save it (Ctrl+S)") : t("Saved in My experiments")}
            className={`hidden rounded-full px-2.5 py-0.5 text-[12px] xl:inline ${saveState === "failed" ? "bg-(--lab-red-soft) font-medium text-(--lab-red)" : dirty ? "bg-(--lab-orange-soft) font-medium text-(--lab-orange) hover:brightness-95" : "text-faint"}`}
          >
            {saveState === "saving" ? t("Saving…") : saveState === "failed" ? t("Not saved") : dirty ? `● ${t("Not saved")} · Ctrl+S` : t("Saved")}
          </button>
          <span className="flex-1" />
          <Seg
            size="md"
            value={exp.look}
            options={[
              { value: "real", label: t("Realistic") },
              { value: "exam", label: t("Exam") },
            ]}
            onChange={(v) => commit({ ...exp, look: v })}
          />
          {exp.look === "real" && (
            <Seg
              value={exp.style}
              options={[
                { value: "flat", label: exp.scene === "space" ? t("Cinematic") : t("Flat") },
                { value: "hand", label: t("Hand-drawn") },
              ]}
              onChange={(v) => commit({ ...exp, style: v })}
            />
          )}
          <span className="mx-1.5 h-5 w-px bg-line" />
          <IconBtn title={t("New graph")} onClick={() => openWindow("graph")}>
            <ChartLine size={16} />
          </IconBtn>
          <IconBtn title={t("Graphs against t")} onClick={() => openWindow("motion")}>
            <LayoutGrid size={16} />
          </IconBtn>
          <IconBtn title={t("Data table")} onClick={() => openWindow("table")}>
            <Table size={16} />
          </IconBtn>
          <IconBtn title={t("Instruments")} onClick={() => openWindow("instruments")}>
            <Timer size={16} />
          </IconBtn>
          <IconBtn title={t("Energy")} onClick={() => openWindow("energy")}>
            <Gauge size={16} />
          </IconBtn>
          <span className="mx-1.5 h-5 w-px bg-line" />
          <IconBtn title={`${t("Undo")} (Ctrl+Z)`} onClick={undo} disabled={!past.length}>
            <Undo2 size={16} />
          </IconBtn>
          <IconBtn title={`${t("Redo")} (Ctrl+Y)`} onClick={redo} disabled={!future.length}>
            <Redo2 size={16} />
          </IconBtn>
          {langPicker}
          <IconBtn title={full ? t("Leave full screen") : t("Full screen")} onClick={() => (full ? void exitFullscreen() : void enterFullscreen(root.current))}>
            {full ? <Minimize size={16} /> : <Maximize size={16} />}
          </IconBtn>
        </header>
        {saveState === "failed" && <div className="shrink-0 bg-(--lab-red) px-4 py-1.5 text-[13px] font-medium text-white">{t("Saving failed: your last changes are not kept. Free some space or copy the experiment.")}</div>}

        <div className="flex min-h-0 flex-1">
          {/* the panel (results, display, vectors…) at the start; the conditions or the pieces in a box over the scene */}
          {sideOn && <Properties exp={exp} sel={study ? sel : null} vec={study ? vecSel : null} api={study ? api : { ...api, multi: undefined }} start />}

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
              <Scene
                exp={exp.display.follow && sim ? followView(exp, sim, frame, reserveFor(exp)) : exp}
                sim={sim}
                frame={frame}
                running={running}
                dark={dark}
                coverRight={300}
                selected={selected}
                issues={issues}
                connect={connect}
                onSize={onSize}
                onSelect={setSelected}
                onMoveBy={(ids, delta, done) => {
                  const base = (dragBase.current ??= exp);
                  // (what rests on the surfaces moved goes with them)
                  setExp(followSurfaces(base, moveMany(base, ids, delta, tolM)));
                  if (done) {
                    dragBase.current = null;
                    setPast((h) => [...h.slice(-80), base]);
                    setFuture([]);
                  }
                }}
                onHandle={(id, hk, p, mPerN, done) => {
                  const base = (dragBase.current ??= exp);
                  setExp(followSurfaces(exp, dragHandle(exp, id, hk, p, mPerN, tolM)));
                  if (done) {
                    dragBase.current = null;
                    setPast((h) => [...h.slice(-80), base]);
                    setFuture([]);
                  }
                }}
                onView={(v) => commit(viewTo(exp, v), false)}
                onDropTool={(tool, p) => addTool(tool, p)}
                onConnectClick={(p, id) => {
                  if (!connect) return;
                  const r = connectClick(exp, connect, p, id);
                  if (r.exp !== exp) commit(r.exp);
                  setConnect(r.state);
                  if (r.select) setSelected([r.select]);
                }}
                onV0={(id, v0, angle, done) => {
                  const base = (dragBase.current ??= exp);
                  if (done) {
                    dragBase.current = null;
                    setPast((h) => [...h.slice(-80), base]);
                    return;
                  }
                  setExp({ ...exp, elements: exp.elements.map((e) => (e.id === id && e.kind === "body" ? { ...e, v0, v0Angle: angle } : e)) });
                }}
                onMenu={(ids, x, y, world) => setMenu({ x, y, items: contextItems({ ids, world }) })}
                ink={(view) => (
                  <InkLayer
                    marks={exp.ink}
                    view={view}
                    mode={inkMode}
                    ink={inkTools}
                    eraser={eraserTool}
                    dark={dark}
                    onAdd={(m) => commit({ ...exp, ink: [...(exp.ink ?? []), m] })}
                    onErase={(marks, first) => {
                      // (one rub of the eraser is one step of Undo)
                      if (first) eraseBase.current = exp;
                      setExp((e) => (e ? { ...e, ink: marks } : e));
                    }}
                    onEraseEnd={() => {
                      const base = eraseBase.current;
                      eraseBase.current = null;
                      if (!base) return;
                      setPast((h) => [...h.slice(-80), base]);
                      setFuture([]);
                    }}
                  />
                )}
              />

              {/* the Draw tool: the exam's brush, pencil, highlighter and eraser, over the scene */}
              <InkBar
                mode={inkMode}
                onMode={setInkMode}
                ink={inkTools}
                eraser={eraserTool}
                lang={lang}
                below
                select
                dark={dark}
                className={`${RUN_BAR} absolute left-1/2 top-3 z-[55] -translate-x-1/2`}
                button={(on) => `grid size-8 shrink-0 place-items-center rounded-[9px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${on ? "bg-accent text-white" : "text-ink hover:bg-hover"}`}
              />

              {/* zoom: floating like the time controls (the editor's tool bar look) */}
              <div className={`${RUN_BAR} absolute start-3 bottom-3 z-[55]`} dir="ltr">
                <button type="button" title={t("Zoom out")} aria-label={t("Zoom out")} onClick={() => zoomBy(1 / 1.25)} className={runBtn(false)}>
                  <ZoomOut size={16} />
                </button>
                <button type="button" title={t("Back to 100 %")} onClick={() => commit(viewTo(exp, { ...exp.view, zoom: 1 }), false)} className="h-8 min-w-[52px] rounded-[9px] px-1.5 text-center text-[12px] font-medium tabular-nums text-ink transition-colors outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent">
                  {exp.view.zoom >= 0.01 ? Math.round(exp.view.zoom * 100) : +(exp.view.zoom * 100).toPrecision(2)} %
                </button>
                <button type="button" title={t("Zoom in")} aria-label={t("Zoom in")} onClick={() => zoomBy(1.25)} className={runBtn(false)}>
                  <ZoomIn size={16} />
                </button>
                <span aria-hidden className="mx-1 h-5 w-px bg-line" />
                <button type="button" title={`${t("Fit the setup in the view")} (Ctrl+0)`} aria-label={t("Fit the setup in the view")} onClick={fit} className={runBtn(false)}>
                  <Scan size={16} />
                </button>
              </div>

              {connect && (
                <div className="absolute start-1/2 top-[64px] flex -translate-x-1/2 items-center gap-2 rounded-full bg-pop px-3 py-1.5 text-xs text-white shadow-lg rtl:translate-x-1/2">
                  {!connect.first ? t(connect.kind === "rope" ? "Rope: click the first end (an object, a support, a wall…)" : "Spring: click the first end") : connect.kind === "rope" && !connect.via ? t("Click a pulley to pass over it, or the second end") : t("Click the second end")}
                  <button type="button" onClick={() => setConnect(null)} className="rounded-full p-0.5 hover:bg-white/20">
                    <X size={13} />
                  </button>
                </div>
              )}

              {!study && !selected.length && boxHidden ? (
                <button
                  type="button"
                  onClick={() => setBoxHidden(false)}
                  title={t("Show the box")}
                  className="lab-glass absolute right-3 top-3 z-[40] flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-ink outline-none transition-colors hover:text-accent-strong focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <PanelRightOpen size={14} />
                  {t(exp.scene === "space" ? "Space" : "Workbench")}
                </button>
              ) : (
              <div ref={boxRef} className="lab-glass absolute right-3 top-3 z-[40] flex max-h-[calc(100%-24px)] w-[300px] flex-col overflow-y-auto rounded-[16px]">
                {study ? (
                  <>
                    <ConditionsPane exp={exp} api={api} open={false} />
                    {studyOf(exp) === "projectile" && <ObstaclesPane exp={exp} api={api} />}
                  </>
                ) : selected.length ? (
                  <Properties exp={exp} sel={sel} vec={vecSel} api={api} boxed />
                ) : (
                  <>
                    <BuildBox exp={exp} tools={toolsProps} onSurface={setSurface} onClear={clearScene} conditions={<ConditionsPane exp={exp} api={api} bare />} onHide={() => setBoxHidden(true)} />
                    <Pane title={t("Ready-made setups")} open={false}>
                      <ReadyMadeSetups exp={exp} onSetup={loadSetup} />
                    </Pane>
                  </>
                )}
              </div>
              )}

              {exp.display.cardShown && exp.card && (exp.card.aim || exp.card.observe) && (
                <div className="lab-glass absolute left-3 top-3 max-w-[300px] rounded-[14px] p-1 text-[13px]">
                  <button type="button" onClick={() => setCardOpen(!cardOpen)} aria-expanded={cardOpen} className="flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5 text-start font-semibold text-ink transition-colors outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent">
                    {t("Card")}
                    <span className="text-faint">{cardOpen ? "−" : "+"}</span>
                  </button>
                  {cardOpen && (
                    <div className="flex flex-col gap-1.5 px-2.5 pt-0.5 pb-2 leading-snug text-ink">
                      {exp.card.aim && (
                        <p>
                          <span className="font-semibold text-muted">{t("Aim")}: </span>
                          {exp.card.aim}
                        </p>
                      )}
                      {exp.card.observe && (
                        <p>
                          <span className="font-semibold text-muted">{t("What to observe")}: </span>
                          {exp.card.observe}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {exp.display.windows.map((w) => {
                const z = order.indexOf(w.id);
                const props = { exp, sim, frame, win: w, onChange: changeWindow };
                return (
                  <FloatingWindow key={w.id} win={w} title={winTitle(w)} z={z < 0 ? 0 : z} onChange={changeWindow} onClose={() => closeWindow(w.id)} onFocus={() => setOrder((o) => [...o.filter((x) => x !== w.id), w.id])} tools={w.type === "graph" || w.type === "table" || w.type === "motion" ? <ExportTools win={w} actions={actions} copy={w.type === "table" || w.type === "motion"} copyTitle={w.type === "motion" ? t("Copy the values") : undefined} /> : undefined}>
                    {w.type === "graph" ? (
                      <GraphView {...props} />
                    ) : w.type === "motion" ? (
                      <MotionView {...props} />
                    ) : w.type === "table" ? (
                      <TableView {...props} playing={playing} />
                    ) : w.type === "energy" ? (
                      <EnergyView {...props} />
                    ) : (
                      <InstrumentsView exp={exp} sim={sim} frame={frame} onToggle={(id, k) => commit({ ...exp, elements: exp.elements.map((e) => (e.id === id ? ({ ...e, [k]: !(e as unknown as Record<string, boolean>)[k] } as typeof e) : e)) })} />
                    )}
                  </FloatingWindow>
                );
              })}

              {/* the side panel's own tab, on its edge half way down: it hides the panel, and stays there to bring it back */}
              <button
                type="button"
                title={sideOn ? t("Hide the side panel") : t("Show the side panel")}
                aria-label={sideOn ? t("Hide the side panel") : t("Show the side panel")}
                aria-expanded={sideOn}
                onClick={() => showSide(!sideOn)}
                className="lab-glass absolute start-0 top-1/2 z-[60] grid h-14 w-6 -translate-y-1/2 place-items-center rounded-e-[10px] text-muted transition-colors hover:text-ink"
              >
                {sideOn ? <PanelLeftClose size={14} className="rtl:-scale-x-100" /> : <PanelLeftOpen size={14} className="rtl:-scale-x-100" />}
              </button>

              {/* the time controls, floating at the bottom of the scene like the editor's tool bar: the buttons, and under them the
                  tape of the timeline. Centred in the part of the scene the box on the right leaves free. */}
              <div className="pointer-events-none absolute bottom-3 z-[55] flex -translate-x-1/2 flex-col items-center gap-1.5" style={{ left: `calc((100% - ${BOX_COVER}px) / 2)`, width: `min(560px, calc(100% - ${BOX_COVER}px - 470px))`, minWidth: 300 }} dir="ltr">
                {issues.length > 0 && (
                  <button type="button" onClick={() => setSelected([issues[0].id])} title={issues.map((i) => t(i.msg)).join("\n")} className="lab-glass pointer-events-auto flex h-8 max-w-full items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-(--lab-red)">
                    <TriangleAlert size={14} className="shrink-0" />
                    <span className="truncate">{issues.length === 1 ? t(issues[0].msg) : t("{n} problems to fix before running", { n: issues.length })}</span>
                  </button>
                )}
                <div className={RUN_BAR}>
                  <button
                    type="button"
                    title={t("Replay")}
                    aria-label={t("Replay")}
                    disabled={issues.length > 0}
                    onClick={() => {
                      setTime(0);
                      setPlaying(true);
                    }}
                    className={runBtn(false)}
                  >
                    <SkipBack size={16} />
                  </button>
                  <button type="button" title={`${t("Step back")} (τ)`} aria-label={t("Step back")} disabled={time <= 0} onClick={() => stepTo(-1)} className={runBtn(false)}>
                    <StepBack size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={issues.length > 0}
                    onClick={() => {
                      if (!playing && time >= endT - sim.dt / 2) setTime(0);
                      setPlaying(!playing);
                    }}
                    title={playing ? t("Pause") : t("Play")}
                    aria-label={playing ? t("Pause") : t("Play")}
                    className={runBtn(true)}
                  >
                    {playing ? <Pause size={16} /> : <Play size={16} className="translate-x-[1px]" />}
                  </button>
                  <button type="button" title={`${t("Step forward")} (τ)`} aria-label={t("Step forward")} disabled={issues.length > 0 || time >= endT - sim.dt / 2} onClick={() => stepTo(1)} className={runBtn(false)}>
                    <StepForward size={16} />
                  </button>
                  <span aria-hidden className="mx-1 h-5 w-px bg-line" />
                  <div className="w-[84px]" title={t("Speed")}>
                    <Select value={String(rate)} options={[...new Set([...scene.rates, rate])].map((r) => ({ value: String(r), label: rateLabel(r) }))} onChange={(v) => setRate(Number(v))} />
                  </div>
                  <span aria-hidden className="mx-1 h-5 w-px bg-line" />
                  <button
                    type="button"
                    title={t("Back to the setup")}
                    aria-label={t("Back to the setup")}
                    disabled={!running}
                    onClick={() => {
                      setPlaying(false);
                      setTime(0);
                    }}
                    className={runBtn(false)}
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
                {/* the tape: where the run is, the moments of live changes, the time, how long it runs */}
                <div className={`${RUN_BAR} w-full gap-2 px-3`}>
                  <div className="relative flex h-8 min-w-0 flex-1 items-center">
                    <input
                      type="range"
                      min={0}
                      max={endT}
                      step={sim.dt}
                      value={Math.min(time, endT)}
                      disabled={issues.length > 0}
                      aria-label={t("Time")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        sim.runTo(v);
                        setTime(v);
                      }}
                      className="lab-range w-full"
                      style={{ "--p": `${(100 * Math.min(time, endT)) / Math.max(endT, 1e-9)}%` } as CSSProperties}
                    />
                    {exp.changes.map((c, k) => (
                      <span key={k} title={`t = ${c.t.toFixed(2)} s`} className="pointer-events-none absolute top-[4px] h-[7px] w-[3px] -translate-x-1/2 rounded-full bg-[#ff9500]" style={{ left: `calc(10px + (100% - 20px) * ${Math.min(1, c.t / endT)})` }} />
                    ))}
                  </div>
                  <span className="shrink-0 text-end text-[13px] font-semibold tabular-nums text-ink">t = {fmtTime(time)}</span>
                  <span aria-hidden className="h-5 w-px shrink-0 bg-line" />
                  {exp.stopOnLanding ? (
                    // the run ends at the impact: its length is the flight time
                    <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted" title={t("The run ends at the impact")}>
                      {t("Duration")}
                      <span className="tabular-nums text-ink">{sim && sim.impact ? `${+sim.maxT.toFixed(3)} s` : "…"}</span>
                    </span>
                  ) : (
                    <label className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted" title={t("How long the experiment runs")}>
                      {t("Duration")}
                      <Field label={t("Duration")} value={exp.duration} onChange={(v) => commit({ ...exp, duration: v })} unit="s" step={exp.scene === "space" ? 600 : 0.5} min={scene.dt * 10} width="w-[76px]" />
                    </label>
                  )}
                </div>
              </div>

              {notice && <div className="absolute bottom-[112px] z-[70] -translate-x-1/2 rounded-full bg-pop px-4 py-2 text-[13px] font-medium text-white shadow-lg backdrop-blur-xl" style={{ left: `calc((100% - ${BOX_COVER}px) / 2)` }}>{notice}</div>}
            </div>

          </div>

        </div>

        {menu && (
          <div className="fixed z-[90]" style={{ left: Math.min(menu.x, window.innerWidth - 250), top: Math.min(menu.y, window.innerHeight - 320) }} onPointerDown={(e) => e.stopPropagation()}>
            <MenuList items={menu.items} close={() => setMenu(null)} />
          </div>
        )}

        {dialog?.kind === "leave" && (
          <LeaveSheet
            title={t("Save the changes?")}
            text={savedKey === null ? t("This experiment is not in My experiments yet. Save it to find it there.") : t("This experiment has changes that are not saved.")}
            name={exp?.name ?? ""}
            save={t("Save")}
            discard={t("Don't save")}
            cancel={t("Cancel")}
            onCancel={() => setDialog(null)}
            onDiscard={() => {
              const go = dialog.then;
              setDialog(null);
              go();
            }}
            onSave={() => {
              const go = dialog.then;
              setDialog(null);
              saveVersion(go);
            }}
          />
        )}

        {dialog?.kind === "name" && (
          <Modal title={dialog.then === "copy" ? t("Save as a copy") : t("Save to a file")} onClose={() => setDialog(null)}>
            <label className="mb-1.5 block text-[12px] font-medium text-muted">{t("Name of the experiment")}</label>
            <input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => e.key === "Enter" && confirmName(dialog.then)}
              className="h-9 w-full rounded-lg bg-surface px-3 text-[13px] text-ink outline-none ring-1 ring-line transition-shadow focus:ring-[3px] focus:ring-accent/40"
            />
            <div className="mt-5 flex justify-end gap-2">
              <Btn onClick={() => setDialog(null)}>{t("Cancel")}</Btn>
              <Btn primary disabled={!nameDraft.trim()} onClick={() => confirmName(dialog.then)}>
                {t("Save")}
              </Btn>
            </div>
          </Modal>
        )}

        {dialog?.kind === "piece" && (
          <Modal title={t("Save as a piece")} onClose={() => setDialog(null)}>
            <input autoFocus value={pieceName} onChange={(e) => setPieceName(e.target.value)} placeholder={t("Name of the piece")} className="h-9 w-full rounded-lg bg-surface px-3 text-[13px] text-ink outline-none ring-1 ring-line transition-shadow focus:ring-[3px] focus:ring-accent/40" />
            <div className="mt-5 flex justify-end gap-2">
              <Btn onClick={() => setDialog(null)}>{t("Cancel")}</Btn>
              <Btn
                primary
                disabled={!pieceName.trim()}
                onClick={() => {
                  const piece = makePiece(exp, dialog.ids, pieceName.trim());
                  setDialog(null);
                  if (!piece) return;
                  const next = [piece, ...pieces];
                  setPieces(next);
                  void savePieces(next).then(
                    () => setNotice(t("Kept in the toolbox, under My pieces.")),
                    () => setNotice(t("The piece could not be saved.")),
                  );
                }}
              >
                {t("Save")}
              </Btn>
            </div>
          </Modal>
        )}

        {dialog?.kind === "versions" && (
          <Modal title={t("Version history")} onClose={() => setDialog(null)}>
            {dialog.list.length === 0 ? (
              <p className="text-sm text-faint">{t("No version yet.")}</p>
            ) : (
              <div className="flex flex-col">
                {dialog.list.map((v) => (
                  <div key={v.time} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                    <div className="flex-1">
                      <div className="text-sm text-ink">{new Date(v.time).toLocaleString(lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}</div>
                      <div className="text-xs text-faint">
                        {v.label ?? t("Kept automatically")} · {v.exp.elements.length} {t("elements")}
                      </div>
                    </div>
                    <Btn
                      onClick={() => {
                        commit({ ...v.exp, id: exp.id });
                        backToStart();
                        setSelected([]);
                        setDialog(null);
                        setNotice(t("Version restored (Ctrl+Z brings back what you had)."));
                      }}
                    >
                      {t("Restore")}
                    </Btn>
                  </div>
                ))}
              </div>
            )}
          </Modal>
        )}

        {dialog?.kind === "export" && exportPic && (
          <Modal wide title={dialog.what === "setup" ? t("Picture of the setup") : t("Chronophotography record")} onClose={() => setDialog(null)}>
            <div className="overflow-hidden rounded-lg ring-1 ring-line" data-paper>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={svgUrl(exportPic.svg)} alt="" className="block w-full" />
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs text-muted">
              {t("Name of the experiment")}
              <input value={exp.name} onChange={(e) => commit({ ...exp, name: e.target.value }, false)} className="h-8 min-w-0 flex-1 rounded-lg bg-subtle px-3 text-sm text-ink outline-none ring-1 ring-line focus:ring-accent" />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Seg
                value={bw ? "bw" : "colour"}
                options={[
                  { value: "colour", label: t("Colour") },
                  { value: "bw", label: t("Black and white") },
                ]}
                onChange={(v) => setBw(v === "bw")}
              />
              <span className="flex-1" />
              <Btn onClick={() => void downloadSvg(exp, exportPic.svg, t(dialog.what === "setup" ? "setup" : "chronophotography"))}>SVG</Btn>
              <Btn onClick={() => void downloadPng(exp, exportPic, t(dialog.what === "setup" ? "setup" : "chronophotography")).catch(() => setNotice(t("The picture could not be made.")))}>PNG</Btn>
              <Btn
                primary
                onClick={() => {
                  const name = `${exp.name} · ${t(dialog.what === "setup" ? "Setup" : "Chronophotography")}`;
                  void saveToLibrary(pictureAsset(exp, exportPic, dialog.what, name)).then(said);
                  setDialog(null);
                }}
              >
                {t("Save to the library")}
              </Btn>
            </div>
          </Modal>
        )}

        {dialog?.kind === "keys" && (
          <Modal title={t("Keyboard shortcuts")} onClose={() => setDialog(null)}>
            <table className="w-full text-xs text-ink">
              <tbody>
                {(
                  [
                    ["Space", "Play / pause"],
                    ["← →", "Step by τ (while running), nudge the selection (setup)"],
                    ["Ctrl+Z / Ctrl+Y", "Undo / redo"],
                    ["Ctrl+C / Ctrl+V / Ctrl+D", "Copy / paste / duplicate"],
                    ["Ctrl+G / Ctrl+Shift+G", "Group / ungroup"],
                    ["Ctrl+A", "Select everything"],
                    ["Shift+click, Shift+drag", "Add to the selection, select with a frame"],
                    ["Alt+click", "Select one element of a group"],
                    ["Del", "Delete"],
                    ["Ctrl+0", "Fit the setup in the view"],
                    ["Ctrl+S", "Save a version"],
                    ["Esc", "Cancel"],
                  ] as const
                ).map(([k, what]) => (
                  <tr key={k} className="border-b border-line last:border-0">
                    <td className="py-1.5 pe-3 font-mono text-[11px] whitespace-nowrap text-muted">{k}</td>
                    <td className="py-1.5">{t(what)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Modal>
        )}
      </div>
    </LabCtx>
  );
}
