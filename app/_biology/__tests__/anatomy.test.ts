import { describe, expect, it } from "vitest";
import { bodyDistance, skinGeometry, surfaceNets } from "../lessons/self/anatomy";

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

  it("the body: head up top, feet at the bottom, hands at the sides; built in good time", () => {
    expect(bodyDistance(0, 15, 0)).toBeLessThan(0);
    expect(bodyDistance(2.1, -16.6, 0.5)).toBeLessThan(0);
    expect(bodyDistance(-5.95, -2.3, 0.6)).toBeLessThan(0);
    expect(bodyDistance(0, 18, 0)).toBeGreaterThan(0);
    expect(bodyDistance(3, 3, 0)).toBeGreaterThan(-3);
    const t0 = performance.now();
    const g = skinGeometry();
    const ms = performance.now() - t0;
    const box = (g.computeBoundingBox(), g.boundingBox!);
    expect(box.max.y).toBeGreaterThan(16.5);
    expect(box.min.y).toBeLessThan(-17);
    expect(Math.abs(box.max.x + box.min.x)).toBeLessThan(0.1);
    console.log(`skin: ${g.getAttribute("position").count} vertices, ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(3000);
  });
});
