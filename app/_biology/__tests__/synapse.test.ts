import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { span as nerveSpan } from "../lessons/nerve/timing";
import { synapseLesson } from "../lessons/synapse";
import { drugsLesson } from "../lessons/drugs";
import { BUTTON_COUNT } from "../lessons/synapse/motoneuron";
import { synOut } from "../lessons/synapse/synPanel";
import { inhOut } from "../lessons/synapse/inhPanel";
import { nmjOut } from "../lessons/synapse/nmjPanel";
import { exptOut } from "../lessons/synapse/exptPanel";
import * as X from "../lessons/synapse/timing";
import * as Sm from "../lessons/synapse/sum";
import { sumOut } from "../lessons/synapse/sumPanel";
import { runAt, sumStore } from "../lessons/synapse/sumState";
import { apFrontAt, bindOf, BINDERS, buttonAt, contractionAt, eppMv, inhTime, ipspMv, MUSCLE_AP, muscleMv, nmjTime, caFlowsAt, caOpenAt, EPSP_AT, epspMv, eventAt, fateOf, FIRE_AT, fireAt, naFlowsAt, NT_N, ntRelease, PHASES, preMv, recallTime, receptorOpenAt, releaseAt, span, synMsAt, TRIP, vesicleAt } from "../lessons/synapse/timing";

