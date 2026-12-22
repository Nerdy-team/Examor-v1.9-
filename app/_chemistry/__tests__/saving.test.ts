import { beforeEach, describe, expect, it, vi } from "vitest";

// the lab's files, in memory
const disk = new Map<string, unknown>();
vi.mock("../core/files", () => ({
  readJson: async (name: string) => (disk.has(name) ? structuredClone(disk.get(name)) : null),
  writeJson: async (name: string, value: unknown) => void disk.set(name, structuredClone(value)),
  removeJson: async (name: string) => void disk.delete(name),
}));

import { allReady, equipmentOf, readyBenches } from "../catalog/ready";
import { specOf } from "../catalog/glass";
import { layout } from "../core/bench";
import { collected } from "../core/gas";
import {
  addVersion,
  fileNameFor,
  keepLab,
  listLabs,
  listVersions,
  MAX_VERSIONS,
  parseLab,
  readLab,
  readVersion,
  removeLab,
  startKeeping,
  toFile,
} from "../core/library";
import { LEVELS } from "../core/levels";
import { pourFromRecipe, RECIPES } from "../core/reagents";
import { createLabStore, readBench } from "../core/store";

// Step 10: a lab saved and read back whole (with its clock), My labs, versions, the ready benches.

beforeEach(() => disk.clear());

const sample = () => {
  const s = createLabStore();
  s.actions.load({
    title: "Dosage",
    items: [
      { id: "b", kind: "beaker-100", rel: { t: "table", x: 0 }, content: pourFromRecipe(RECIPES.hcl, 50, 0.1), answers: [{ q: "VE", v: "20" }] },
      { id: "p", kind: "ph-probe", rel: { t: "in", target: "b" } },
      {
        id: "lg",
        kind: "logger",
        rel: { t: "table", x: 300 },
        logger: { interval: 5, channels: { 1: { mode: "points", rows: [{ x: 1, y: 2 }], calc: { name: "h", expr: "10^(-y)" } } } },
      },
    ],
    cables: [{ probe: "p", logger: "lg", port: 1 }],
  });
  s.actions.setTimeScale(10);
  s.actions.play();
  s.actions.advanceReal(1.23);
  s.actions.pause();
  return s;
};

describe("a lab's file", () => {
  it("everything comes back, the clock where it was (paused)", () => {
    const s = sample();
    const { bench, clock } = s.getSnapshot();
    const lab = parseLab(JSON.stringify(toFile(bench, clock)))!;
    expect(lab.bench).toEqual(readBench(JSON.parse(JSON.stringify(bench))));
    const t = createLabStore();
    t.actions.load(lab.bench, lab.clock);
    expect(t.getSnapshot().clock.ticks).toBe(clock.ticks);
    expect(t.getSnapshot().clock.t).toBeCloseTo(clock.t, 9);
    expect(t.getSnapshot().clock.playing).toBe(false);
    expect(t.getSnapshot().bench.labId).toBe(bench.labId);
    expect(t.getSnapshot().bench.items.find((i) => i.id === "lg")!.logger!.channels[1]!.calc).toEqual({ name: "h", expr: "10^(-y)" });
  });
  it("what is not a lab file is refused; a file name from the title", () => {
    expect(parseLab("{}")).toBeNull();
    expect(parseLab("not json")).toBeNull();
    expect(parseLab(JSON.stringify({ format: "other", bench: {} }))).toBeNull();
    expect(fileNameFor('Dosage: HCl/NaOH "1"')).toBe("Dosage- HCl-NaOH -1-.chem.nerdy");
    expect(fileNameFor("  ")).toBe("lab.chem.nerdy");
  });
});

