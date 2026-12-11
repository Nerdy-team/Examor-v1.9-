import { describe, expect, it } from "vitest";
import { createBlock } from "../blocks";
import { addItem, addPair, linkedLetters, matchSides, permuteMatch, removeItem, toggleLink } from "../match";
import { seededRandom } from "../shuffle";
import type { MatchBlock } from "../types";

const base = (over: Partial<MatchBlock> = {}): MatchBlock => ({ id: "m", type: "match", text: "", order: [0, 1, 2], points: 2, layout: { x: 0, y: 0, width: 500, height: 100 }, ...over }) as MatchBlock;

describe("matching columns and links", () => {
  it("reads the pairs of an older file as two columns linked row by row", () => {
    const s = matchSides(base({ pairs: [{ left: "x", right: "1" }, { left: "y", right: "2" }] }));
    expect(s).toEqual({ left: ["x", "y"], right: ["1", "2"], links: [[0, 0], [1, 1]] });
  });

  it("keeps columns of different lengths, an item linked to several", () => {
    // 5 animals, 3 groups: the groups are printed in their own order (no mixing here)
    const b = base({ left: ["chat", "moineau", "requin", "baleine", "aigle"], right: ["poisson", "oiseau", "mammifère"], links: [[0, 2], [1, 1], [2, 0], [3, 2], [4, 1]] });
    expect(linkedLetters(b, 0)).toBe("c");
    // linked to several: in printed order
    const c = { ...b, ...toggleLink(b, 0, 0) } as MatchBlock;
    expect(linkedLetters(c, 0)).toBe("a, c");
    // the same link again takes it away
    expect(linkedLetters({ ...c, ...toggleLink(c, 0, 0) } as MatchBlock, 0)).toBe("c");
  });

  it("adds a pair linked, an item alone, and removes an item with its links", () => {
    const b = base({ left: ["x", "y"], right: ["1", "2", "3"], links: [[0, 0], [1, 2]] });
    const p = { ...b, ...addPair(b) } as MatchBlock;
    expect(matchSides(p).links).toContainEqual([2, 3]);
    expect(p.order).toHaveLength(4);
    const a = { ...b, ...addItem(b, "left") } as MatchBlock;
    expect(matchSides(a).left).toEqual(["x", "y", ""]);
    expect(matchSides(a).links).toEqual([[0, 0], [1, 2]]);
    const r = { ...b, ...removeItem(b, "right", 0) } as MatchBlock;
    expect(matchSides(r)).toEqual({ left: ["x", "y"], right: ["2", "3"], links: [[1, 1]] });
    expect(r.order).toHaveLength(2);
    expect(r.pairs).toBeUndefined();
  });

  it("mixes the left column for another version and keeps each item's links", () => {
    const b = base({ left: ["x", "y", "z"], right: ["1", "2", "3"], links: [[0, 0], [1, 1], [2, 2]] });
    const v = permuteMatch(b, seededRandom("v2"));
    const s = matchSides(v);
    for (const [l, r] of s.links) expect(s.right[r]).toBe(String(["x", "y", "z"].indexOf(s.left[l]) + 1));
  });

  it("makes a block from a preset with pairs (templates, library)", () => {
    const b = createBlock("match", "fr", "p", { pairs: [{ left: "le chat", right: "le chaton" }, { left: "le chien", right: "le chiot" }] }) as MatchBlock;
    expect(matchSides(b).left).toEqual(["le chat", "le chien"]);
    expect(matchSides(b).links).toEqual([[0, 0], [1, 1]]);
  });
});
