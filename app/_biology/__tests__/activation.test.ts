import { describe, expect, it } from "vitest";
import { phaseAt } from "../core/clock";
import { levelPath } from "../core/lesson";
import { DURATION, K, PHASES } from "../lessons/activation/timing";

describe("amino-acid activation: time line", () => {
  it("phases follow each other over the whole lesson", () => {
    expect(PHASES[0].start).toBe(0);
    expect(PHASES[PHASES.length - 1].end).toBe(DURATION);
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].start).toBe(PHASES[i - 1].end);
  });

  it("each step happens in its phase, in the course's order", () => {
    const inPhase = (k: readonly [number, number], id: string) => {
      expect(phaseAt(PHASES, k[0]).id).toBe(id);
      expect(phaseAt(PHASES, k[1] - 0.01).id).toBe(id);
    };
    inPhase(K.aaIn, "bind");
    inPhase(K.atpIn, "bind");
    inPhase(K.bondAmp, "act");
    inPhase(K.ppOff, "act");
    inPhase(K.ppSplit, "act");
    inPhase(K.trnaIn, "trna");
    inPhase(K.transfer, "transfer");
    inPhase(K.ampOff, "transfer");
    inPhase(K.release, "release");
  });
});

describe("amino-acid activation: the lesson", async () => {
  const { activation } = await import("../lessons/activation");
  const { LESSONS } = await import("../lessons");

  it("is in the lesson menu, and the two lessons lead to each other", () => {
    // the program's order: 2AS first, then 3AS
    expect(LESSONS.map((l) => l.id)).toEqual(["cell-unit", "dna-unity", "protein-synthesis", "genetic-code", "aa-activation", "protein-structure", "enzymes", "self", "humoral", "cellular", "nerve", "synapse", "drugs", "photo1", "photo2", "photo-style", "immunity-style"]);
    const ps = LESSONS.find((l) => l.id === "protein-synthesis")!;
    expect(ps.next?.lesson).toBe("aa-activation");
    expect(activation.next).toEqual({ lesson: "protein-synthesis", level: "ribosome", t: 55 });
    expect(ps.levels.ribosome).toBeDefined();
  });

  it("goes Cytoplasm › Enzyme › Molecules", () => {
    expect(levelPath(activation, "molecules").map((l) => l.id)).toEqual(["cytoplasm", "enzyme", "molecules"]);
  });

  it("every element has its words in the three languages", () => {
    for (const el of Object.values(activation.elements)) {
      for (const t of [el.name, el.def]) {
        expect(t.en.length).toBeGreaterThan(0);
        expect(t.fr.length).toBeGreaterThan(0);
        expect(t.ar.length).toBeGreaterThan(0);
      }
    }
  });
});
