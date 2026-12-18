import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { cellular } from "../lessons/cellular";
import { MOUSE_AT, resultAt, syringeAt, tubesAt, VIAL_AT } from "../lessons/cellular/bench";
import { WELL_CELLS } from "../lessons/cellular/killing";
import { specificityOut } from "../lessons/cellular/specificityPanel";
import { axisAt, t4At, tauAt } from "../lessons/cellular/aids";
import { aidsOut } from "../lessons/cellular/aidsPanel";
import { AXIS_PRIMO, AXIS_SILENT, buddingAt, collapseAt, diseasesAt, drawnAt, entryAt, hivOpenAt, integrateAt } from "../lessons/cellular/timing";
import { clonesAt, infectionAt, interleukinAt, killBindAt, lt4At, lt8At, lysisAt, PHASES, poreAt, presentAt, span, specificityAt, synapse4At, synapseAt } from "../lessons/cellular/timing";

describe("the cell-mediated response", () => {
  it("phases follow one another; each phase and step happens at a level", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(cellular.levels[cellular.phaseLevel![p.id]], p.id).toBeDefined();
      for (const st of p.steps ?? []) expect(cellular.levels[cellular.phaseLevel![st.id] ?? cellular.phaseLevel![p.id]], st.id).toBeDefined();
    }
  });

  it("every name drawn is an element", () => {
    const dir = path.join(__dirname, "../lessons/cellular");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx") && f !== "minis.tsx")) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/id="([a-zA-Z0-9]+)"/g)) expect(cellular.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (const m of ["A", "B", "C"]) expect(cellular.elements[`mouse${m}`]).toBeDefined();
  });

  it("the transfer: tubes filled from A then emptied; the bacillus taken to C and B; B ill, C protected", () => {
    const s = span("split");
    expect(tubesAt(s.start + 6.6)).toEqual({ serum: 0.35, tcells: 0.35 });
    expect(tubesAt(s.end)).toEqual({ serum: 0, tcells: 0 });
    // during the infection the syringe is at the vial, then on C, then on B (not at its place)
    const i = span("infect");
    const tip = new THREE.Vector3();
    const dir = new THREE.Vector3();
    syringeAt(i.start + 2, tip, dir);
    expect(Math.abs(tip.x - VIAL_AT.koch[0])).toBeLessThan(0.5);
    syringeAt(i.start + 4.1, tip, dir);
    expect(Math.abs(tip.x - MOUSE_AT.C[0])).toBeLessThan(1);
    syringeAt(i.start + 6, tip, dir);
    expect(Math.abs(tip.x - MOUSE_AT.B[0])).toBeLessThan(1);
    const r = span("result");
    expect(resultAt(r.start)).toEqual({ ill: 0, healthy: 0 });
    expect(resultAt(r.end - 0.2)).toEqual({ ill: 1, healthy: 1 });
  });

  it("recognition: the virus enters, is copied, its peptides shown; the T8 passes the healthy cell then binds; the parts named", () => {
    const i = span("infected");
    expect(infectionAt(i.start + 0.2)).toEqual({ come: 0, enter: 0, copies: 0, peptides: 0 });
    expect(infectionAt(i.end - 0.5)).toEqual({ come: 1, enter: 1, copies: 1, peptides: 1 });
    const l = span("lt8");
    expect(lt8At(l.start + 3.5)).toMatchObject({ come: 1, go: 0 });
    expect(lt8At(l.end - 0.2)).toMatchObject({ come: 1, go: 1 });
    const d = span("double");
    expect(synapseAt(d.start + 0.3).named).toBe(0);
    expect(synapseAt(d.end - 0.3)).toMatchObject({ down: 1, named: 6 });
  });

  it("cooperation: the macrophage presents, the T4 binds and releases interleukins, the clones multiply then differentiate", () => {
    const p = span("present");
    for (const i of [0, 1, 2]) expect(presentAt(i, p.end - 0.2)).toEqual({ come: 1, wrap: 1, take: 1, digest: 1, peptides: 1 });
    expect(presentAt(0, p.start + 0.1).come).toBe(0);
    const l = span("lt4");
    expect(lt4At(l.start + 4)).toMatchObject({ flash: 0, active: 0 });
    expect(lt4At(l.end - 0.2)).toEqual({ come: 1, flash: 0, active: 1 });
    const d = span("double4");
    expect(synapse4At(d.start + 0.3).named).toBe(0);
    expect(synapse4At(d.end - 0.3)).toMatchObject({ down: 1, named: 6 });
    // the interleukins reach the T4 first, then the T8, then the B
    const i = span("interleukins");
    const a = interleukinAt(i.start + 6);
    expect(a.t4).toBe(1);
    expect(a.b).toBe(0);
    expect(interleukinAt(i.end - 0.2)).toMatchObject({ t4: 1, t8: 1, b: 1 });
    const c = span("clones");
    expect(clonesAt(c.start + 0.5)).toEqual({ divisions: 0, change: 0 });
    expect(clonesAt(c.start + 6.8)).toEqual({ divisions: 2, change: 0 });
    expect(clonesAt(c.end - 0.2)).toEqual({ divisions: 2, change: 1 });
  });

  it("killing: the LTc binds, perforin makes a pore, the cell bursts, the LTc moves on; only same virus + same CMH is killed", () => {
    const b = span("bind");
    expect(killBindAt(b.end - 0.2)).toEqual({ come: 1, flash: 0, granules: 1 });
    const p = span("perforin");
    // the steps in order: fused, released, inserted, gathered into a ring, then the flow
    const order = [p.start + 3.5, p.start + 5.5, p.start + 7.7, p.start + 9.6].map((t) => poreAt(t));
    expect(order[0].fuse).toBe(1);
    expect(order[1].release).toBe(1);
    expect(order[2].insert).toBe(1);
    expect(order[3].ring).toBe(1);
    expect(order[3].flow).toBe(0);
    expect(poreAt(p.end - 0.1)).toMatchObject({ flow: 1, named: 4 });
    const l = span("lysis");
    const swollen = lysisAt(l.start + 3.75);
    expect(swollen.swell).toBeGreaterThan(0.99);
    expect(swollen.burst).toBe(0);
    expect(lysisAt(l.end - 0.2)).toEqual({ swell: 1, burst: 1, leave: 1 });
    // the specificity test: only well 1 (virus X, same CMH) is lysed
    expect([1, 2, 3].map((w) => WELL_CELLS[w as 1 | 2 | 3].kills)).toEqual([true, false, false]);
    const s = span("specificity");
    expect(specificityAt(s.start + 9).results).toBe(false);
    expect(specificityAt(s.end - 0.2)).toEqual({ come: 1, burst: 1, leave: 1, results: true });
    const blank = specificityOut("en", true);
    expect(blank.cells).toHaveLength(4);
    expect(blank.cells.slice(1).every((r) => r[2] === "")).toBe(true);
    expect(specificityOut("en", false).cells[1][2]).toBe("lysis");
  });

  it("HIV: opens and closes; enters by CD4; RNA copied to DNA and joined; new viruses bud, the T4 dies", () => {
    const s = span("structure");
    expect(hivOpenAt(s.start + 0.5)).toBe(0);
    expect(hivOpenAt(s.start + 7)).toBe(1);
    expect(hivOpenAt(s.end - 0.2)).toBe(0);
    const e = span("entry");
    expect(entryAt(e.start + 4.4).fuse).toBe(0);
    expect(entryAt(e.end - 0.2)).toEqual({ come: 1, flash: 0, fuse: 1, inside: 1 });
    // copied before it moves, moved before it joins
    const g = span("integrate");
    const mid = integrateAt(g.start + 5.7);
    expect(mid.copy).toBe(1);
    expect(mid.move).toBe(0);
    expect(integrateAt(g.end - 0.2)).toEqual({ open: 1, copy: 1, move: 1, join: 1 });
    const b = span("budding");
    expect(buddingAt(b.start + 3).bud).toBe(0);
    expect(buddingAt(b.end - 0.2)).toEqual({ rna: 1, bud: 1, leave: 1, die: 1 });
  });
  it("AIDS: the curves drawn in order (primo, silent, AIDS); T4 below 200 at 8 years; diseases then collapse", () => {
    const a = span("primo");
    expect(drawnAt(a.start - 0.1)).toBe(0);
    expect(drawnAt(a.end - 0.1)).toBeCloseTo(AXIS_PRIMO);
    expect(drawnAt(span("silent").end - 0.1)).toBeCloseTo(AXIS_SILENT);
    expect(drawnAt(span("disease").end - 0.1)).toBe(1);
    for (const tau of [0.1, 0.3, 4, 9.5]) expect(tauAt(axisAt(tau))).toBeCloseTo(tau);
    expect(t4At(0)).toBeCloseTo(1000);
    expect(t4At(4)).toBeGreaterThan(200);
    expect(t4At(8)).toBeCloseTo(200, -1);
    expect(t4At(10)).toBeLessThan(100);
    const d = span("disease");
    expect(diseasesAt(d.start + 6)).toBe(0);
    expect(diseasesAt(d.end - 0.1)).toBe(4);
    const c = span("collapse");
    expect(collapseAt(c.start + 2).fail).toBe(0);
    expect(collapseAt(c.end - 0.2)).toEqual({ fade: 1, fail: 1, idle: 1 });
    const blank = aidsOut("en", true);
    expect(blank.cells).toHaveLength(9);
    expect(blank.cells.slice(1).every((r) => r[4] === "")).toBe(true);
    expect(aidsOut("en", false).cells.at(-1)![4]).toBe("AIDS");
  });
});
