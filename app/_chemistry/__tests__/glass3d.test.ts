import { describe, expect, it } from "vitest";
import { innerR } from "../core/vessel";
import { insideOf, outerR, WALL } from "../view3d/geometry";

describe("3D glass: the Erlenmeyer flask's finish", () => {
  for (const kind of ["erlenmeyer-100", "erlenmeyer-250"]) {
    it(`${kind}: the glass's inner face never comes inside the liquid's profile, and stays close to it`, () => {
      const { floor, top } = insideOf(kind);
      let most = 0;
      for (let y = floor; y <= top; y += 0.25) {
        const face = outerR(kind, y) - WALL;
        const r = innerR(kind, y);
        expect(face).toBeGreaterThanOrEqual(r - 1e-9);
        most = Math.max(most, face - r);
      }
      // only the rounded shoulder moves out, by a millimetre or two
      expect(most).toBeGreaterThan(0.3);
      expect(most).toBeLessThan(2);
      // the neck keeps its size (stoppers and clamps fit it)
      expect(outerR(kind, top) - WALL - innerR(kind, top)).toBeLessThan(0.05);
    });
  }
});
