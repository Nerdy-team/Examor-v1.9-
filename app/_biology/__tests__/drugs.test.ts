import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { drugsLesson } from "../lessons/drugs";
import { painCounts, painOut } from "../lessons/drugs/painPanel";
import { spOut } from "../lessons/drugs/spPanel";
import { enkOut } from "../lessons/drugs/enkPanel";
import { drugOut } from "../lessons/drugs/drugPanel";
import { depOut } from "../lessons/drugs/depPanel";
import { benchOut } from "../lessons/drugs/benchPanel";
import { doseEffect, MORPH_MAX, NALOX_MAX } from "../lessons/drugs/dose";
import { DOSE_BENCH, doseRunAt, doseStore, LESSON_DOSE } from "../lessons/drugs/doseState";
import { view } from "../core/view";
import { condEpspMv, recOn, vesOn } from "../lessons/synapse/timing";
import * as D from "../lessons/drugs/timing";
import { BINDERS, epspMv, lessEpspMv, LESS_REC, NT_N, openX, receptorOpenAt, releasedM, span as synSpan, synMsAt } from "../lessons/synapse/timing";
import { brainAt, DESCEND_AT, enkAt, impulsesAt, PAIN_TRIP, painEmit, PHASES, pinAt, PRICK_AT, relayed, span, spTime, synapseAt, enkTime, enkBindAt, enkDampAt, enkSignalAt, OPIOID_N } from "../lessons/drugs/timing";

