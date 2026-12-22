"use client";
// Electricity Lab. Lives apart from exam making and the other Labs: everything is in app/_electricity.
// Layout: top bar · parts library | 3D bench (inspector floating) | schematic panel.

import dynamic from "next/dynamic";
import "./electricity.css";
import { TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HOUSE, houseReadings } from "./catalog/house";
import { defOf } from "./catalog/parts";
import { type BenchDoc, CABLE_COLORS, type Part, type TerminalId, emptyDoc, newId } from "./core/doc";
import { freePlace } from "./core/geometry";
import { fileState } from "./core/labFiles";
import { loadAutosave, startAutosave, startKeeping } from "./core/library";
import { stepEnergy } from "./catalog/energy";
import { analyze } from "./core/ac";
import { circuitState, clockStore, scopeHistory, useClock, withCircuitState } from "./core/clock";
import { shareOnContact } from "./core/charges";
import { copyPart, hasCopy, pasteCopy } from "./core/clipboard";
import { benchFieldOf, overloads, reactiveKeys, reader, solve, stepCircuit, trips } from "./core/solver";
import { benchStore, edit, nextLabel, useBench } from "./core/store";
import { SchematicPanel } from "./schematic/SchematicPanel";
import { useAppLang } from "./i18n/lang";
import { S } from "./strings";
import { Library, MyBenches, ReadyBenches, TopBar, Versions } from "./ui/Chrome";
import { openBench, openDoubleClicked, openSaved, saveBench } from "./ui/fileActions";
import { benchFromCircuit } from "./core/fromCircuit";
import { takeHandedCircuit } from "@/app/_lib/circuit/handoff";
import { registerOpener } from "@/app/_labkit/openers";
import { BenchLoader } from "./ui/BenchLoader";
import { ClockDock } from "./ui/ClockDock";
import { DataDrawer, makeRow } from "./ui/DataDrawer";
import { schematicSvg, svgToPng, toExam, toFile } from "./ui/exports";
import { takePhoto } from "./view3d/photo";
import { FocusBar } from "./ui/FocusBar";
import { Inspector } from "./ui/Inspector";
import { STUDIED, type StudyState, StudyScreen, studyDefaults } from "./study/StudyScreen";
import type { Selection } from "./view3d/Bench3D";
import type { Focus, FocusView, Zoom } from "./view3d/camera";

const Bench3D = dynamic(() => import("./view3d/Bench3D"), { ssr: false });

/** The bench shown the very first time: a battery, a lamp, a switch and a breadboard with a resistor and an LED. */
function starterBench(): BenchDoc {
  const d = emptyDoc();
  const part = (kind: string, label: string, x: number, z: number, extra: Partial<Part> = {}): Part => ({
    id: newId(kind.slice(0, 3)),
    kind,
    label,
    x,
    z,
    rot: 0,
    props: {},
    state: {},
    ...extra,
  });
  const bb = part("breadboard", "BB1", 19, -5);
  return {
    ...d,
    parts: [
      part("battery", "G1", -21, 5),
      part("lamp", "L1", -5, -8),
      part("switch", "K1", 7, 8),
      bb,
      part("resistor", "R1", 0, 0, { host: bb.id, col: 2, row: "b" }),
      part("led", "D1", 0, 0, { host: bb.id, col: 6, row: "d" }),
    ],
  };
}

