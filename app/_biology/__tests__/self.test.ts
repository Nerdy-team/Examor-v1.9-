import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { selfNonSelf } from "../lessons/self";
import { ABO, antibodies, compatible, reacts, readGroup, SERA } from "../lessons/self/abo";
import { graftCellsAt, ALLELES, allelesWord, barAt, boundAt, DAYS, geneAt, genesDone, enzymeAt, stepU, driftAt, fieldAt, fuseAt, mixAt, redCellAt, sliceAt, troughAt, GRAFTS, graftAt, graftState, MEMBRANE_PARTS, partAt, PHASES, prepAt, span, transAt } from "../lessons/self/timing";
import { CHOLESTEROL, FOOT, HEAD_R, LIPIDS, X0, X1, Z0, Z1 } from "../lessons/self/membraneArt";

describe("self and non-self", () => {
  it("phases follow one another, steps fill their phase, each phase and step happens at a level", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(selfNonSelf.levels[selfNonSelf.phaseLevel![p.id]], p.id).toBeDefined();
      for (const s of p.steps ?? []) if (selfNonSelf.phaseLevel![s.id]) expect(selfNonSelf.levels[selfNonSelf.phaseLevel![s.id]], s.id).toBeDefined();
    }
  });

  it("every name drawn is an element", () => {
    const dir = path.join(__dirname, "../lessons/self");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx") && f !== "minis.tsx")) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/\bid="([a-zA-Z0-9]+)"/g)) expect(selfNonSelf.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (const id of ["strainA", "strainB", "strainC", "bcell", "bcr", "tcell", "tcr", "macrophage", "rbc"]) expect(selfNonSelf.elements[id], id).toBeDefined();
  });

  it("grafts: the same strain accepted; another rejected about day 10; again, faster; a third strain, the usual time", () => {
    expect(graftState(GRAFTS.same.rejectDay, DAYS)).toBe(0);
    const fallenBy = (s: keyof typeof GRAFTS) => {
      for (let d = 0; d <= DAYS; d += 0.25) if (graftState(GRAFTS[s].rejectDay, d) >= 2) return d;
      return Infinity;
    };
    expect(fallenBy("other")).toBeGreaterThan(9);
    expect(fallenBy("other")).toBeLessThan(13);
    expect(fallenBy("second")).toBeLessThan(fallenBy("other") - 3);
    expect(fallenBy("third")).toBe(fallenBy("other"));
    // each step shows its own graft, the days running through it
    const o = span("other");
    expect(graftAt(o.start + 1).step).toBe("other");
    expect(graftAt(o.end - 0.1).day).toBeCloseTo(DAYS, 0);
  });

  it("blood groups: antibodies against the antigen lacking; the card reads the group back; O gives to all, AB takes all", () => {
    expect(antibodies("A")).toEqual({ antiA: false, antiB: true });
    expect(antibodies("O")).toEqual({ antiA: true, antiB: true });
    expect(antibodies("AB")).toEqual({ antiA: false, antiB: false });
    for (const abo of ABO)
      for (const rh of [true, false]) {
        const r = Object.fromEntries(SERA.map((s) => [s, reacts({ abo, rh }, s)])) as Record<(typeof SERA)[number], boolean>;
        expect(readGroup(r)).toEqual({ abo, rh });
      }
    for (const g of ABO) {
      expect(compatible({ abo: "O", rh: false }, { abo: g, rh: true }).ok).toBe(true);
      expect(compatible({ abo: g, rh: true }, { abo: "AB", rh: true }).ok).toBe(true);
    }
    expect(compatible({ abo: "A", rh: true }, { abo: "B", rh: true })).toMatchObject({ ok: false, abo: false });
    expect(compatible({ abo: "A", rh: true }, { abo: "A", rh: false })).toMatchObject({ ok: false, abo: true, rh: false });
    // the lesson's two transfusions, one after the other, each with its verdict before the step ends
    const s = span("transfusion");
    expect(transAt(s.start + 1, 2).i).toBe(0);
    expect(transAt(s.end - 0.1, 2)).toMatchObject({ i: 1, verdict: true });
  });

  it("the membrane: lipids packed on both faces, none where a protein stands; its parts come in one after the other", () => {
    const top = LIPIDS.filter((l) => l.s > 0).length;
    expect(top).toBeGreaterThan(600);
    expect(LIPIDS.length - top).toBeGreaterThan(600);
    for (const l of LIPIDS) {
      expect(l.x).toBeGreaterThanOrEqual(X0 - 0.1);
      expect(l.x).toBeLessThanOrEqual(X1 + 0.1);
      expect(l.z).toBeGreaterThanOrEqual(Z0 - 0.1);
      expect(l.z).toBeLessThanOrEqual(Z1 + 0.1);
      for (const f of FOOT) if (l.s > 0 ? f.top : f.bottom) expect(Math.hypot(l.x - f.x, l.z - f.z)).toBeGreaterThan(f.r + HEAD_R * 0.5);
    }
    // cholesterol among the tails of both layers
    expect(CHOLESTEROL.some((c) => c.p[1] > 0) && CHOLESTEROL.some((c) => c.p[1] < 0)).toBe(true);
    const s = span("membrane");
    for (const p of MEMBRANE_PARTS) {
      expect(partAt(p, s.start - 1), p).toBe(1);
      expect(partAt(p, s.end - 0.5), p).toBe(1);
    }
    for (let i = 1; i < MEMBRANE_PARTS.length; i++) expect(partAt(MEMBRANE_PARTS[i], s.start + 3)).toBeLessThanOrEqual(partAt(MEMBRANE_PARTS[i - 1], s.start + 3));
  });

  it("immune labelling: the slide made, white light then fluorescence, the antibodies bound, then patches and a cap at 37 °C", () => {
    const p = span("labelprep");
    expect(prepAt(p.start - 1)).toBe(p.end - p.start);
    const f = span("fluo");
    expect(fieldAt(f.start + 1).fluo).toBe(0);
    expect(fieldAt(f.end - 1)).toEqual({ fluo: 1, patch: 0, cap: 0 });
    const c = span("capping");
    expect(fieldAt(c.start + 3).patch).toBeGreaterThan(0.5);
    expect(fieldAt(c.end - 0.2)).toMatchObject({ patch: 1, cap: 1 });
    const m = span("labelmol");
    for (let i = 0; i < 3; i++) {
      expect(boundAt(i, m.start + 0.2)).toBe(0);
      expect(boundAt(i, m.end - 0.5)).toBe(1);
    }
  });

  it("the membrane's chemistry: the red cells swell then burst, the chart rises in turn, the lipid film folds into two layers", () => {
    const g = span("ghosts");
    expect(redCellAt(0, g.start + 0.5)).toEqual({ swell: 0, burst: 0 });
    for (let i = 0; i < 9; i++) expect(redCellAt(i, g.end - 0.1)).toEqual({ swell: 1, burst: 1 });
    const a = span("analysis");
    expect(sliceAt(2, a.start + 2)).toBeLessThan(sliceAt(0, a.start + 2) + 1e-9);
    for (let i = 0; i < 3; i++) expect(sliceAt(i, a.end - 0.2)).toBe(1);
    const t = span("gorter");
    expect(troughAt(t.start + 0.2)).toMatchObject({ spread: 0, fold: 0, named: false });
    expect(troughAt(t.end - 0.2)).toMatchObject({ spread: 1, fold: 1, named: true });
  });

  it("cell fusion: the cells fuse, then 40 min of mixing; the proteins drift among the lipids", () => {
    const f = span("fusecells");
    expect(fuseAt(f.start + 0.2)).toMatchObject({ approach: 0, fuse: 0 });
    expect(fuseAt(f.end)).toEqual({ approach: 1, fuse: 1, virus: 0 });
    const m = span("mixing");
    expect(mixAt(m.start - 1)).toEqual({ mix: 0, minutes: 0 });
    expect(mixAt(m.end - 0.5)).toEqual({ mix: 1, minutes: 40 });
    const l = span("lateral");
    expect(driftAt(l.start)).toBe(0);
    expect(driftAt(l.end - 0.2)).toBe(1);
  });

  it("destroying the glycoproteins: each chain cut in turn during the enzyme step, all cut after it", () => {
    const e = span("enzyme");
    for (let i = 0; i < 4; i++) {
      expect(enzymeAt(i, e.start - 1).cut).toBe(0);
      expect(enzymeAt(i, e.end).cut).toBe(1);
    }
    expect(enzymeAt(0, e.start + 4).cut).toBeGreaterThan(enzymeAt(3, e.start + 4).cut);
    expect(stepU("phago", span("phago").start - 1)).toBe(-1);
  });

  it("the HLA genes expressed: one gene after another, every molecule up before the step ends", () => {
    const g = span("genes");
    expect(geneAt(0, g.start + 0.5)).toEqual({ msg: 0, mol: 0 });
    for (let i = 0; i < 6; i++) expect(geneAt(i, g.end - 2.2).mol).toBe(1);
    expect(geneAt(5, g.start + 5).mol).toBe(0);
    expect(genesDone(g.start + 3)).toBe(false);
    expect(genesDone(g.end - 0.5)).toBe(true);
  });

  it("the alleles: six genes, class I then II; bars up in turn, then the product and its meaning", () => {
    expect(ALLELES.map((a) => a.gene)).toEqual(["A", "B", "C", "DR", "DQ", "DP"]);
    expect(ALLELES.filter((a) => a.classII).map((a) => a.gene)).toEqual(["DR", "DQ", "DP"]);
    const a = span("alleles");
    expect(barAt(5, a.start + 1)).toBe(0);
    for (let i = 0; i < 6; i++) expect(barAt(i, a.start + 6)).toBe(1);
    expect(allelesWord(a.start + 3)).toBe(0);
    expect(allelesWord(a.end - 0.5)).toBe(2);
    // the product written in the scene: about 8 × 10^16
    const p = ALLELES.reduce((m, x) => m * x.n, 1);
    expect(p / 1e16).toBeGreaterThan(7.5);
    expect(p / 1e16).toBeLessThan(8.5);
  });

  it("why a graft is rejected: the lymphocytes come, touch, the same-strain cell is left, the other destroyed", () => {
    const w = span("whycmh");
    expect(graftCellsAt(w.start + 0.3)).toMatchObject({ come: 0, kill: 0, done: false });
    expect(graftCellsAt(w.start + 3.8).flash).toBeGreaterThan(0.5);
    expect(graftCellsAt(w.end - 0.3)).toMatchObject({ come: 1, leave: 1, kill: 1, done: true });
  });
});