describe("the synapse and integration", () => {
  it("phases follow one another; each phase and step happens at a level", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(synapseLesson.levels[synapseLesson.phaseLevel![p.id]], p.id).toBeDefined();
      for (const st of p.steps ?? []) expect(synapseLesson.levels[synapseLesson.phaseLevel![st.id] ?? synapseLesson.phaseLevel![p.id]], st.id).toBeDefined();
    }
  });

  it("every name drawn is an element; the levels under the leg can be reached", () => {
    const dir = path.join(__dirname, "../lessons/synapse");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx") && f !== "minis.tsx")) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      // the synapse scene is shared with the drugs lesson (its substance P synapse): those names are that lesson's
      for (const [, id] of src.matchAll(/id="([a-zA-Z0-9]+)"/g)) expect(synapseLesson.elements[id] ?? (f === "synapseScene.tsx" ? drugsLesson.elements[id] : undefined), `${f}: ${id}`).toBeDefined();
    }
    // the reflex scene's names, drawn again in the recall
    const reflex = fs.readFileSync(path.join(__dirname, "../lessons/nerve/reflex.tsx"), "utf8");
    for (const [, id] of reflex.matchAll(/id="([a-zA-Z0-9]+)"/g)) expect(synapseLesson.elements[id], `reflex: ${id}`).toBeDefined();
    expect(synapseLesson.elements.motorq.deeper).toBe("motoneuron");
    expect(synapseLesson.levels.leg.anchors.motoneuron).toBeDefined();
  });

  it("the recall replays the first lesson's reflex arc", () => {
    const a = nerveSpan("arc");
    const r = span("recall");
    expect(recallTime(r.start)).toBe(a.start);
    expect(recallTime(r.end + 50)).toBeLessThan(a.end);
    expect(recallTime(r.start + 2)).toBeCloseTo(a.start + 2);
  });

  it("buttons: both kinds; impulses come down then the button flashes; the motor neuron fires after the big volley", () => {
    expect(BUTTON_COUNT.exc).toBeGreaterThan(BUTTON_COUNT.inh);
    expect(BUTTON_COUNT.inh).toBeGreaterThan(10);
    // before the motor neuron is shown, nothing comes
    for (let i = 0; i < 20; i++) expect(buttonAt("exc", i, span("recall").end - 0.1)).toEqual({ imp: -1, flash: 0 });
    // in the big excitatory volley every excitatory button gets an impulse, then flashes
    const v = span("buttons").start + 8;
    for (let i = 0; i < BUTTON_COUNT.exc; i++) {
      let seen = false;
      let flashed = false;
      for (let t = v; t < v + 2.5; t += 0.05) {
        const s = buttonAt("exc", i, t);
        if (s.imp >= 0) seen = true;
        if (s.flash > 0) flashed = seen;
      }
      expect(seen && flashed, `button ${i}`).toBe(true);
    }
    expect(FIRE_AT).toBeGreaterThan(v + TRIP);
    expect(FIRE_AT).toBeLessThan(span("buttons").end);
    expect(fireAt(FIRE_AT - 1).down).toBe(-1);
    expect(fireAt(FIRE_AT + 0.5).down).toBeGreaterThan(0);
    expect(fireAt(FIRE_AT).hillock).toBe(1);
  });

  it("the excitatory synapse in order: impulse, Ca²⁺, exocytosis, binding and Na⁺, removal", () => {
    const c = span("calcium");
    const e = span("exocytosis");
    const b = span("binding");
    const r = span("removal");
    // Ca²⁺ only once the impulse has come, through open channels
    expect(caOpenAt(c.start)).toBe(0);
    expect(caFlowsAt(c.start + 2)).toEqual([]);
    expect(caOpenAt(c.start + 5)).toBe(1);
    expect(caFlowsAt(c.start + 5).length).toBeGreaterThan(0);
    expect(caOpenAt(r.start)).toBe(0);
    // the vesicles fuse during exocytosis, the molecules leave them after
    for (let i = 0; i < 5; i++) {
      expect(releaseAt(i)).toBeGreaterThan(e.start);
      expect(releaseAt(i) + 1.2).toBeLessThan(e.end);
      expect(vesicleAt(i, e.end).open).toBe(1);
      expect(vesicleAt(i, c.end).sink).toBe(0);
    }
    for (let m = 0; m < NT_N; m++) expect(ntRelease(m)).toBeLessThan(b.start);
    // two molecules on each receptor; each opens while both are bound; Na⁺ only through open ones
    expect(new Set(BINDERS.flat()).size).toBe(8);
    for (let k = 0; k < 4; k++) {
      const [m1, m2] = BINDERS[k].map((m) => bindOf(m)!);
      expect(m1.at).toBeGreaterThan(b.start);
      expect(m1.off).toBeGreaterThan(r.start);
      expect(receptorOpenAt(k, b.start)).toBe(0);
      expect(receptorOpenAt(k, Math.max(m1.at, m2.at) + 1)).toBe(1);
      expect(receptorOpenAt(k, r.end)).toBe(0);
    }
    expect(naFlowsAt(e.end - 0.1)).toEqual([]);
    expect(naFlowsAt(b.start + 6).length).toBeGreaterThan(0);
    // every molecule removed by the end: by the enzyme or taken back
    const ways = new Set<string>();
    for (let m = 0; m < NT_N; m++) {
      const f = fateOf(m);
      ways.add(f.by);
      expect(f.at + 3).toBeLessThan(r.end + 0.5);
      if (bindOf(m)) expect(f.at).toBeGreaterThan(bindOf(m)!.off);
    }
    expect([...ways].sort()).toEqual(["enzyme", "reuptake"]);
  });

  it("recordings: the button's action potential, then the EPSP after the synaptic delay, small and back to rest", () => {
    let t0 = -1;
    for (let t = span("excitatory").start; t < span("excitatory").end; t += 0.05) {
      const ms = synMsAt(t);
      expect(ms).toBeGreaterThanOrEqual(t0);
      t0 = ms;
    }
    expect(Math.max(...Array.from({ length: 100 }, (_, i) => preMv(i * 0.05)))).toBeGreaterThan(25);
    expect(epspMv(EPSP_AT)).toBe(-70);
    const peak = Math.max(...Array.from({ length: 300 }, (_, i) => epspMv(i * 0.05)));
    expect(peak).toBeGreaterThan(-64);
    expect(peak).toBeLessThan(-55);
    expect(epspMv(15)).toBeLessThan(-69);
    // the EPSP rises while Na⁺ comes in
    expect(epspMv(synMsAt(span("binding").start + 6))).toBeGreaterThan(-66);
    expect(eventAt(span("structure").start + 1)).toBe(-1);
    expect(eventAt(span("binding").start + 1)).toBe(3);
    const blank = synOut("en", true);
    expect(blank.cells.length).toBe(6);
    expect(blank.cells[1][1]).toBe("");
    expect(synOut("ar", false).cells[4][1]).toMatch(/Na⁺/);
  });

  it("the inhibitory synapse plays the same events on the excitatory time line; its IPSP goes down", () => {
    expect(synapseLesson.levels.inhsynapse.parent).toBe("motoneuron");
    expect(synapseLesson.levels.motoneuron.anchors.inhsynapse).toBeDefined();
    expect(synapseLesson.elements.inhibitory.deeper).toBe("inhsynapse");
    for (const id of ["gaba", "gabareceptor", "cl", "ipsp"]) expect(synapseLesson.elements[id], id).toBeDefined();
    // the map: steps onto steps, never backwards
    expect(inhTime(span("inhstructure").start)).toBe(span("structure").start);
    expect(inhTime(span("inhrelease").start)).toBeCloseTo(span("structure").end);
    expect(inhTime(span("chloride").start)).toBeCloseTo(span("binding").start);
    expect(inhTime(span("ipsp").start)).toBeCloseTo(span("removal").start);
    let last = -1;
    for (let t = span("inhibitory").start; t <= span("inhibitory").end; t += 0.1) {
      expect(inhTime(t)).toBeGreaterThanOrEqual(last);
      last = inhTime(t);
    }
    // Cl⁻ comes in while GABA holds the channels open (the same flows as Na⁺ at the excitatory one)
    expect(naFlowsAt(inhTime(span("chloride").start + 6)).length).toBeGreaterThan(0);
    expect(naFlowsAt(inhTime(span("inhrelease").start + 2))).toEqual([]);
    const low = Math.min(...Array.from({ length: 300 }, (_, i) => ipspMv(i * 0.05)));
    expect(low).toBeLessThan(-73);
    expect(low).toBeGreaterThan(-80);
    expect(ipspMv(15)).toBeGreaterThan(-71);
    const t = inhOut("en", true);
    expect(t.cells[0]).toEqual(["", "Excitatory synapse", "Inhibitory synapse"]);
    expect(t.cells.slice(1).every((r) => r[2] === "" && r[1] !== "")).toBe(true);
  });

  it("the neuromuscular junction: reached from the end plate; the end-plate potential reaches the threshold, the fibre answers and contracts", () => {
    expect(synapseLesson.levels.junction.parent).toBe("leg");
    expect(synapseLesson.levels.leg.anchors.junction).toBeDefined();
    expect(synapseLesson.elements.endplate.deeper).toBe("junction");
    for (const id of ["ach", "achreceptor", "ache", "cholineup", "choline", "sarcolemma", "myofibril", "epp", "muscleap"]) expect(synapseLesson.elements[id], id).toBeDefined();
    expect(nmjTime(span("plate").start)).toBe(span("structure").start);
    expect(nmjTime(span("achbinding").start)).toBeCloseTo(span("binding").start);
    expect(nmjTime(span("ache").start)).toBeCloseTo(span("removal").start);
    // the end-plate potential crosses −55 mV before the muscle action potential starts; that one goes up to +30
    const before = Array.from({ length: 200 }, (_, i) => i * 0.0125).filter((ms) => ms < MUSCLE_AP);
    expect(Math.max(...before.map(eppMv))).toBeLessThan(-55);
    expect(Math.max(...Array.from({ length: 200 }, (_, i) => eppMv(i * 0.05)))).toBeGreaterThan(-55);
    expect(Math.abs(muscleMv(MUSCLE_AP) - muscleMv(MUSCLE_AP - 0.01))).toBeLessThan(3);
    expect(Math.max(...Array.from({ length: 300 }, (_, i) => muscleMv(i * 0.05)))).toBeGreaterThan(25);
    expect(apFrontAt(MUSCLE_AP - 0.1)).toBe(-1);
    expect(apFrontAt(MUSCLE_AP + 1)).toBeGreaterThan(10);
    // the fibre contracts after its action potential, then relaxes
    expect(contractionAt(MUSCLE_AP)).toBe(0);
    expect(contractionAt(8)).toBe(1);
    expect(contractionAt(15)).toBe(0);
    const t = nmjOut("en", true);
    expect(t.cells.length).toBe(7);
    expect(t.cells.slice(1).every((r) => r[1] === "")).toBe(true);
  });

  it("the classic experiments: each one changes one thing, and the fibre answers (or not) as it should", () => {
    for (const id of ["micropipette", "antibody", "curare", "eserine"]) expect(synapseLesson.elements[id], id).toBeDefined();
    expect(synapseLesson.experiments!.map((e) => e.id)).toEqual([...X.EXPTS, "integration"]);
    expect(synapseLesson.panels!.find((p) => p.id === "nmj")!.until).toBe(span("experiments").start);
    // the junction level plays the experiments on the excitatory time line
    expect(X.junctionTime(span("plate").start)).toBe(span("structure").start);
    expect(X.exptAt(span("curare").start + 3)).toEqual({ id: "curare", local: expect.closeTo(3) });
    expect(X.exptAt(span("eserine").end - 0.01)?.id).toBe("eserine");
    expect(X.exptTime(span("noca").start + 1)).toBeCloseTo(span("calcium").start + 0.5);
    expect(X.exptTime(span("noca").end - 1e-3)).toBeCloseTo(span("removal").end - 0.05, 1);
    expect(X.exptTime(span("immuno").start + 9)).toBe(span("structure").start + 1);
    const mid = span("binding").start + 3;
    // without Ca²⁺ and with curare nothing binds, no channel opens, no Na⁺ enters; the fibre stays at rest
    for (const x of ["noca", "curare"] as const) {
      expect(BINDERS.flat().every((m) => X.bindX(m, x) === null)).toBe(true);
      expect([0, 1, 2, 3].every((k) => X.openX(k, mid, x) === 0)).toBe(true);
      expect(X.naFlowsAt(mid, x)).toEqual([]);
      expect(Math.max(...Array.from({ length: 300 }, (_, i) => X.exptMv(x, i * 0.05)!.post))).toBe(-70);
      expect(X.exptFront(x, 6)).toBe(-1);
      expect(X.exptContraction(x, 8)).toBe(0);
    }
    // without Ca²⁺ nothing is released; with curare ACh is released and still removed by AChE
    expect(X.fateX(0, "noca").at).toBe(Infinity);
    expect(Number.isFinite(X.fateX(BINDERS[0][0], "curare").at)).toBe(true);
    // the injection: no impulse in the terminal, the fibre still fires and contracts
    // each injected molecule that binds is out of the micropipette and in its place before it moves to its site
    for (const m of BINDERS.flat()) expect(X.puffAt(m) + 1.1).toBeLessThan(bindOf(m)!.at - 1);
    expect(Math.max(...Array.from({ length: 300 }, (_, i) => X.exptMv("inject", i * 0.05)!.pre))).toBe(-70);
    expect(Math.max(...Array.from({ length: 300 }, (_, i) => X.exptMv("inject", i * 0.05)!.post))).toBeGreaterThan(25);
    expect(X.naFlowsAt(mid, "inject").length).toBeGreaterThan(0);
    // eserine: ACh stays bound, the channels stay open, the fibre fires again and again and stays contracted
    expect(X.bindX(BINDERS[0][0], "eserine")!.off).toBe(Infinity);
    expect(X.openX(0, span("removal").end - 1, "eserine")).toBe(1);
    expect(receptorOpenAt(0, span("removal").end - 1)).toBe(0);
    expect(X.naFlowsAt(span("removal").start + 5, "eserine").length).toBeGreaterThan(0);
    const peaks = Array.from({ length: 1500 }, (_, i) => i * 0.01).filter((ms) => X.exptMv("eserine", ms)!.post > 0 && X.exptMv("eserine", ms - 0.01)!.post <= 0);
    expect(peaks.length).toBeGreaterThanOrEqual(3);
    expect(X.exptContraction("eserine", 14.9)).toBe(1);
    expect(X.fateX(4, "eserine").at).toBe(Infinity);
    // the antibodies all reach the receptors before the result is told
    for (let j = 0; j < X.ANTIBODY_N; j++) expect(X.antibodyAt(j, X.EXPT_RESULT.immuno)).toBe(1);
    // each result is told while its experiment plays
    for (const id of X.EXPTS) expect(span(id).start + X.EXPT_RESULT[id]).toBeLessThan(span(id).end);
    const t = exptOut("en", true);
    expect(t.cells[0]).toEqual(["Experiment", "Terminal", "Muscle fibre", "Conclusion"]);
    expect(t.cells.length).toBe(6);
    expect(t.cells.slice(1).every((r) => r[0] !== "" && r[1] !== "" && r[2] === "" && r[3] === "")).toBe(true);
  });

  it("integration: alone a PSP stays below the threshold; close EPSPs, or two fibres at once, fire it; the IPSP holds it back", () => {
    expect(synapseLesson.levels.summation.parent).toBe("motoneuron");
    expect(synapseLesson.levels.motoneuron.anchors.summation).toBeDefined();
    for (const id of ["efibre", "ifibre", "temporal", "spatial", "integration", "stimulator", "recelectrode", "actionpotential"]) expect(synapseLesson.elements[id], id).toBeDefined();
    const { LESSON_SUM: run, firesOf, peakMv, somaMv, sumMv } = Sm;
    // one EPSP, one IPSP
    expect(firesOf(run.single)).toEqual([]);
    expect(peakMv([{ fibre: "e1", ms: 3 }])).toBeLessThan(Sm.THRESH);
    expect(Math.min(...Array.from({ length: 600 }, (_, i) => sumMv(run.single, i * 0.05)))).toBeLessThan(Sm.REST - 5);
    // far apart no, close together yes (temporal)
    expect(peakMv(Sm.LESSON_SUM.temporal.slice(0, 2))).toBeLessThan(Sm.THRESH);
    const ft = firesOf(run.temporal);
    expect(ft.length).toBe(1);
    expect(ft[0]).toBeGreaterThan(20);
    expect(ft[0]).toBeLessThan(Sm.RESULT_MS.temporal);
    // E2 alone no, E1 + E2 yes (spatial)
    expect(firesOf(run.spatial).length).toBe(1);
    expect(firesOf(run.spatial)[0]).toBeGreaterThan(14);
    expect(firesOf(run.spatial)[0]).toBeLessThan(Sm.RESULT_MS.spatial);
    // E1 + E2 fire, E1 + E2 + I do not
    const fi = firesOf(run.inhibit);
    expect(fi.length).toBe(1);
    expect(fi[0]).toBeLessThan(12);
    // the action potential goes up to about +30 mV and the trace is continuous
    expect(Math.max(...Array.from({ length: 600 }, (_, i) => somaMv(run.spatial, i * 0.05)))).toBeGreaterThan(25);
    for (const r of Object.values(run)) for (let i = 1; i < 600; i++) expect(Math.abs(somaMv(r, i * 0.05) - somaMv(r, (i - 1) * 0.05)), String(i)).toBeLessThan(30);
    // each run ends inside its step, the lesson's runs follow the step being played
    for (const st of Sm.SUM_STEPS) {
      expect(span(st).start + Sm.RUN_LEAD + Sm.SUM_MS / Sm.MS_PER_S).toBeLessThanOrEqual(span(st).end);
      expect(runAt(span(st).start + 2)!.shocks).toBe(run[st]);
    }
    expect(runAt(span("sumsetup").start + 1)).toBeNull();
    // the bench: shocks placed and taken away; a strong burst fires more than once
    sumStore.clear();
    sumStore.toggle("e1", 4.2);
    expect(sumStore.get().draft).toEqual([{ fibre: "e1", ms: 4 }]);
    sumStore.toggle("e1", 4.4);
    expect(sumStore.get().draft).toEqual([]);
    expect(firesOf([..."0123456789".split("").map((k) => ({ fibre: "e1" as const, ms: 2 + Number(k) })), ...[2, 5, 8, 11].map((ms) => ({ fibre: "e2" as const, ms }))]).length).toBeGreaterThan(1);
    const t = sumOut("en", true);
    expect(t.cells[0]).toEqual(["№", "E1 (ms)", "E2 (ms)", "I (ms)", "Motor neuron"]);
    expect(t.cells.length).toBe(5);
    expect(t.cells.slice(1).every((r) => r[4] === "")).toBe(true);
    expect(sumOut("en", false).cells[3][4]).toBe("action potential");
  });
});