export default function ElectricityClient() {
  // the exam app's language; the whole view is drawn again when it changes
  const lang = useAppLang();
  const { doc } = useBench();
  const [ready, setReady] = useState(false);
  // the 3D bench has drawn its first picture: the loading screen fades away
  const [shown, setShown] = useState(false);
  const onShown = useCallback(() => setShown(true), []);
  const [selectedRaw, setSelected] = useState<Selection>(null);
  const [pendingRaw, setPending] = useState<TerminalId | null>(null);
  // a selection or a pending cable end that no longer exists (undo, another bench) counts as none
  const selected: Selection =
    selectedRaw && (selectedRaw.kind === "part" ? doc.parts : doc.wires).some((x) => x.id === selectedRaw.id) ? selectedRaw : null;
  const pending = pendingRaw && doc.parts.some((p) => p.id === pendingRaw.slice(0, pendingRaw.indexOf(":"))) ? pendingRaw : null;
  const [dots, setDots] = useState(true);
  const [quality, setQuality] = useState<"high" | "low">("high");
  const [viewKey, setViewKey] = useState(0);
  const [schematic, setSchematic] = useState<"off" | "auto" | "draw">("off");
  const [dataOpen, setDataOpen] = useState(false);
  const [focusRaw, setFocus] = useState<Focus | null>(null);
  // a focused part that no longer exists (removed, undo, another bench) ends the focus
  const focus = focusRaw && doc.parts.some((p) => p.id === focusRaw.id) ? focusRaw : null;
  const focusedPart = focus ? doc.parts.find((p) => p.id === focus.id) : undefined;
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const [myBenches, setMyBenches] = useState(false);
  const [readyOpen, setReadyOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // the study of parts: open or not, and what it shows (kept while the bench is shown)
  const [studyOpen, setStudyOpen] = useState(false);
  const [studySt, setStudySt] = useState<StudyState>(studyDefaults);

  // the bench kept last time (or the starter bench), then keep saving it
  useEffect(() => {
    let stops: (() => void)[] = [];
    let alive = true;
    void loadAutosave()
      .catch(() => null)
      .then((saved) => {
        if (!alive) return;
        const first = saved ?? starterBench();
        benchStore.load(first);
        fileState.set({ saved: first });
        // a circuit drawn on the 2D circuits page: built here as a new bench (the one kept last time goes to My benches)
        const drawn = takeHandedCircuit();
        if (drawn) window.history.replaceState(null, "", window.location.pathname);
        return drawn ? openSaved({ ...benchFromCircuit(drawn), title: S.fromDrawing }).catch(() => {}) : undefined;
      })
      .then(() => {
        if (!alive) return;
        stops = [startAutosave(benchStore), startKeeping(benchStore)];
        stops.push(registerOpener("electricity", (f) => openDoubleClicked(f).then((ok) => void (!ok && setNotice(S.file.invalid)))));
        setReady(true);
      });
    return () => {
      alive = false;
      stops.forEach((s) => s());
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  // DC, or a period of AC followed: averages and effective values; slow AC is shown live
  const analysis = useMemo(() => analyze(doc.parts, doc.wires), [doc.parts, doc.wires]);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!analysis.slow) return;
    const t0 = performance.now();
    let last = 0;
    let raf = 0;
    const loop = (ms: number) => {
      if (ms - last > 33) {
        last = ms;
        setNow((ms - t0) / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [analysis.slow]);
  // capacitors and coils: the circuit follows the bench clock, from what they hold now
  const reactive = useMemo(() => reactiveKeys(doc.parts).length > 0, [doc.parts]);
  const clock = useClock();
  const simNow = clockStore.sim();
  const benchT = clock.t;
  const sol = useMemo(() => {
    if (reactive) return solve(doc.parts, doc.wires, benchT, { state: circuitState(simNow) });
    return analysis.slow ? solve(doc.parts, doc.wires, now) : analysis.avg;
  }, [reactive, simNow, benchT, analysis, now, doc.parts, doc.wires]);
  const rms = reactive ? sol : analysis.rms;
  const acFast = !reactive && analysis.ac && !analysis.slow;
  const field = useMemo(() => benchFieldOf(doc.parts, sol), [doc.parts, sol]);

  // the bench clock: advance what heats or moves, from the present powers; record by itself if asked
  const timed = doc.parts.some((p) => defOf(p.kind)?.timed);
  const [autoEvery, setAutoEvery] = useState(0);
  const live = useRef({ doc, sol, rms, field, autoEvery });
  useEffect(() => {
    live.current = { doc, sol, rms, field, autoEvery };
  });
  useEffect(() => clockStore.reset(), [doc.benchId]);
  useEffect(() => {
    if (!timed) return;
    let raf = 0;
    let last = performance.now();
    const loop = (ms: number) => {
      const c = clockStore.get();
      const real = Math.min(0.1, (ms - last) / 1000);
      last = ms;
      if (c.running) {
        const dt = real * c.speed;
        const { doc: d, rms: r } = live.current;
        let s = clockStore.sim();
        if (reactiveKeys(d.parts).length) {
          // step the circuit in small steps (at most 400 a frame), and record what the oscilloscopes see
          const n = Math.min(400, Math.max(1, Math.ceil(dt / 0.0005)));
          const h = dt / n;
          let state = circuitState(s);
          const scopes = d.parts.filter((p) => p.kind === "oscilloscope");
          for (let k = 0; k < n; k++) {
            const t0 = c.t + k * h;
            const step = stepCircuit(d.parts, d.wires, t0, h, state);
            state = step.state;
            s = stepEnergy(d.parts, (id) => step.sol.el.get(id)?.p ?? 0, s, h);
            for (const o of scopes) {
              const every = Number(o.props.tdiv ?? 0.005) / 40;
              for (const input of ["y1", "y2"]) scopeHistory.add(`${o.id}:${input}`, t0 + h, step.sol.el.get(`${o.id}:${input}`)?.u ?? 0, every);
            }
          }
          s = withCircuitState(s, state);
        } else {
          const n = Math.max(1, Math.ceil(dt / 0.5));
          for (let k = 0; k < n; k++) s = stepEnergy(d.parts, (id) => r.el.get(id)?.p ?? 0, s, dt / n);
        }
        const before = c.t;
        clockStore.advance(dt, s);
        const every = live.current.autoEvery;
        if (every > 0 && Math.floor((before + dt) / every) > Math.floor(before / every)) {
          const { sol: so, rms: rr, field: f } = live.current;
          const row = makeRow(live.current.doc, so, rr, f, clockStore.get().t);
          benchStore.quiet((dd) => edit.setData(dd, (x) => ({ ...x, rows: [...x.rows, row] })));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [timed]);

  // static electricity: a charged rod touching an electroscope's knob shares its charge (once per touch)
  const touching = useRef(new Set<string>());
  useEffect(() => {
    const changes = shareOnContact(doc.parts, touching.current);
    if (changes.length) benchStore.quiet((d) => changes.reduce((dd, c) => edit.setProps(dd, c.id, { charge: c.charge }), d));
  }, [doc.parts]);

  // overloaded parts fail after their own delay: lamps burn out, fuses melt, steel wool burns, breakers trip
  // (by themselves: not an undo step)
  useEffect(() => {
    const list = overloads(doc.parts, rms);
    const timers = list.map((o) =>
      setTimeout(() => benchStore.quiet((d) => edit.setState(d, o.id, o.fails === "open" ? { closed: false } : { blown: true })), o.ms),
    );
    for (const t of trips(doc.parts, rms)) timers.push(setTimeout(() => benchStore.quiet((d) => edit.setProps(d, t.id, t.props)), t.ms));
    return () => timers.forEach(clearTimeout);
  }, [rms, doc.parts]);

  // the house: its readings, and the energy its meter counts (1 s on screen = 1 h of use)
  const housePart = doc.parts.find((p) => p.kind === "house");
  const houseR = housePart ? houseReadings(reader(sol, housePart.id), (n) => sol.v.get(n.startsWith("_") ? `${housePart.id}:${n}` : n) ?? 0) : null;
  const [energy, setEnergy] = useState({ bench: "", kwh: 0 });
  const powerRef = useRef(0);
  useEffect(() => {
    powerRef.current = houseR?.total ?? 0;
  });
  const houseId = housePart?.id;
  useEffect(() => {
    if (!houseId) return;
    const bench = doc.benchId;
    const t = setInterval(() => setEnergy((e) => ({ bench, kwh: (e.bench === bench ? e.kwh : 0) + (powerRef.current * 0.25) / 1000 })), 250);
    return () => clearInterval(t);
  }, [houseId, doc.benchId]);
  const kwh = energy.bench === doc.benchId ? energy.kwh : 0;

  const onTerminal = useCallback(
    (t: TerminalId) => {
      setSelected(null);
      if (!pending) return setPending(t);
      if (pending === t) return setPending(null);
      const a = pending;
      benchStore.change((d) => edit.addWire(d, { id: newId("w"), a, b: t, color: CABLE_COLORS[d.wires.length % CABLE_COLORS.length] }));
      setPending(null);
    },
    [pending],
  );
  const onSelect = useCallback((s: Selection) => {
    setPending(null);
    setSelected(s);
  }, []);
  const onToggleSwitch = useCallback((id: string) => {
    benchStore.change((d) => edit.setState(d, id, { closed: !d.parts.find((p) => p.id === id)?.state.closed }));
  }, []);
  /** the copied part put on the bench, selected */
  const pasteHere = useCallback(() => {
    const out = pasteCopy(benchStore.get().doc);
    if (!out) return setNotice(S.library.boardFull);
    benchStore.change(() => out.doc);
    setPending(null);
    setSelected({ kind: "part", id: out.id });
  }, []);
  const onBackground = useCallback(() => {
    setPending(null);
    setSelected(null);
  }, []);
  /** look at a part closely (from the side asked, or the one in use), selected; the same part again ends it */
  const focusOn = useCallback((id: string, view?: FocusView, toggle = false) => {
    setPending(null);
    setSelected({ kind: "part", id });
    setFocus((f) => (toggle && f?.id === id ? null : { id, view: view ?? (f?.id === id ? f.view : "angle"), n: (f?.n ?? 0) + 1 }));
  }, []);
  const unfocus = useCallback(() => setFocus(null), []);

  const add = (kind: string) => {
    const def = defOf(kind);
    if (!def) return;
    const d = benchStore.get().doc;
    const base: Part = { id: newId(kind.slice(0, 3)), kind, label: nextLabel(d.parts, kind), x: 0, z: 0, rot: 0, props: {}, state: {} };
    if (def.mount === "board") {
      const boards = d.parts.filter((p) => p.kind === "breadboard");
      const sel = selected?.kind === "part" ? d.parts.find((p) => p.id === selected.id) : undefined;
      const order = [...boards].sort((a, b) => (a.id === sel?.id || a.id === sel?.host ? -1 : b.id === sel?.id || b.id === sel?.host ? 1 : 0));
      if (!order.length) return setNotice(S.library.noBoard);
      for (const b of order) {
        const at = freePlace(d.parts, d.wires, base, b.id);
        if (at) {
          benchStore.change((dd) => edit.addPart(dd, { ...base, host: b.id, ...at }));
          setPending(null);
          return setSelected({ kind: "part", id: base.id });
        }
      }
      return setNotice(S.library.boardFull);
    }
    // a bench part: the first free spot in view (front row, then back row)
    const spots = [18, -20].flatMap((z) => [-18, -4, 10, 24, -30].map((x) => ({ x, z })));
    const free = spots.find((s) => d.parts.filter((p) => !p.host).every((p) => Math.abs(p.x - s.x) > 12 || Math.abs(p.z - s.z) > 10)) ?? {
      x: 0,
      z: 0,
    };
    benchStore.change((dd) => edit.addPart(dd, { ...base, ...free, state: { ...def.initial } }));
    setPending(null);
    setSelected({ kind: "part", id: base.id });
  };

  /** pictures for exams: to the exam editor's images, or to a file */
  const exportPicture = async (what: "schematicExam" | "photoExam" | "photoHiddenExam" | "schematicFile" | "photoFile") => {
    const d = benchStore.get().doc;
    let pic: { url: string; w: number; h: number } | null = null;
    if (what.startsWith("schematic")) {
      const s = schematicSvg(d);
      if (s) pic = { url: await svgToPng(s.svg, s.w, s.h), w: s.w, h: s.h };
    } else pic = await takePhoto(what === "photoHiddenExam");
    if (!pic) return setNotice(S.file.nothing);
    if (what.endsWith("File")) {
      await toFile(pic.url, `${d.title || S.untitled} - ${what === "schematicFile" ? S.exportName.schematic : S.exportName.photo}`);
      return;
    }
    const name = what === "schematicExam" ? "schematic" : what === "photoExam" ? "photo" : "photoHidden";
    setNotice((await toExam(d, name, pic.url, pic.w / pic.h)) ? S.file.added : S.file.failed);
  };

  const removeSelected = useCallback(() => {
    if (!selected) return;
    if (selected.kind === "wire") benchStore.change((d) => edit.removeWire(d, selected.id));
    else benchStore.change((d) => edit.removeParts(d, [selected.id]));
    setSelected(null);
  }, [selected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // the bench's keys do nothing while a part is studied
      if (studyOpen) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input,textarea,select")) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z" && !e.shiftKey) {
        e.preventDefault();
        benchStore.undo();
      } else if (mod && (k === "y" || (k === "z" && e.shiftKey))) {
        e.preventDefault();
        benchStore.redo();
      } else if (mod && k === "s") {
        e.preventDefault();
        void saveBench(e.shiftKey);
      } else if (mod && k === "o") {
        e.preventDefault();
        void openBench().then((ok) => !ok && setNotice(S.file.invalid));
      } else if (mod && (k === "c" || k === "d") && selected?.kind === "part") {
        e.preventDefault();
        copyPart(benchStore.get().doc, selected.id);
        if (k === "d") pasteHere();
      } else if (mod && k === "v" && hasCopy()) {
        e.preventDefault();
        pasteHere();
      } else if (mod) return;
      else if (e.key === "Delete" || e.key === "Backspace") removeSelected();
      else if (k === "r" && selected?.kind === "part") benchStore.change((d) => edit.rotate(d, selected.id));
      else if (e.key === "Escape") {
        // a cable being drawn first, then the focus, then the selection
        if (pending) setPending(null);
        else if (focus) unfocus();
        else onBackground();
      } else if (k === "f" && selected?.kind === "part") focusOn(selected.id, undefined, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [removeSelected, selected, onBackground, pasteHere, pending, focus, unfocus, focusOn, studyOpen]);

  const selectedPart = selected?.kind === "part" ? selected.id : null;

  return (
    <div key={lang} className="elec flex h-full w-full select-none flex-col">
      <TopBar
        dots={dots}
        setDots={setDots}
        quality={quality}
        setQuality={setQuality}
        onResetView={() => {
          setFocus(null);
          setViewKey((k) => k + 1);
        }}
        schematicOpen={schematic !== "off"}
        toggleSchematic={() => setSchematic((s) => (s === "off" ? "auto" : "off"))}
        dataOpen={dataOpen}
        toggleData={() => setDataOpen((o) => !o)}
        onMyBenches={() => setMyBenches(true)}
        onVersions={() => setVersionsOpen(true)}
        onReady={() => setReadyOpen(true)}
        onExport={(w) => void exportPicture(w)}
        onNotice={setNotice}
        study={studyOpen}
        toggleStudy={() => setStudyOpen((o) => !o)}
      />
      {studyOpen ? (
        <StudyScreen st={studySt} set={setStudySt} onClose={() => setStudyOpen(false)} quality={quality} />
      ) : (
        <div className="flex min-h-0 flex-1">
          {!housePart && <Library onAdd={add} />}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
              {ready && (
                <Bench3D
                  doc={doc}
                  sol={sol}
                  rms={rms}
                  acFast={acFast}
                  clockT={reactive ? clock.t : null}
                  selected={selected}
                  pending={pending}
                  dots={dots}
                  quality={quality}
                  viewKey={viewKey}
                  focus={focus}
                  zoom={zoom}
                  field={field}
                  house={housePart && houseR ? { part: housePart, r: houseR, kwh } : undefined}
                  onSelect={onSelect}
                  onTerminal={onTerminal}
                  onToggleSwitch={onToggleSwitch}
                  onBackground={onBackground}
                  onFocusPart={focusOn}
                  onBackgroundDouble={unfocus}
                  onShown={onShown}
                />
              )}
              <BenchLoader done={shown} />
              {focus && focusedPart && !housePart && (
                <FocusBar
                  label={focusedPart.label}
                  view={focus.view}
                  onView={(v) => focusOn(focus.id, v)}
                  onZoom={(k) => setZoom((z) => ({ k, n: (z?.n ?? 0) + 1 }))}
                  onClose={unfocus}
                />
              )}
              <div className="pointer-events-none absolute right-4 top-4 flex flex-col items-end gap-3">
                {sol.shortCircuit.length > 0 && (
                  <div className="e-glass pointer-events-auto flex items-center gap-2 rounded-full py-2 pe-4 ps-2.5 text-[13px] font-semibold text-(--e-red-ink)">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#ff3b30] text-[#ffffff]">
                      <TriangleAlert size={13} strokeWidth={2.5} />
                    </span>
                    {S.shortCircuit}
                  </div>
                )}
                <Inspector
                  doc={doc}
                  sol={sol}
                  rms={!reactive && analysis.ac ? rms : undefined}
                  field={field}
                  selected={housePart ? { kind: "part", id: housePart.id } : selected}
                  onFocus={(id) => focusOn(id, undefined, true)}
                  focused={focus?.id ?? null}
                  onStudy={(p) => {
                    const open = STUDIED[p.kind];
                    if (!open) return;
                    setStudySt((s) => open({ ...s, view: "outside" }, { ...defOf(p.kind)?.defaults, ...p.props }));
                    setStudyOpen(true);
                  }}
                  onDuplicate={(id) => {
                    copyPart(benchStore.get().doc, id);
                    pasteHere();
                  }}
                  house={
                    houseR
                      ? { r: houseR, kwh, cost: kwh * HOUSE.pricePerKWh, onResetEnergy: () => setEnergy({ bench: doc.benchId, kwh: 0 }) }
                      : undefined
                  }
                />
              </div>
              {timed && <ClockDock />}
              {notice && (
                <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-(--e-pop) px-4 py-2 text-[13px] font-medium text-(--e-on-pop) shadow-(--e-shadow) backdrop-blur-xl">
                  {notice}
                </div>
              )}
            </div>
            {dataOpen && (
              <DataDrawer
                doc={doc}
                sol={sol}
                rms={rms}
                field={field}
                autoEvery={autoEvery}
                setAutoEvery={setAutoEvery}
                onNotice={setNotice}
                onClose={() => setDataOpen(false)}
              />
            )}
          </div>
          {schematic !== "off" && (
            <div className="w-[38%] min-w-[340px] border-l border-(--e-edge)">
              <SchematicPanel
                doc={doc}
                mode={schematic}
                setMode={setSchematic}
                selectedPart={selectedPart}
                onSelectPart={(id) => onSelect(id ? { kind: "part", id } : null)}
                onClose={() => setSchematic("off")}
              />
            </div>
          )}
        </div>
      )}
      {myBenches && <MyBenches onClose={() => setMyBenches(false)} />}
      {readyOpen && <ReadyBenches onClose={() => setReadyOpen(false)} />}
      {versionsOpen && <Versions onClose={() => setVersionsOpen(false)} />}
    </div>
  );
}