describe("My labs and versions", () => {
  it("labs are kept, newest first; an empty bench is not; one can be removed", async () => {
    const a = sample().getSnapshot();
    await keepLab(a.bench, a.clock);
    await new Promise((r) => setTimeout(r, 5));
    const b = createLabStore();
    b.actions.addItem("beaker-250", 0, 0);
    await keepLab(b.getSnapshot().bench, b.getSnapshot().clock);
    await keepLab(createLabStore().getSnapshot().bench, createLabStore().getSnapshot().clock);
    const list = await listLabs();
    expect(list.map((l) => l.labId)).toEqual([b.getSnapshot().bench.labId, a.bench.labId]);
    expect(list[1]).toMatchObject({ title: "Dosage", items: 3 });
    expect((await readLab(a.bench.labId))!.bench.title).toBe("Dosage");
    await removeLab(a.bench.labId);
    expect((await listLabs()).map((l) => l.labId)).toEqual([b.getSnapshot().bench.labId]);
  });
  it("the open lab is kept a moment after a change; when another one opens, the one before is kept too", async () => {
    vi.useFakeTimers();
    const s = createLabStore();
    const stop = startKeeping(s, 100);
    s.actions.addItem("beaker-100", 0, 0);
    const first = s.getSnapshot().bench.labId;
    s.actions.load({ items: [{ id: "x", kind: "beaker-250", rel: { t: "table", x: 0 } }] });
    await vi.advanceTimersByTimeAsync(200);
    stop();
    vi.useRealTimers();
    await new Promise((r) => setTimeout(r, 5));
    const ids = (await listLabs()).map((l) => l.labId);
    expect(ids).toContain(first);
    expect(ids).toContain(s.getSnapshot().bench.labId);
  });
  it("versions: at most 30 a lab, newest first, each one read back", async () => {
    const s = sample();
    for (let k = 0; k < MAX_VERSIONS + 3; k++) {
      s.actions.setTitle(`v${k}`);
      await addVersion(s.getSnapshot().bench, s.getSnapshot().clock, k % 2 ? "save" : "replaced");
      await new Promise((r) => setTimeout(r, 1));
    }
    const list = await listVersions(s.getSnapshot().bench.labId);
    expect(list).toHaveLength(MAX_VERSIONS);
    expect(list[0].title).toBe(`v${MAX_VERSIONS + 2}`);
    expect((await readVersion(s.getSnapshot().bench.labId, list[5].stamp))!.bench.title).toBe(list[5].title);
    expect([...disk.keys()].filter((k) => k.startsWith("versions/") && !k.endsWith("index.json"))).toHaveLength(MAX_VERSIONS);
  });
});

describe("ready benches", () => {
  it("every year has some; each bench reads back whole and lays out", () => {
    for (const level of LEVELS) expect(readyBenches(level).length, level).toBeGreaterThan(0);
    for (const r of allReady()) {
      const doc = readBench({ items: r.items, cables: r.cables, wires: r.wires });
      expect(doc.items.length, r.id).toBe(r.items.length);
      expect(doc.cables.length, r.id).toBe(r.cables.length);
      expect(doc.wires.length, r.id).toBe(r.wires.length);
      expect(layout(doc.items).size).toBe(r.items.length);
    }
  });
  it("the equipment: the same pieces on the table, empty, nothing connected, devices off; the stocks stay", () => {
    for (const r of allReady()) {
      const e = equipmentOf(r);
      expect(e.items.map((i) => i.kind).sort(), r.id).toEqual(r.items.map((i) => i.kind).sort());
      expect(e.cables).toEqual([]);
      expect(e.wires).toEqual([]);
      for (const i of e.items) {
        if (i.kind === "clamp") continue;
        expect(["table", "lying"], `${r.id} ${i.kind}`).toContain(i.rel.t);
        expect(i.content, `${r.id} ${i.kind}`).toBeUndefined();
        expect(i.tubes).toBeUndefined();
        if (i.device) expect(i.device.on).toBe(false);
        if (specOf(i.kind).stands) expect(i.rel.t).toBe("table");
      }
    }
  });
  it("an assembled bench is ready to play: the molar volume one collects its gas", () => {
    const r = allReady().find((x) => x.id === "molar-volume")!;
    const s = createLabStore();
    s.actions.load({ items: r.items, cables: r.cables });
    s.actions.setTimeScale(100);
    s.actions.play();
    for (let k = 0; k < 60; k++) s.actions.advanceReal(0.4);
    const cyl = s.getSnapshot().bench.items.find((i) => i.kind === "cylinder-100")!;
    expect(collected(cyl)).toBeGreaterThan(30);
  });
});