describe("drugs and the synapse", () => {
  it("phases follow one another; each phase and step happens at a level", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(drugsLesson.levels[drugsLesson.phaseLevel![p.id]], p.id).toBeDefined();
      for (const st of p.steps ?? []) expect(drugsLesson.levels[drugsLesson.phaseLevel![st.id] ?? drugsLesson.phaseLevel![p.id]], st.id).toBeDefined();
    }
  });

  it("every name drawn is an element, the leg and cord's included", () => {
    const dir = path.join(__dirname, "../lessons/drugs");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx") && f !== "minis.tsx")) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/id="([a-zA-Z0-9]+)"/g)) expect(drugsLesson.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (const id of ["leg", "bone", "quadriceps", "hamstring", "tendon", "spindle", "cord", "greymatter", "nerve", "ganglion"]) expect(drugsLesson.elements[id], id).toBeDefined();
  });

  it("the pin pricks, then the pain fibre carries impulses to the dorsal horn", () => {
    expect(pinAt(span("prick").start)).toBe(0);
    expect(pinAt(PRICK_AT + 1)).toBe(1);
    expect(impulsesAt(PRICK_AT).pain).toEqual([]);
    expect(impulsesAt(PRICK_AT + 3).pain.length).toBeGreaterThan(2);
    // nothing reaches the cord before the ascend step is over, nor the brain before the relay step
    expect(painEmit(0) + PAIN_TRIP).toBeLessThan(span("ascend").end);
    expect(impulsesAt(span("ascend").start).relay).toEqual([]);
    expect(brainAt(span("ascend").start)).toBe(0);
    expect(brainAt(span("relay").end - 1)).toBeGreaterThan(0.5);
    expect(synapseAt(painEmit(0) + PAIN_TRIP + 0.1)).toBeGreaterThan(0.5);
  });

  it("the enkephalin neuron, driven from the brain, lets fewer impulses through", () => {
    expect(enkAt(DESCEND_AT)).toBe(0);
    expect(impulsesAt(DESCEND_AT + 1).down.length).toBeGreaterThan(0);
    expect(enkAt(span("control").end - 1)).toBe(1);
    expect(relayed(0)).toBe(true);
    const before = painCounts(span("relay").end);
    const after = painCounts(span("control").end - 0.1);
    expect(after.pain).toBe(before.pain);
    expect(after.relay).toBeLessThan(before.relay / 2);
  });

  it("the pathway table goes to an exam, blank: the roles", () => {
    const t = painOut("ar", true);
    expect(t.cells.length).toBe(7);
    expect(t.cells.slice(1).every((r) => r[1] === "")).toBe(true);
    expect(painOut("en", false).cells[1][1]).toMatch(/impulses/);
    expect(drugsLesson.panels![0].from).toBe(span("ascend").start);
  });

  it("the substance P synapse plays lesson 2's synapse, zoomed in from the dorsal horn", () => {
    expect(drugsLesson.phaseLevel!.substancep).toBe("spsynapse");
    expect(drugsLesson.levels.spsynapse.parent).toBe("leg");
    expect(drugsLesson.levels.leg.anchors.spsynapse).toBeDefined();
    expect(drugsLesson.elements.dorsalhorn.deeper).toBe("spsynapse");
    expect(spTime(span("spstructure").start)).toBe(synSpan("structure").start);
    expect(spTime(span("spbinding").start)).toBeCloseTo(synSpan("binding").start);
    let last = -Infinity;
    for (let t = span("substancep").start; t <= span("substancep").end; t += 0.25) {
      const u = spTime(t);
      expect(u).toBeGreaterThanOrEqual(last);
      last = u;
    }
    // by the end the relay neuron's EPSP is over
    expect(synMsAt(spTime(span("substancep").end))).toBe(15);
    for (const id of ["painbutton", "substancep", "spreceptor", "postsyn", "enzyme", "presyn", "cachannel", "vesicle", "ca", "na", "epsp"]) expect(drugsLesson.elements[id], id).toBeDefined();
    const t = spOut("fr", true);
    expect(t.cells.length).toBe(7);
    expect(t.cells.slice(1).every((r) => r[1] === "")).toBe(true);
  });

  it("Arabic words never start with Latin letters and wrap them", () => {
    const dir = path.join(__dirname, "../lessons/drugs");
    for (const f of fs.readdirSync(dir)) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, ar] of src.matchAll(/ar: "([^"]*)"/g)) {
        expect(/^[A-Za-z]/.test(ar), `${f}: ${ar}`).toBe(false);
        // a Latin letter inside Arabic is inside an isolate
        expect(/[؀-ۿ][^⁦⁩]*[A-Z][a-z]?/.test(ar.replace(/⁦[^⁩]*⁩/g, "")), `${f}: ${ar}`).toBe(false);
      }
    }
  });

  it("enkephalin binds the opioid receptors before the pain impulse; then less substance P and a smaller EPSP", () => {
    expect(drugsLesson.phaseLevel!.enkephalin).toBe("spsynapse");
    for (let j = 0; j < OPIOID_N; j++) expect(enkBindAt(j)).toBeLessThan(span("enkrelease").end);
    expect(enkSignalAt(enkBindAt(OPIOID_N - 1))).toBe(-1);
    expect(enkSignalAt(enkBindAt(OPIOID_N - 1) + 1)).toBeGreaterThanOrEqual(0);
    expect(enkDampAt(span("enkca").start)).toBe(1);
    // the synapse waits at rest until the pain impulse
    expect(enkTime(span("enkrelease").end - 0.1)).toBeLessThan(synSpan("calcium").start);
    expect(enkTime(span("enkca").end)).toBeCloseTo(synSpan("binding").start);
    let last = -Infinity;
    for (let t = span("enkephalin").start; t <= span("enkephalin").end; t += 0.25) {
      expect(enkTime(t)).toBeGreaterThanOrEqual(last);
      last = enkTime(t);
    }
    // fewer molecules released; only the receptors whose two molecules are released open
    const out = Array.from({ length: NT_N }, (_, m) => m).filter((m) => releasedM(m, "enk")).length;
    expect(out).toBeLessThan(NT_N / 2);
    for (const k of LESS_REC) expect(BINDERS[k].every((m) => releasedM(m, "enk"))).toBe(true);
    const tb = synSpan("binding").start + 4;
    for (let k = 0; k < 4; k++) expect(openX(k, tb, "enk")).toBe(LESS_REC.includes(k) ? receptorOpenAt(k, tb) : 0);
    const peak = (f: (ms: number) => number) => Math.max(...Array.from({ length: 300 }, (_, i) => f(i * 0.05)));
    expect(peak(lessEpspMv) + 70).toBeCloseTo((peak(epspMv) + 70) / 2);
    for (const id of ["enkbutton", "enkephalin", "opioidreceptor"]) expect(drugsLesson.elements[id], id).toBeDefined();
    expect(enkOut("en", true).cells.slice(1).every((r) => r[1] === "")).toBe(true);
    expect(drugsLesson.panels!.find((p) => p.id === "substancep")!.until).toBe(span("enkephalin").start);
  });

  it("morphine takes enkephalin's place on the opioid receptors; heroin comes faster, becomes morphine and binds", () => {
    expect(drugsLesson.phaseLevel!.morphine).toBe("spsynapse");
    const ps = span("drugpain").start;
    // morphine bound and the Ca²⁺ channels held back before the pain impulse
    for (let j = 0; j < OPIOID_N; j++) expect(D.opioidBound(j, ps)).toBe(1);
    expect(D.opioidDampAt(ps)).toBe(1);
    expect(D.morphTime(ps)).toBeCloseTo(synSpan("structure").end);
    expect(D.opioidTime(span("enkless").start)).toBe(enkTime(span("enkless").start));
    let last = -Infinity;
    for (let t = span("morphine").start; t < span("morphine").end; t += 0.25) {
      expect(D.opioidTime(t)).toBeGreaterThanOrEqual(last);
      last = D.opioidTime(t);
    }
    // the dose wears off, then heroin binds again, its acetyl groups shed first
    const h = span("heroin").start;
    expect(D.opioidBound(0, h + 3)).toBe(0);
    expect(D.opioidDampAt(h + 3)).toBe(0);
    for (let j = 0; j < OPIOID_N; j++) {
      expect(D.herShedAt(j)).toBeLessThan(D.herBindAt(j));
      expect(D.opioidBound(j, span("heroin").end - 0.5)).toBe(1);
    }
    expect(D.opioidDampAt(span("heroin").end - 0.5)).toBe(1);
    expect(D.HER_TRIP).toBeLessThan(D.MORPH_TRIP);
    expect(D.HER_N).toBeGreaterThan(D.DRUG_N);
    // heroin in the brain: earlier and higher peak
    const peakAt = (f: (m: number) => number) => {
      let b = 0;
      for (let m = 0; m <= 60; m += 0.5) if (f(m) > f(b)) b = m;
      return b;
    };
    expect(peakAt(D.heroinBrain)).toBeLessThan(peakAt(D.morphineBrain));
    expect(D.heroinBrain(peakAt(D.heroinBrain))).toBeGreaterThan(D.morphineBrain(peakAt(D.morphineBrain)));
    for (const id of ["morphine", "heroin"]) expect(drugsLesson.elements[id], id).toBeDefined();
    const t = drugOut("ar", true);
    expect(t.cells[0].length).toBe(4);
    expect(t.cells.slice(1).every((r) => r.slice(1).every((c) => c === ""))).toBe(true);
    expect(drugsLesson.panels!.find((p) => p.id === "enkephalin")!.until).toBe(span("morphine").start);
  });

  it("dependence: day after day less enkephalin and bigger doses; stopped, the synapse plays in full", () => {
    expect(drugsLesson.phaseLevel!.dependence).toBe("spsynapse");
    let lastDay = 0;
    for (let t = span("dependence").start; t <= span("dependence").end; t += 0.25) {
      const d = D.dayAt(t);
      expect(d).toBeGreaterThanOrEqual(lastDay);
      lastDay = d;
    }
    expect(D.dayAt(span("depfirst").end - 0.1)).toBe(1);
    expect(D.dayAt(span("dependence").end)).toBe(D.CAL_DAYS);
    expect(D.enkMade(1)).toBe(1);
    expect(D.enkMade(D.LAST_DOSE_DAY)).toBe(0);
    for (let d = 2; d <= D.LAST_DOSE_DAY; d++) {
      expect(D.enkMade(d)).toBeLessThanOrEqual(D.enkMade(d - 1));
      expect(D.doseOn(d)).toBeGreaterThan(D.doseOn(d - 1));
      expect(D.painFelt(d)).toBeLessThan(0.5);
    }
    expect(D.doseOn(D.LAST_DOSE_DAY + 1)).toBe(0);
    expect(D.painFelt(D.LAST_DOSE_DAY + 1)).toBeGreaterThan(0.8);
    expect(D.depMolecules(D.LAST_DOSE_DAY)).toBeGreaterThan(D.depMolecules(1));
    // morphine on the receptors until stopped; in withdrawal neither opioid: the full synapse plays
    expect(D.opioidBound(0, span("depneed").end - 0.1)).toBe(1);
    expect(D.opioidDampAt(span("depneed").end - 0.1)).toBe(1);
    const w = span("depwithdraw").start + 3;
    expect(D.opioidBound(0, w)).toBe(0);
    expect(D.opioidDampAt(w)).toBe(0);
    expect(D.withdrawing(w)).toBe(true);
    expect(D.withdrawing(span("depneed").end - 0.1)).toBe(false);
    expect(D.opioidTime(span("depwithdraw").start + 2.5)).toBeCloseTo(synSpan("structure").end);
    expect(D.opioidTime(span("dependence").end - 0.01)).toBeCloseTo(synSpan("removal").end - 0.05, 1);
    expect(depOut("en", true).cells.slice(1).every((r) => r[1] === "")).toBe(true);
    expect(drugsLesson.panels!.find((p) => p.id === "morphine")!.until).toBe(span("dependence").start);
  });

  it("the dose bench: more morphine, less substance P and pain; naloxone takes it back; the student's run replaces the lesson's", () => {
    expect(drugsLesson.phaseLevel!.dosebench).toBe("spsynapse");
    expect(drugsLesson.experiments!.map((e) => e.id)).toContain("dosebench");
    const none = doseEffect(0, 0);
    expect([none.ves, none.rec, none.rate, none.pain]).toEqual([5, 4, 40, 1]);
    for (let m = 1; m <= MORPH_MAX; m++) {
      const a = doseEffect(m - 1, 0);
      const b = doseEffect(m, 0);
      expect(b.release).toBeLessThan(a.release);
      expect(b.pain).toBeLessThanOrEqual(a.pain);
      expect(b.ves).toBeLessThanOrEqual(a.ves);
    }
    for (let n = 1; n <= NALOX_MAX; n++) expect(doseEffect(2, n).pain).toBeGreaterThanOrEqual(doseEffect(2, n - 1).pain);
    expect(doseEffect(4, 3).pain).toBeGreaterThan(doseEffect(4, 0).pain + 0.3);
    // naloxone alone changes nothing (it does not act)
    expect(doseEffect(0, 3).pain).toBe(1);
    // no receptor-channel open: no EPSP, no impulse
    for (let m = 0; m <= MORPH_MAX; m++)
      for (let n = 0; n <= NALOX_MAX; n++) {
        const e = doseEffect(m, n);
        if (e.rec === 0) expect(e.rate).toBe(0);
        expect(e.boundM + e.boundN).toBeLessThanOrEqual(3);
        // the synapse plays the same numbers
        expect([0, 1, 2, 3, 4].filter((i) => vesOn(i, e.cond)).length).toBe(e.ves);
        expect([0, 1, 2, 3].filter((k) => recOn(k, e.cond)).length).toBe(e.rec);
        const peak = Math.max(...Array.from({ length: 300 }, (_, i) => condEpspMv(i * 0.05, e.cond)));
        expect(peak + 70).toBeCloseTo((Math.max(...Array.from({ length: 300 }, (_, i) => condEpspMv(i * 0.05, null))) + 70) * (e.rec / 4));
      }
    // the "enk" condition is the same as two vesicles
    expect([0, 1, 2, 3, 4].filter((i) => vesOn(i, "enk"))).toEqual([2, 3]);
    // the lesson's runs, then the student's on the bench
    expect(doseRunAt(span("benchsetup").start + 1)).toBeNull();
    expect(doseRunAt(span("benchmorph").start + 1)).toMatchObject({ ...LESSON_DOSE.benchmorph, bench: false });
    expect(D.opioidTime(span("benchnone").start + D.RUN_IMPULSE)).toBeCloseTo(synSpan("structure").end);
    doseStore.set({ m: 3, n: 1 });
    doseStore.run();
    expect(view.get().bench).toBe(DOSE_BENCH);
    expect(doseRunAt(span("benchnone").start + 1)).toMatchObject({ m: 3, n: 1, bench: true });
    doseStore.keep();
    const t = benchOut("en", true);
    expect(t.cells.length).toBe(2);
    expect(t.cells[1].slice(0, 3)).toEqual(["1", "3", "1"]);
    expect(t.cells[1].slice(3).every((c) => c === "")).toBe(true);
    view.set({ bench: null });
  });
});
