import { describe, expect, it } from "vitest";
import { phaseAt } from "../core/clock";
import { blobOutline, ellipsoidOutline } from "../view3d/cut";
import * as THREE from "three";
import { LENS, LENS_END, poseAt } from "../lessons/cells/microscopePose";
import { SPECIMENS } from "../lessons/cells/specimens";
import {
  DURATION,
  LIT_ORDER,
  litAt,
  NAMED,
  PHASES,
  scopeAt,
  SHOWN,
  shownAt,
  specimenIn,
  specimenNamed,
  T_COMPART,
  T_DIVE,
  T_ELECTRON,
  T_INTO,
  T_LIGHT,
  WORK,
} from "../lessons/cells/timing";

describe("the cell, structural unit: timeline", () => {
  it("phases follow one another to the end, named in the three languages", () => {
    expect(PHASES[0].start).toBe(0);
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
    expect(PHASES[PHASES.length - 1].end).toBe(DURATION);
    for (const p of PHASES) for (const l of ["en", "fr", "ar"] as const) expect(p.name[l].length).toBeGreaterThan(0);
  });

  it("light microscope until its phase ends, then the electron microscope", () => {
    expect(scopeAt(0)).toBe("light");
    expect(scopeAt(T_ELECTRON - 0.01)).toBe("light");
    expect(scopeAt(T_ELECTRON)).toBe("electron");
    expect(scopeAt(DURATION)).toBe("electron");
  });

  it("names the common plan during the light phase", () => {
    for (const t of Object.values(NAMED)) expect(phaseAt(PHASES, t).id).toBe("light");
    expect(NAMED.membrane).toBeGreaterThan(T_LIGHT);
  });

  it("organelles come into view one by one in the electron phase, all of them before it", () => {
    for (const [id, t] of Object.entries(SHOWN)) {
      expect(phaseAt(PHASES, t).id).toBe("electron");
      expect(shownAt(id, T_ELECTRON + 0.01)).toBeLessThan(1);
      expect(shownAt(id, t + 2)).toBe(1);
      // switched to the electron microscope during the light phase: everything shows
      expect(shownAt(id, 30)).toBe(1);
    }
    expect(Math.max(...Object.values(SHOWN)) + 1.5).toBeLessThan(T_COMPART[0] + 1e-9);
  });
});

describe("the cell, structural unit: compartments and work", () => {
  it("steps fill their phase", () => {
    for (const p of PHASES) {
      if (!p.steps) continue;
      expect(p.steps[0].start).toBe(p.start);
      for (let i = 1; i < p.steps.length; i++) expect(p.steps[i].start).toBe(p.steps[i - 1].end);
      expect(p.steps[p.steps.length - 1].end).toBe(p.end);
    }
  });

  it("lights the compartments one after the other, inside their step", () => {
    const compart = PHASES.find((p) => p.id === "electron")!.steps!.find((s) => s.id === "compart")!;
    expect(T_COMPART[0]).toBe(compart.start);
    LIT_ORDER.forEach((id, i) => {
      const mid = T_COMPART[0] + 1.5 + i * 2;
      expect(litAt(id, mid)).toBe(1);
      for (const other of LIT_ORDER) if (other !== id) expect(litAt(other, mid)).toBeLessThan(0.05);
      expect(mid).toBeLessThan(compart.end);
    });
  });

  it("each organelle works during its own step", () => {
    const steps = PHASES.find((p) => p.id === "work")!.steps!;
    for (const [id, [a, b]] of Object.entries(WORK)) {
      expect(steps.some((s) => s.start === a && s.end === b)).toBe(true);
      expect(litAt(id, (a + b) / 2)).toBeGreaterThan(0.5);
    }
  });
});

