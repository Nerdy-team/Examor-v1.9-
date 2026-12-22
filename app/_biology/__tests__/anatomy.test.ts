import { describe, expect, it } from "vitest";
import { surfaceNets } from "../lessons/self/anatomy";

describe("anatomy: surface nets", () => {
  it("a sphere comes out round, closed and facing out", () => {
    const g = surfaceNets((x, y, z) => Math.hypot(x, y, z) - 2, [-3, -3, -3], [3, 3, 3], 0.2);
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    let out = 0;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i), p.getZ(i));
      expect(Math.abs(r - 2)).toBeLessThan(0.05);
      if (p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i) > 0) out++;
    }
    expect(out).toBe(p.count);
    // every edge shared by two triangles (no holes)
    const idx = g.getIndex()!.array;
    const edges = new Map<string, number>();
    for (let t = 0; t < idx.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = idx[t + e];
        const b = idx[t + ((e + 1) % 3)];
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        edges.set(k, (edges.get(k) ?? 0) + 1);
      }
    expect([...edges.values()].every((c) => c === 2)).toBe(true);
  });
});
