import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deeperOf, levelPath } from "../core/lesson";
import { photo1Lesson } from "../lessons/photo1";
import { photoStyle } from "../lessons/photo";
import { HOPS, PAIR } from "../lessons/photo1/photosystem";
import { absorbance, countFor, meanAbsorbance, REGIONS } from "../lessons/photo1/spectra";
import { specOut } from "../lessons/photo1/specPanel";
import { specStore } from "../lessons/photo1/specState";
import { bandAt, beakerAt, frontAt, migrationAt, PIGMENTS, spotAt } from "../lessons/photo1/chroma";
import { cellLightAt, electronAt, explodeAt, gasesAt, hopAt, litAt, openAt, PHASES, photonAt, sideAt, span, squareAt } from "../lessons/photo1/timing";

describe("photosynthesis 1: the chloroplast and its pigments", () => {
  it("phases follow one another; each phase and step happens at a level", () => {
    expect(PHASES[0].start).toBe(0);
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    for (const p of PHASES) {
      expect(photo1Lesson.levels[photo1Lesson.phaseLevel![p.id]], p.id).toBeDefined();
      for (const st of p.steps ?? []) expect(photo1Lesson.levels[photo1Lesson.phaseLevel![st.id] ?? photo1Lesson.phaseLevel![p.id]], st.id).toBeDefined();
    }
  });

  it("goes Plant › Leaf › Palisade cell › Chloroplast, and the palisade tissue opens the cell", () => {
    expect(levelPath(photo1Lesson, "chloroplast").map((l) => l.id)).toEqual(["plant", "leaf", "cell", "chloroplast"]);
    expect(deeperOf(photo1Lesson, "chloroplast", "leaf")).toBe("cell");
    expect(deeperOf(photo1Lesson, "chloroplast", "cell")).toBe("chloroplast");
    expect(photo1Lesson.elements.palisade.deeper).toBe("cell");
    expect(photo1Lesson.elements.leaf.deeper).toBe("leaf");
  });

  it("every name drawn in the scenes it shows is an element of the lesson (and of the preview)", () => {
    const dir = path.join(__dirname, "../lessons/photo");
    for (const f of ["plant.tsx", "leaf.tsx", "cell.tsx", "chloroplast.tsx"]) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/<(?:Label|Pick|Glow) id="([a-zA-Z0-9]+)"/g)) expect(photo1Lesson.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (const f of ["chroma.tsx", "spectrum.tsx", "engelmann.tsx", "psmembrane.tsx", "photosystem.tsx", "chlorophyll.tsx"]) {
      const own = fs.readFileSync(path.join(__dirname, "../lessons/photo1", f), "utf8");
      for (const [, id] of own.matchAll(/<(?:Label|Pick|Glow) id="([a-zA-Z0-9]+)"/g)) expect(photo1Lesson.elements[id], `${f}: ${id}`).toBeDefined();
    }
    for (const p of PIGMENTS) expect(photo1Lesson.elements[p.id], p.id).toBeDefined();
    for (const f of ["plant.tsx", "leaf.tsx", "chloroplast.tsx", "thylakoid.tsx", "calvin.tsx"]) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const [, id] of src.matchAll(/<(?:Label|Pick|Glow) id="([a-zA-Z0-9]+)"/g)) expect(photoStyle.elements[id], `preview ${f}: ${id}`).toBeDefined();
    }
  });

  it("every element has its words in the three languages, Arabic never starting with a Latin letter", () => {
    for (const el of Object.values(photo1Lesson.elements))
      for (const t of [el.name, el.def]) {
        expect(t.en.length).toBeGreaterThan(0);
        expect(t.fr.length).toBeGreaterThan(0);
        expect(t.ar.length).toBeGreaterThan(0);
        expect(t.ar, t.en).not.toMatch(/^[A-Za-z]/);
      }
  });

  it("the parts are lit in turn, each in its own step", () => {
    const cut = span("leafcut");
    expect(litAt("palisade", cut.start + 4.5)).toBe(1);
    expect(litAt("palisade", cut.start + 1)).toBe(0);
    expect(litAt("cuticle", cut.start + 1.5)).toBe(1);
    const cell = span("palisadecell");
    expect(litAt("chloroplast", cell.start + 10)).toBe(1);
    expect(litAt("nucleus", cell.start + 7.5)).toBe(1);
    expect(litAt("nucleus", cut.start + 7.5)).toBe(0);
    // nothing lit outside its steps
    expect(litAt("vein", span("gasflow").start + 2)).toBe(0);
    const env = span("envelope");
    expect(litAt("outermembrane", env.start + 2)).toBe(1);
    expect(litAt("innermembrane", env.start + 8)).toBe(1);
    expect(litAt("innermembrane", env.start + 2)).toBe(0);
    expect(litAt("cpdna", span("stromaparts").start + 6)).toBe(1);
    expect(litAt("granum", span("thylakoids").start + 2)).toBe(1);
    expect(litAt("lamella", span("thylakoids").start + 12)).toBe(1);
  });

  it("the square, the gases and the light on the cell come at their moments", () => {
    expect(squareAt(span("plantlight").start + 1)).toBe(0);
    expect(squareAt(span("plantlight").end - 0.1)).toBe(1);
    expect(gasesAt(span("leafcut").end - 0.1)).toBe(0);
    expect(gasesAt(span("gasflow").start + 2)).toBe(1);
    expect(cellLightAt(span("palisadecell").start + 2)).toBe(0);
    expect(cellLightAt(span("palisadecell").end - 0.1)).toBe(1);
  });

  it("the chloroplast opens in its first step and stays open; the granum spreads apart, then closes", () => {
    const open = span("chloroopen");
    expect(openAt(open.start + 1)).toBe(0);
    expect(openAt(open.end)).toBe(1);
    expect(openAt(span("thylakoids").end - 0.1)).toBe(1);
    const th = span("thylakoids");
    expect(explodeAt(th.start + 2)).toBe(0);
    expect(explodeAt(th.start + 7)).toBe(1);
    expect(explodeAt(th.end - 0.1)).toBe(0);
  });

  it("the chromatography bench hangs from the plant, and its experiment is its phase", () => {
    expect(levelPath(photo1Lesson, "chroma").map((l) => l.id)).toEqual(["plant", "chroma"]);
    const ex = photo1Lesson.experiments?.find((e) => e.id === "chromatography");
    expect(ex?.level).toBe("chroma");
    expect(photo1Lesson.phaseLevel?.[ex!.phase]).toBe("chroma");
  });

  it("the extract is made, put on the strip, then the solvent climbs and the four bands come apart in the program's order", () => {
    expect(beakerAt(span("filter").start)).toBe(0);
    expect(beakerAt(span("filter").end)).toBeGreaterThan(2);
    expect(spotAt(span("spot").start + 1)).toBe(0);
    expect(spotAt(span("spot").end)).toBe(1);
    expect(frontAt(span("spot").end)).toBe(0);
    const mid = span("migrate").start + 8;
    expect(frontAt(mid)).toBeGreaterThan(frontAt(span("migrate").start + 4));
    expect(migrationAt(span("migrate").end)).toBe(1);
    const front = frontAt(span("bands").end - 0.1);
    const ys = PIGMENTS.map((p) => bandAt(p.rf, front));
    // carotene highest, then xanthophylls, chlorophyll a, chlorophyll b; all under the front
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeLessThan(ys[i - 1]);
    expect(ys[0]).toBeLessThan(front);
    expect(PIGMENTS.map((p) => p.id)).toEqual(["carotene", "xanthophyll", "chla", "chlb"]);
  });

  it("Engelmann's slide is seen from the optical bench", () => {
    expect(levelPath(photo1Lesson, "engelmann").map((l) => l.id)).toEqual(["plant", "spectrum", "engelmann"]);
    expect(photo1Lesson.panels?.find((p) => p.id === "spectrum")?.levels).toEqual(["spectrum", "engelmann"]);
  });

  it("the pigments absorb violet-blue and red, little green; each pigment peaks where the course says", () => {
    const blue = meanAbsorbance("extract", 420, 480);
    const green = meanAbsorbance("extract", 520, 570);
    const red = meanAbsorbance("extract", 650, 680);
    expect(blue).toBeGreaterThan(green * 4);
    expect(red).toBeGreaterThan(green * 2);
    const peakOf = (p: "chla" | "chlb" | "caro", from: number, to: number) => {
      let best = from;
      for (let l = from; l <= to; l++) if (absorbance(p, l) > absorbance(p, best)) best = l;
      return best;
    };
    expect(peakOf("chla", 400, 500)).toBeGreaterThanOrEqual(425);
    expect(peakOf("chla", 400, 500)).toBeLessThanOrEqual(435);
    expect(peakOf("chla", 600, 700)).toBeGreaterThanOrEqual(658);
    expect(peakOf("chlb", 400, 500)).toBeGreaterThan(peakOf("chla", 400, 500));
    expect(peakOf("chlb", 600, 700)).toBeLessThan(peakOf("chla", 600, 700));
    // carotenoids: nothing in the red
    expect(absorbance("caro", 660)).toBeLessThan(0.01);
  });

  it("Engelmann's bacteria gather in the violet-blue and the red, few in the green; the action spectrum follows the absorption", () => {
    const n = countFor("spectrum");
    const at = (id: string) => n[REGIONS.findIndex((r) => r.id === id)];
    expect(at("violet")).toBeGreaterThan(at("green") * 4);
    expect(at("red")).toBeGreaterThan(at("green") * 3);
    expect(at("yellow")).toBeLessThan(at("blue"));
    // under one light: more under blue than under green
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    expect(sum(countFor("blue"))).toBeGreaterThan(sum(countFor("green")) * 2);
  });

  it("the bench measures absorbances and counts; the exam table has a row per band, blank cells for the students", () => {
    specStore.set({ pigment: "extract", lambda: 430, measures: [], counts: [] });
    specStore.set({ measures: [{ id: 1, pigment: "extract", lambda: 430, a: Math.round(absorbance("extract", 430) * 100) / 100 }] });
    expect(specStore.get().measures[0].a).toBeGreaterThan(0.8);
    const full = specOut("en", false);
    const blank = specOut("en", true);
    expect(full.cells.length).toBe(REGIONS.length + 1);
    expect(full.cells[1][2]).not.toBe("");
    expect(blank.cells[1][2]).toBe("");
    expect(blank.cells[1][3]).toBe("");
    expect(specOut("ar", false).cells[0][0]).not.toMatch(/^[A-Za-z]/);
  });

  it("goes down to the photosystem and the chlorophyll molecule, each opened from the part above it", () => {
    expect(levelPath(photo1Lesson, "chlorophyll").map((l) => l.id)).toEqual(["plant", "leaf", "cell", "chloroplast", "psmembrane", "photosystem", "chlorophyll"]);
    expect(deeperOf(photo1Lesson, "thylakoid", "chloroplast")).toBe("psmembrane");
    expect(deeperOf(photo1Lesson, "photosystem", "psmembrane")).toBe("photosystem");
    expect(deeperOf(photo1Lesson, "reactioncentre", "photosystem")).toBe("chlorophyll");
    expect(deeperOf(photo1Lesson, "chla", "photosystem")).toBe("chlorophyll");
  });

  it("the energy hops inward, pigment to pigment, to the centre's pair; then the electron leaves; then a becomes b", () => {
    const d = (p: readonly number[]) => Math.hypot(p[0], p[2]);
    expect(HOPS.length).toBeGreaterThan(3);
    for (let i = 1; i < HOPS.length; i++) expect(d(HOPS[i])).toBeLessThan(d(HOPS[i - 1]));
    expect(HOPS[HOPS.length - 1]).toEqual(PAIR);
    const tr = span("transfer");
    expect(photonAt(tr.start)).toBe(0);
    expect(hopAt(tr.start + 1)).toBe(0);
    expect(hopAt(tr.end)).toBe(1);
    expect(electronAt(span("centre").start + 1)).toBe(0);
    expect(electronAt(span("centre").end)).toBe(1);
    expect(sideAt(span("molecule").start + 5)).toBe(0);
    expect(sideAt(span("molecule").end)).toBe(1);
  });
});
