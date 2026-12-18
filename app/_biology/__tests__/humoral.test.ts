import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { humoral } from "../lessons/humoral";
import { arcs, HALF, LESSON_PLATE, recognised, relation, SPUR } from "../lessons/humoral/ouch";
import { dayIn, FATE, knownAt, mouseAt, PHASES, PLAN, span, STEPS, syringeAt, tubeAt } from "../lessons/humoral/timing";

describe("the humoral response", () => {
  it("phases follow one another, steps fill their phase, each phase happens at a level", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(humoral.levels[humoral.phaseLevel![p.id]], p.id).toBeDefined();
      if (p.steps) expect(p.steps[p.steps.length - 1].end).toBe(p.end);
    }
  });

  it("every name drawn is an element", () => {
    const dir = path.join(__dirname, "../lessons/humoral");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx") && f !== "minis.tsx")) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/\bid="([a-zA-Z0-9]+)"/g)) expect(humoral.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (let i = 1; i <= 4; i++) expect(humoral.elements[`mouse${i}`]).toBeDefined();
  });

  it("serum transfer: 1 and 4 die, 2 and 3 live; each verdict seen before its step ends", () => {
    expect(FATE).toEqual(["dies", "survives", "survives", "dies"]);
    STEPS.forEach((s, i) => {
      const sp = span(s);
      expect(knownAt(i, sp.end - 0.2), s).toBe(true);
      expect(knownAt(i, sp.start + 1), s).toBe(false);
      const last = PLAN[s].keys[PLAN[s].keys.length - 1].t;
      // the last injection done before the last run of days (mouse 2's second one waits on day 15)
      const d = PLAN[s].days;
      expect(last, `${s}: operations before the days`).toBeLessThanOrEqual(d[d.length - 2][0] + 0.01);
      expect(PLAN[s].days[PLAN[s].days.length - 1][0], s).toBeLessThan(sp.end - sp.start);
    });
    expect(mouseAt(0, span("toxin").end - 0.1).dead).toBeGreaterThan(0.95);
    expect(mouseAt(1, span("specific").end - 0.1).dead).toBe(0);
    // mouse 2 gets the toxin on day 15
    expect(dayIn("anatoxin", span("anatoxin").start + 10)).toBe(15);
    // the syringe is put away between its jobs, never left floating
    expect(syringeAt(span("toxin").end - 0.5).on).toBe(0);
    // the serum is there before it is taken, and some is left for mouse 4
    expect(tubeAt(span("serum").start + 7.5).sep).toBeGreaterThan(0.95);
    expect(tubeAt(span("specific").start + 0.5).serumLeft).toBeGreaterThan(0.4);
  });

  it("Ouchterlony: arcs only where the serum has antibodies; fused, crossed or spurred as the antigens are related", () => {
    expect(recognised("tetdip", "saline")).toEqual([]);
    expect(recognised("naive", "toxin")).toEqual([]);
    expect(relation("tetdip", "toxin", "anatoxin").rel).toBe("identity");
    expect(relation("tetdip", "anatoxin", "diphtheria")).toMatchObject({ rel: "none", spurA: true, spurB: true });
    expect(relation("tetdip", "toxin", "fragment")).toMatchObject({ rel: "partial", spurA: true, spurB: false });
    expect(relation("antibov", "bovine", "goat")).toMatchObject({ rel: "partial", spurA: true, spurB: false });
    expect(relation("antitet", "toxin", "diphtheria").rel).toBe(null);
    // the lesson's plate: toxin | anatoxin | diphtheria | saline | fragment | toxin
    const a = arcs(LESSON_PLATE);
    expect(a[3]).toBe(null);
    expect(a[0]).toEqual({ a: -HALF, b: HALF }); // fused with the anatoxin and with the toxin of well 6
    expect(a[1]!.a).toBeCloseTo(-HALF - SPUR); // crosses the diphtheria's arc
    expect(a[2]!.b).toBeCloseTo(HALF + SPUR);
    expect(a[5]!.b).toBeCloseTo(HALF + SPUR); // the toxin spurs past the fragment (well 5, before it)
    expect(a[4]).toEqual({ a: -HALF, b: HALF });
  });

  it("the antibody and the immune complex: parts named in turn; antibodies bound in turn; the complexes engulfed then digested", async () => {
    const T = await import("../lessons/humoral/timing");
    const a = T.span("antibody");
    expect(T.abNamed(a.start + 0.5)).toBe(0);
    expect(T.abNamed(a.start + 11)).toBe(5);
    expect(T.abPartAt(0, a.start + 2.5)).toBeGreaterThan(0.9);
    expect(T.abPartAt(0, a.start + 6)).toBe(0);
    const b = T.span("binding");
    expect(T.bindAt(0, b.start + 0.5)).toBe(0);
    for (let i = 0; i < 9; i++) expect(T.bindAt(i, b.start + 8.2)).toBe(1);
    expect(T.neutralAt(b.end - 0.5)).toBe(1);
    const e = T.span("engulf");
    for (let i = 0; i < 3; i++) expect(T.engulfAt(i, e.end - 0.1).digest).toBe(1);
    expect(T.engulfDone(e.end - 0.5)).toBe(true);
  });

  it("B cells: antigens settle on the selected cell, the clone divides three times, the plasma cell grows, the curves drawn", async () => {
    const T = await import("../lessons/humoral/timing");
    const { antibodyLevel } = await import("../lessons/humoral/bcells");
    const sel = T.span("selection");
    for (let i = 0; i < 12; i++) expect(T.antigenAt(i, sel.end - 0.2)).toBe(1);
    expect(T.selectedAt(sel.end - 0.2)).toBe(1);
    const c = T.span("clone");
    expect(T.divisionsAt(c.start)).toBe(0);
    expect(T.divisionsAt(c.end - 0.1)).toBe(3);
    const p = T.span("plasma");
    expect(T.plasmaAt(p.start + 4).grow).toBe(1);
    expect(T.plasmaAt(p.start + 5).release).toBeGreaterThan(1);
    const r = T.span("curves");
    expect(T.curvesAt(r.start + 0.3)).toBe(0);
    expect(T.curvesAt(r.end - 0.5)).toBe(1);
    // the secondary response: earlier, much higher, lasting
    expect(antibodyLevel(33.5)).toBeGreaterThan(antibodyLevel(7));
    expect(antibodyLevel(37)).toBeGreaterThan(4 * antibodyLevel(12));
    expect(antibodyLevel(58)).toBeGreaterThan(antibodyLevel(26) * 10);
  });
});
