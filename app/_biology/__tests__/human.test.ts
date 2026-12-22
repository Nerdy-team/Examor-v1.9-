import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { closeUp, ELEMENT_OF, LAYERS, looksAt, NAME_AT, namesShown, turnAt } from "../human/looks";
import type { BodyState, BodyView } from "../human/state";
import { selfNonSelf } from "../lessons/self";
import { ORGANS, span } from "../lessons/self/timing";

const dir = path.join(__dirname, "../../../public/models/body");
const glb = fs.readFileSync(path.join(dir, "human-body.glb"));
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")) as {
  asset: { copyright?: string };
  nodes: { name: string; mesh: number; extras?: { parts: string[] } }[];
  meshes: { primitives: { indices: number; attributes: Record<string, number> }[] }[];
  accessors: { count: number }[];
};
const state = (s: Partial<BodyState> = {}): BodyState => ({ view: "glass", hidden: [], focus: null, ...s });

describe("the human body", () => {
  it("the model holds every layer drawn, each with a lighter copy on the same points", () => {
    const at = new Map(json.nodes.map((n) => [n.name, json.meshes[n.mesh].primitives[0]]));
    const names = [...at.keys()].filter((n) => !n.endsWith("~"));
    expect(names.sort()).toEqual(Object.keys(LAYERS).sort());
    let full = 0;
    let lite = 0;
    for (const n of names) {
      expect(at.get(`${n}~`)?.attributes, n).toEqual(at.get(n)!.attributes);
      full += json.accessors[at.get(n)!.indices].count;
      lite += json.accessors[at.get(`${n}~`)!.indices].count;
    }
    expect(lite).toBeLessThan(full * 0.5);
  });

  it("its credits go with it", () => {
    for (const text of [json.asset.copyright ?? "", fs.readFileSync(path.join(dir, "CREDITS.txt"), "utf8")]) {
      expect(text).toMatch(/BodyParts3D/);
      expect(text).toMatch(/HuBMAP/);
      expect(text).toMatch(/4\.0/);
    }
  });

  it("each organ has its turn as the lesson plays, and lights alone", () => {
    const s = span("organs");
    expect(turnAt(s.start)).toBeNull();
    expect(turnAt(s.end)).toBeNull();
    ORGANS.forEach((o, i) => {
      const t = s.start + 0.8 + i * 2.5 + 1.5;
      expect(turnAt(t)).toBe(o);
      const looks = looksAt(state(), t);
      if (o === "bonemarrow") {
        expect(looks.marrow).toBe(1);
        expect(looks.layers.bone.g).toBe(1);
        return;
      }
      const best = Object.entries(looks.layers).sort((a, b) => b[1].glow - a[1].glow)[0];
      expect(ELEMENT_OF[best[0]] === o || (o === "lymphnodes" && best[0].startsWith("lymph"))).toBe(true);
      expect(best[1].glow).toBeGreaterThan(0.9);
      for (const [n, l] of Object.entries(looks.layers)) if (l.glow > 0.5) expect(ELEMENT_OF[n] === o || n.startsWith("lymph"), n).toBe(true);
    });
  });

  it("the views show what they say; a system switched off is gone from all of them", () => {
    const g = (view: BodyView, layer: string, hidden: BodyState["hidden"] = []) => looksAt(state({ view, hidden }), 0).layers[layer].g;
    expect(g("glass", "skin")).toBeLessThan(0.1);
    expect(g("skin", "skin")).toBe(1);
    expect(g("skin", "spleen")).toBe(0);
    expect(g("muscle", "muscle")).toBe(1);
    expect(g("vessels", "heart")).toBe(1);
    expect(g("bone", "artery")).toBe(0);
    expect(looksAt(state({ view: "half" }), 0).half).toBe(true);
    for (const v of ["glass", "half", "organs"] as const) expect(g(v, "spleen", ["lymph"])).toBe(0);
  });

  it("each organ close up is lit, in front of the camera, and named", () => {
    for (const o of ORGANS) {
      const { position, target } = closeUp(o);
      expect(Math.hypot(...position.map((x, i) => x - target[i]))).toBeGreaterThan(selfNonSelf.levels.body.camera.min);
      const looks = looksAt(state({ focus: o }), 0);
      expect(o === "bonemarrow" ? looks.marrow : Math.max(...Object.values(looks.layers).map((l) => l.glow))).toBe(1);
      expect(namesShown(state({ focus: o }))).toContain(o);
    }
    for (const id of Object.keys(NAME_AT)) expect(selfNonSelf.elements[id], id).toBeDefined();
    expect(namesShown(state({ view: "skin" }))).toEqual([]);
  });
});
