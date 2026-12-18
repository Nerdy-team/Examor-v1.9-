import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { nerveMessage } from "../lessons/nerve";
import { emgOut } from "../lessons/nerve/emgPanel";
import { apOut } from "../lessons/nerve/apPanel";
import { raceOut } from "../lessons/nerve/racePanel";
import { restOut } from "../lessons/nerve/restPanel";
import { fibreAnswer, frequency, nerveAnswer, NERVE_FIBRES, receptorSpikes, responseOf, type Shock, STRETCH, threshold } from "../lessons/nerve/stim";
import { stimOut } from "../lessons/nerve/stimPanel";
import { prepAt, runsAt } from "../lessons/nerve/stimState";
import { apMsAt, apMv, ARRIVE, LESSON_RUNS, arcAt, bareFrontAt, myelAt, NODES, PROP_R, propLayout, RACE_SHOT, raceMsAt, dentAt, flowsAt, gatesAt, SHOCK_AT, electrodesAt, hammerAt, hamQuietAt, impulsesAt, leaksAt, membraneAt, muscleAt, PHASES, PIERCE_AT, potentialAt, pumpAt, RUNS, span, stretchAt, SWEEP, synapsesAt } from "../lessons/nerve/timing";

describe("the nerve message", () => {
  it("phases follow one another; each phase and step happens at a level", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(nerveMessage.levels[nerveMessage.phaseLevel![p.id]], p.id).toBeDefined();
      for (const st of p.steps ?? []) expect(nerveMessage.levels[nerveMessage.phaseLevel![st.id] ?? nerveMessage.phaseLevel![p.id]], st.id).toBeDefined();
    }
  });

  it("every name drawn is an element", () => {
    const dir = path.join(__dirname, "../lessons/nerve");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx") && f !== "minis.tsx")) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/id="([a-zA-Z0-9]+)"/g)) expect(nerveMessage.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (const id of ["sensory", "motorq", "motorh", "interneuron"]) expect(nerveMessage.elements[id]).toBeDefined();
  });

  it("no Arabic name starts with a Latin letter", () => {
    for (const e of Object.values(nerveMessage.elements)) expect(/^[A-Za-z]/.test(e.name.ar), e.id).toBe(false);
  });

  it("each reflex goes in order: tap, stretch, sensory message, synapse, motor message, kick; the hamstring silenced", () => {
    for (const r of RUNS) {
      expect(r.strike).toBeLessThan(r.sIn);
      expect(r.sIn).toBeLessThan(r.sOut);
      expect(r.sOut).toBeLessThanOrEqual(r.syn);
      expect(r.syn).toBeLessThan(r.mIn);
      expect(r.mIn).toBeLessThan(r.mOut);
      expect(r.iOut).toBeLessThan(r.mOut);
      expect(r.mOut).toBeLessThan(r.kick0);
      expect(r.kickPeak).toBeLessThan(r.kickEnd);
    }
    const r = RUNS[0];
    expect(hammerAt(r.strike).swing).toBeCloseTo(0, 2);
    expect(hammerAt(r.strike - 2).swing).toBe(1);
    expect(dentAt(r.strike + 0.01)).toBeGreaterThan(0.9);
    expect(stretchAt(r.strike + 0.5)).toBe(1);
    expect(stretchAt(r.strike - 0.5)).toBe(0);
    expect(impulsesAt((r.sIn + r.sOut) / 2).sensory.length).toBe(3);
    expect(impulsesAt((r.mIn + r.mOut) / 2).motorq.length).toBe(3);
    expect(synapsesAt(r.syn + 0.1).q).toBe(1);
    expect(muscleAt(r.kickPeak).kick).toBe(1);
    expect(muscleAt(r.kick0 - 2).kick).toBe(0);
    // tone before the tap, silence after the interneuron
    expect(hamQuietAt(r.strike)).toBe(false);
    expect(hamQuietAt(r.iOut + 0.5)).toBe(true);
    expect(impulsesAt(r.kickPeak).motorh.length).toBe(0);
  });

  it("the arc's five parts are named in turn, all by the end", () => {
    const a = span("arc");
    expect(arcAt(a.start)).toBe(0);
    expect(arcAt(a.end - 0.1)).toBe(5);
    expect(arcAt(span("tap").start)).toBe(0);
  });

  it("the recordings' table leaves 'after the tap' blank for the students", () => {
    const filled = emgOut("en", false);
    const blank = emgOut("fr", true);
    expect(filled.cells.length).toBe(4);
    expect(filled.cells[1][2]).not.toBe("");
    for (const row of blank.cells.slice(1)) expect(row[2]).toBe("");
    expect(blank.cells[0][2]).toBe("Après le choc");
  });

  it("the resting potential: 0 mV with both electrodes outside, −70 mV once one is in; at the bench, then in the membrane", () => {
    expect(nerveMessage.phaseLevel!.resting).toBe("bench");
    expect(nerveMessage.phaseLevel!.ions).toBe("membrane");
    expect(nerveMessage.levels.membrane.parent).toBe("bench");
    expect(nerveMessage.elements.giantaxon.deeper).toBe("membrane");
    const o = span("outside");
    expect(electrodesAt(o.start).down).toBe(0);
    expect(electrodesAt(o.end).down).toBe(1);
    expect(electrodesAt(o.end).pierce).toBe(0);
    expect(potentialAt(o.end - 0.5)).toBeCloseTo(0, 6);
    expect(PIERCE_AT).toBeGreaterThan(span("inside").start);
    expect(potentialAt(PIERCE_AT + 1)).toBe(-70);
    expect(potentialAt(SWEEP.t1)).toBe(-70);
  });

  it("the membrane: charges, then K⁺ leaking out far more often than Na⁺ in; the pump turns only in its step", () => {
    const i = span("ions");
    expect(membraneAt(i.start).charges).toBe(0);
    expect(membraneAt(i.end - 1).charges).toBe(1);
    let k = 0;
    let na = 0;
    for (let t = i.start; t < span("resting").end; t += 0.1) {
      const l = leaksAt(t);
      k += l.k.length;
      na += l.na.length;
    }
    expect(k).toBeGreaterThan(2 * na);
    expect(na).toBeGreaterThan(0);
    expect(pumpAt(i.end - 1)).toBe(-1);
    const u = pumpAt(span("pump").start + 2);
    expect(u).toBeGreaterThanOrEqual(0);
    expect(u).toBeLessThan(1);
  });

  it("the concentrations' table: K⁺ inside, Na⁺ outside; blank leaves the last column empty", () => {
    const filled = restOut("en", false);
    expect(filled.cells[1]).toEqual(["K⁺", "400", "20", "inside"]);
    expect(filled.cells[2]).toEqual(["Na⁺", "50", "440", "outside"]);
    for (const row of restOut("ar", true).cells.slice(1)) expect(row[3]).toBe("");
  });

  it("the action potential: −70, up to +30 near 1 ms, down past −70 to about −80, back to rest", () => {
    expect(apMv(0.2)).toBe(-70);
    let peak = -999;
    let at = 0;
    let low = 999;
    for (let m = 0; m <= 5; m += 0.01) {
      const v = apMv(m);
      if (v > peak) [peak, at] = [v, m];
      low = Math.min(low, v);
    }
    expect(peak).toBeCloseTo(30, 0);
    expect(at).toBeGreaterThan(0.8);
    expect(at).toBeLessThan(1.2);
    expect(low).toBeCloseTo(-80, 0);
    expect(apMv(4.5)).toBeCloseTo(-70, 1);
    expect(apMsAt(SHOCK_AT - 0.1)).toBeLessThanOrEqual(0.05);
    expect(apMsAt(span("hyper").end)).toBeGreaterThan(4);
    expect(nerveMessage.phaseLevel!.action).toBe("bench");
    expect(nerveMessage.phaseLevel!.depol).toBe("membrane");
  });

  it("the gates: Na⁺ opens first, then is blocked as K⁺ opens; K⁺ closes last", () => {
    expect(gatesAt(0.7).m).toBeGreaterThan(0.5);
    expect(gatesAt(0.7).k).toBe(0);
    expect(gatesAt(0.7).h).toBe(0);
    expect(gatesAt(1.4).h).toBe(1);
    expect(gatesAt(1.4).k).toBe(1);
    expect(gatesAt(3.0).k).toBeGreaterThan(0);
    expect(gatesAt(3.6).h).toBe(0);
  });

  it("Na⁺ rushes in during depolarisation, K⁺ goes out during repolarisation", () => {
    const d = span("depol");
    const r = span("repol");
    let naD = 0;
    let kD = 0;
    let naR = 0;
    let kR = 0;
    for (let t = d.start; t < d.end; t += 0.1) {
      naD += flowsAt(t).na.length;
      kD += flowsAt(t).k.length;
    }
    for (let t = r.start + 2; t < r.end; t += 0.1) {
      naR += flowsAt(t).na.length;
      kR += flowsAt(t).k.length;
    }
    expect(naD).toBeGreaterThan(5 * Math.max(1, kD));
    expect(kR).toBeGreaterThan(5 * Math.max(1, naR));
  });

  it("the action potential's table: blank empties the channels and the ions; the resting window gives way to it", () => {
    const filled = apOut("en", false);
    expect(filled.cells.length).toBe(5);
    expect(filled.cells[2][3]).toBe("Na⁺ rushes in");
    for (const row of apOut("fr", true).cells.slice(1)) {
      expect(row[2]).toBe("");
      expect(row[3]).toBe("");
    }
    const panels = nerveMessage.panels ?? [];
    const rest = panels.find((p) => p.id === "rest");
    const ap = panels.find((p) => p.id === "ap");
    expect(rest?.until).toBe(span("action").start);
    expect(ap?.from).toBe(span("action").start);
  });

  it("the propagation: zone by zone on the bare fibre, node to node on the myelinated one, in their own level", () => {
    expect(nerveMessage.phaseLevel!.propagation).toBe("race");
    expect(nerveMessage.levels.race.parent).toBe("bench");
    const l = span("local");
    const a = bareFrontAt(l.start + 4)!;
    const b = bareFrontAt(l.start + 8)!;
    expect(b).toBeGreaterThan(a);
    expect(bareFrontAt(l.start + 0.5)).toBeNull();
    const s = span("saltatory");
    const nodes: number[] = [];
    for (let t = s.start; t < s.end; t += 0.1) nodes.push(myelAt(t).node);
    const fired = nodes.filter((n, i) => n >= 0 && n !== nodes[i - 1]);
    expect(fired).toEqual(NODES.map((_, i) => i));
    expect(propLayout(l.start + 3).myel.show).toBe(0);
    expect(propLayout(s.start + 3).bare.show).toBe(0);
    expect(propLayout(span("race").end - 1).bare.show).toBe(1);
  });

  it("the race: the myelinated impulse reaches both electrodes first; the counters give 30 ms and 0.3 ms between them", () => {
    expect(ARRIVE.myel[1]).toBeLessThan(ARRIVE.bare[0]);
    expect(ARRIVE.bare[1]).toBeLessThan(span("speed").start);
    expect(raceMsAt(RACE_SHOT - 0.1)).toBeNull();
    const end = raceMsAt(span("speed").start + 1)!;
    const at1 = raceMsAt(ARRIVE.bare[0])!;
    const my1 = raceMsAt(ARRIVE.myel[0])!;
    expect(end.bare - at1.bare).toBeCloseTo(30, 6);
    expect(end.myel - my1.myel).toBeCloseTo(0.3, 6);
    expect((PROP_R[1] - PROP_R[0]) / (end.bare - at1.bare)).toBeCloseTo(1, 6);
    expect((PROP_R[1] - PROP_R[0]) / (end.myel - my1.myel)).toBeCloseTo(100, 6);
  });

  it("the fibres' table: the thicker and the myelinated, the faster; blank empties the speeds; the action window gives way", () => {
    const filled = raceOut("en", false);
    expect(filled.cells.length).toBe(5);
    expect(filled.cells[4][3]).toBe("70–120 m/s");
    for (const row of raceOut("ar", true).cells.slice(1)) expect(row[3]).toBe("");
    const ap = (nerveMessage.panels ?? []).find((p) => p.id === "ap");
    expect(ap?.until).toBe(span("propagation").start);
  });

  const shock = (p: Partial<Shock>): Shock => ({ prep: "fibre", volts: 2, dur: 1, shocks: 1, gap: 3, weight: 0, ...p });

  it("one fibre: nothing below the threshold, the same action potential above it; shorter shocks need more", () => {
    expect(threshold(0.1)).toBeGreaterThan(threshold(0.3));
    expect(threshold(0.3)).toBeGreaterThan(threshold(1));
    const th = threshold(1);
    expect(fibreAnswer(shock({ volts: th - 0.05 })).spikes).toEqual([0]);
    const peak = (v: number) => Math.max(...Array.from({ length: 800 }, (_, i) => fibreAnswer(shock({ volts: v })).mv(1.4 + i * 0.002)));
    expect(peak(th)).toBeCloseTo(30, 0);
    expect(peak(5)).toBeCloseTo(peak(th), 6);
    expect(responseOf(shock({ volts: 2.5, dur: 0.1 })).kind).toBe("none");
    expect(responseOf(shock({ volts: 2.5, dur: 1 })).kind).toBe("ap");
    // the lesson: 0.5 and 0.9 V nothing, 1.3 V an action potential
    expect(LESSON_RUNS.threshold.map((r) => responseOf(shock({ volts: r.volts })).kind)).toEqual(["none", "none", "ap"]);
  });

  it("two shocks: a second one too soon gives nothing, a little later a smaller one, later a full one", () => {
    const second = (gap: number) => responseOf(shock({ volts: 3, shocks: 2, gap })).second;
    expect(second(1)).toBe("none");
    expect(second(2.8)).toBe("small");
    expect(second(5.5)).toBe("ap");
  });

  it("a nerve: its global potential grows with the intensity as fibres are recruited, the thick ones first, then stays", () => {
    const amps = [0.5, 1.2, 1.8, 2.4, 3.1, 4, 5, 6].map((v) => nerveAnswer(shock({ prep: "nerve", volts: v })).amp);
    expect(amps[0]).toBe(0);
    for (let i = 1; i < amps.length; i++) expect(amps[i]).toBeGreaterThanOrEqual(amps[i - 1]);
    expect(amps[3]).toBeGreaterThan(0);
    expect(amps[3]).toBeLessThan(amps[6]);
    expect(amps[7]).toBeCloseTo(amps[6], 6);
    const few = nerveAnswer(shock({ prep: "nerve", volts: 1.5 })).fibres;
    const minD = Math.min(...few.map((i) => NERVE_FIBRES[i].d));
    const left = NERVE_FIBRES.filter((_, i) => !few.includes(i));
    expect(Math.max(...left.map((f) => f.d))).toBeLessThan(minD + 1e-9);
  });

  it("a receptor: a heavier weight, more action potentials per second, only while it stretches", () => {
    expect(frequency(40)).toBeGreaterThan(frequency(20));
    expect(receptorSpikes(0)).toEqual([]);
    const n10 = receptorSpikes(10).length;
    const n40 = receptorSpikes(40).length;
    expect(n40).toBeGreaterThan(3 * n10);
    for (const s of receptorSpikes(40)) {
      expect(s).toBeGreaterThanOrEqual(STRETCH[0]);
      expect(s).toBeLessThan(STRETCH[1]);
    }
  });

  it("the bench at its level; the lesson's runs in each step; the results' table blank empties the answers", () => {
    expect(nerveMessage.phaseLevel!.excitability).toBe("stimbench");
    expect(prepAt(span("recruitment").start + 3)).toBe("nerve");
    expect(prepAt(span("coding").start + 3)).toBe("receptor");
    expect(prepAt(span("threshold").start + 0.5)).toBe("fibre");
    expect(runsAt(span("allornone").end - 0.5).length).toBe(3);
    const filled = stimOut("en", false);
    expect(filled.cells.length).toBe(1 + Object.values(LESSON_RUNS).flat().length);
    for (const row of stimOut("ar", true).cells.slice(1)) expect(row[3]).toBe("");
  });
});