describe("cut faces", () => {
  it("an ellipsoid cut through gives its section, one the plane misses gives none", () => {
    const o = ellipsoidOutline("x", [0, 1, 2], [3, 3, 3])!;
    // a ball of radius 3 cut through its centre: a circle of radius 3 around (y 1, z 2), in flat coordinates (−z, y)
    for (const p of o) expect(Math.hypot(p.x + 2, p.y - 1)).toBeCloseTo(3, 5);
    expect(ellipsoidOutline("z", [0, 0, 5], [1, 1, 1])).toBeNull();
  });

  it("a blob's outline follows its bumps and its scale", () => {
    const o = blobOutline("z", 10, 0, 1, [2, 1, 1], 4);
    expect(o[0].x).toBeCloseTo(20, 5);
    expect(o[1].y).toBeCloseTo(10, 5);
  });
});

describe("the cell, structural unit: levels", async () => {
  const { cellUnit } = await import("../lessons/cells");
  const { deeperOf } = await import("../core/lesson");
  it("every specimen of the living beings opens its own cell, each with the microscope switch", () => {
    for (const id of ["cheek", "elodea", "bacteria", "yeast", "paramecium", "chlorella"]) {
      const to = deeperOf(cellUnit, id, "beings");
      expect(to).not.toBeNull();
      expect(cellUnit.levels[to!].parent).toBe("beings");
      expect(cellUnit.scope!.levels).toContain(to);
    }
  });
  it("every part named on time has its element", () => {
    for (const id of Object.keys({ ...NAMED, ...SHOWN })) expect(cellUnit.elements[id], id).toBeDefined();
  });
});

describe("the cell, structural unit: comparison", async () => {
  const { cellUnit } = await import("../lessons/cells");
  const c = cellUnit.compare!;
  it("is a level of its own, reached from the living beings and the three cells", () => {
    expect(cellUnit.levels[c.level].parent).toBe(cellUnit.root);
    for (const l of c.from) expect(cellUnit.levels[l]).toBeDefined();
  });
  it("every row lights real parts and says something for each cell", () => {
    for (const g of c.groups)
      for (const r of g.rows) {
        expect(r.has.length).toBe(c.columns.length);
        for (const id of r.ids) expect(cellUnit.elements[id], id).toBeDefined();
      }
    // the common plan: every cell has every part of it
    for (const r of c.groups[0].rows) expect(r.has.every((h) => h === true)).toBe(true);
  });
});

describe("the opening: through the microscope", () => {
  it("the specimens come in once the view is through the eyepiece, all named before the light phase", () => {
    expect(T_INTO[1]).toBeLessThan(T_DIVE);
    SPECIMENS.forEach((_, i) => {
      expect(specimenIn(i, T_DIVE)).toBe(0);
      expect(specimenIn(i, T_LIGHT - 0.3)).toBe(1);
      expect(specimenNamed(i)).toBeLessThan(T_LIGHT);
    });
  });

  it("the dive ends with the lens centred before the eye, its black filling the view, the eyepiece looking at it", () => {
    const m = new THREE.Matrix4();
    poseAt(T_INTO[1], m);
    const lens = LENS.clone().applyMatrix4(m);
    expect(lens.x).toBeCloseTo(0, 6);
    expect(lens.y).toBeCloseTo(0, 6);
    expect(lens.z).toBeCloseTo(-LENS_END, 6);
    // the eyepiece's way out (up and toward the arm, in the model) turned to face the camera (+z)
    const out = new THREE.Vector3(0, 1, -1).normalize().transformDirection(m);
    expect(out.z).toBeCloseTo(1, 6);
    // the lens (radius 9.6 mm) covers a wide screen's corners at that distance (field of view 35°, 2.2 : 1)
    const scale = new THREE.Vector3().setFromMatrixScale(m).x;
    const half = LENS_END * Math.tan((17.5 * Math.PI) / 180);
    expect(0.0096 * scale).toBeGreaterThan(Math.hypot(half, half * 2.2));
  });

  it("stands still on the bench, then comes nearer all through the dive", () => {
    const m = new THREE.Matrix4();
    let last = Infinity;
    for (let t = T_INTO[0]; t <= T_INTO[1] + 1e-9; t += 0.1) {
      poseAt(t, m);
      const d = LENS.clone().applyMatrix4(m).length();
      expect(d).toBeLessThan(last + 1e-9);
      last = d;
    }
  });
});
