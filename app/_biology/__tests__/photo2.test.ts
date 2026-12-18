import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deeperOf, levelPath } from "../core/lesson";
import { photo1Lesson } from "../lessons/photo1";
import { photo2Lesson } from "../lessons/photo2";
import { RUBEN } from "../lessons/photo2/ruben";
import { FILM_EVENTS, hillAt, O2_START, segments } from "../lessons/photo2/hill";
import { hillOut } from "../lessons/photo2/hillPanel";
import { Z } from "../lessons/photo2/zscheme";
import { JAG_ROWS, jagOut } from "../lessons/photo2/jagPanel";
import { rubenOut } from "../lessons/photo2/rubenPanel";
import { balanceAt, endFlowAt, lumenAt, moveAt, outflowAt, soakAt, synthAt, turningAt, collectedAt, hillMinAt, litAt, nadphAt, O2_AT, PHASES, PHOTON_AT, readingAt, span, splitT, TRIP_AT, tripAt } from "../lessons/photo2/timing";

describe("photosynthesis 2: the light phase", () => {
  it("phases follow one another; each phase and step happens at a level", () => {
    expect(PHASES[0].start).toBe(0);
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(photo2Lesson.levels[photo2Lesson.phaseLevel![p.id]], p.id).toBeDefined();
      for (const st of p.steps ?? []) expect(photo2Lesson.levels[photo2Lesson.phaseLevel![st.id] ?? photo2Lesson.phaseLevel![p.id]], st.id).toBeDefined();
    }
  });

  it("starts from the chloroplast; PSII is reached through the thylakoid membrane; lesson 1 leads to it", () => {
    expect(photo2Lesson.root).toBe("chloroplast");
    expect(levelPath(photo2Lesson, "psii").map((l) => l.id)).toEqual(["chloroplast", "membrane", "psii"]);
    expect(deeperOf(photo2Lesson, "thylakoid", "chloroplast")).toBe("membrane");
    expect(deeperOf(photo2Lesson, "psii", "membrane")).toBe("psii");
    expect(photo1Lesson.next?.lesson).toBe("photo2");
  });

  it("every name drawn in its scenes is an element of the lesson", () => {
    for (const f of ["ruben.tsx", "psii.tsx", "hillScene.tsx", "chain.tsx", "jagendorf.tsx", "synthase.tsx", "stroma.tsx"]) {
      const src = fs.readFileSync(path.join(__dirname, "../lessons/photo2", f), "utf8");
      for (const [, id] of src.matchAll(/<(?:Label|Pick|Glow) id="([a-zA-Z0-9]+)"/g)) expect(photo2Lesson.elements[id], `${f}: ${id}`).toBeDefined();
    }
    const chloro = fs.readFileSync(path.join(__dirname, "../lessons/photo/chloroplast.tsx"), "utf8");
    for (const [, id] of chloro.matchAll(/<(?:Label|Pick|Glow) id="([a-zA-Z0-9]+)"/g)) expect(photo2Lesson.elements[id], `chloroplast.tsx: ${id}`).toBeDefined();
  });

  it("every element has its words in the three languages, Arabic never starting with a Latin letter", () => {
    for (const el of Object.values(photo2Lesson.elements))
      for (const t of [el.name, el.def]) {
        expect(t.en.length).toBeGreaterThan(0);
        expect(t.fr.length).toBeGreaterThan(0);
        expect(t.ar, t.en).not.toMatch(/^[A-Za-z]/);
      }
    for (const p of PHASES) for (const st of p.steps ?? []) expect(st.name.ar, st.id).not.toMatch(/^[A-Za-z]/);
  });

  it("Ruben: the O₂ carries as much ¹⁸O as the water, not as the CO₂", () => {
    for (const r of RUBEN) expect(r.o2).toBe(r.water);
    expect(RUBEN[1].o2).not.toBe(RUBEN[1].co2);
    const full = rubenOut("en", false);
    const blank = rubenOut("en", true);
    expect(full.cells[1][3]).toBe("0.85");
    expect(blank.cells[1][3]).toBe("");
    expect(blank.cells[1][1]).toBe("0.85");
  });

  it("the O₂ is collected before it is read; the flasks are lit before the run", () => {
    const run = span("rubenrun");
    expect(collectedAt(run.start)).toBe(0);
    expect(readingAt(run.start + 5)).toBe(0);
    expect(readingAt(run.end)).toBe(1);
    expect(litAt("flaskwater", span("rubensetup").start + 4)).toBe(1);
    expect(litAt("flaskwater", span("rubenresult").start + 3)).toBe(1);
  });

  it("PSII: four photons, then the two waters give O₂", () => {
    expect(PHOTON_AT.length).toBe(4);
    for (let i = 1; i < 4; i++) expect(PHOTON_AT[i]).toBeGreaterThan(PHOTON_AT[i - 1]);
    // the last electron is given back (1.5 s after the last photon) before the O₂ is let go
    expect(PHOTON_AT[3] + 1.5).toBeLessThanOrEqual(O2_AT);
    const s = span("splitting");
    expect(splitT(s.start - 5)).toBe(0);
    expect(splitT(s.end + 5)).toBe(s.end - s.start);
  });

  it("Hill: no O₂ in the dark or in light alone; O₂ in light with Fe³⁺ until it is used up; CO₂ changes nothing", () => {
    const at = (ev: Parameters<typeof hillAt>[0], m: number) => hillAt(ev, m).o2;
    expect(at([], 12)).toBe(O2_START);
    expect(at([{ at: 0, kind: "light" }], 12)).toBe(O2_START);
    expect(at([{ at: 0, kind: "fe" }], 12)).toBe(O2_START);
    const lit = at([{ at: 0, kind: "light" }, { at: 0, kind: "fe" }], 2);
    expect(lit).toBeGreaterThan(O2_START);
    // one dose is used up: the O₂ stops rising
    const a = at([{ at: 0, kind: "light" }, { at: 0, kind: "fe" }], 8);
    const b = at([{ at: 0, kind: "light" }, { at: 0, kind: "fe" }], 12);
    expect(b).toBeCloseTo(a, 5);
    expect(at([{ at: 0, kind: "light" }, { at: 0, kind: "co2" }], 12)).toBe(O2_START);
  });

  it("the film's run: only the lit part with Fe³⁺ gives O₂; its table to exams, blank for the students", () => {
    const parts = segments(FILM_EVENTS);
    expect(parts.length).toBe(4);
    expect(parts.map((p) => p.dO2 > 0)).toEqual([false, false, true, false]);
    expect(parts[2].light && parts[2].fe).toBe(true);
    const full = hillOut("en", false);
    const blank = hillOut("en", true);
    expect(full.cells.length).toBe(5);
    expect(Number(full.cells[3][4])).toBeGreaterThan(0);
    expect(blank.cells[3][4]).toBe("");
    expect(hillMinAt(span("hillrun").start)).toBe(0);
    expect(hillMinAt(span("hillrun").end)).toBe(12);
  });

  it("the Z: eleven points from P680 to NADP⁺, two light jumps up, and the trip goes through them in order", () => {
    expect(Z.map((n) => n.id)).toEqual(["p680", "p680x", "pheo", "pq", "b6f", "pc", "p700", "p700x", "fd", "fnr", "nadp"]);
    expect(Z.filter((n) => n.light).map((n) => n.id)).toEqual(["p680x", "p700x"]);
    // light lifts the electron (lower potential = higher energy)
    expect(Z[1].e).toBeLessThan(Z[0].e);
    expect(Z[7].e).toBeLessThan(Z[6].e);
    expect(TRIP_AT.length).toBe(Z.length);
    const ep = span("electronpath");
    expect(tripAt(ep.start - 1)).toBe(-1);
    expect(tripAt(ep.start + TRIP_AT[3])).toBeCloseTo(3, 5);
    expect(tripAt(ep.end)).toBe(Z.length - 1);
    expect(nadphAt(ep.end)).toBe(1);
    expect(nadphAt(ep.start + 5)).toBe(0);
  });

  it("Jagendorf: H⁺ go in during the soak, the thylakoids move, then H⁺ go out (ATP) — in that order; only pH 8 makes ATP", () => {
    const soak = span("jagsoak");
    const tr = span("jagtransfer");
    expect(soakAt(soak.start)).toBe(0);
    expect(soakAt(soak.end)).toBe(1);
    expect(moveAt(tr.start)).toBe(0);
    expect(outflowAt(tr.start + 3)).toBe(0);
    expect(moveAt(tr.start + 3.4)).toBe(1);
    expect(outflowAt(tr.end)).toBe(1);
    expect(JAG_ROWS.filter((r) => r.atp).map((r) => r.outside)).toEqual([8]);
    for (const r of JAG_ROWS) expect(r.atp).toBe(r.inside < r.outside);
    expect(jagOut("en", true).cells[1][4]).toBe("");
    expect(jagOut("en", false).cells[1][4]).toBe("yes");
  });

  it("the synthase turns in its close-up; in the light the lumen fills before the synthase turns", () => {
    expect(synthAt(span("jagzoom").end)).toBe(1);
    const p = span("pumping");
    expect(lumenAt(p.start)).toBe(0);
    expect(turningAt(p.start + 4)).toBe(0);
    expect(lumenAt(p.start + 6)).toBeGreaterThan(0.5);
    expect(turningAt(p.end)).toBe(1);
    expect(levelPath(photo2Lesson, "synthase").map((l) => l.id)).toEqual(["chloroplast", "membrane", "synthase"]);
    expect(deeperOf(photo2Lesson, "atpsynthase", "membrane")).toBe("synthase");
  });

  it("all together: the parts lit in the order the chain works; then one electron makes the trip again along the Z", () => {
    const tog = span("together");
    const litAround = (id: string) => {
      for (let x = 0; x < 16; x += 0.1) if (litAt(id, tog.start + x) === 1) return x;
      return -1;
    };
    const order = ["psii", "water", "pq", "psi", "nadph", "atpsynthase"].map(litAround);
    for (const x of order) expect(x).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
    const z = span("zfollow");
    expect(tripAt(z.start - 0.5)).toBe(Z.length - 1);
    expect(tripAt(z.start + TRIP_AT[5])).toBeCloseTo(5, 5);
    expect(tripAt(z.end)).toBe(Z.length - 1);
  });

  it("the end: back in the chloroplast, the flow to the Calvin cycle, then the balance written; lesson 3 offered next", () => {
    expect(photo2Lesson.phaseLevel?.end).toBe("chloroplast");
    expect(endFlowAt(span("pullback").start)).toBe(0);
    expect(endFlowAt(span("pullback").end)).toBe(1);
    expect(balanceAt(span("balance").start)).toBe(0);
    expect(balanceAt(span("balance").end)).toBe(1);
    expect(photo2Lesson.next?.lesson).toBe("photo3");
    expect(photo2Lesson.elements.calvincycle).toBeDefined();
  });
});
