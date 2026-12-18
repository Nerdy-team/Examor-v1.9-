import { describe, expect, it } from "vitest";
import { createBlock, questionNumbers } from "../blocks";
import type { Block } from "../types";

const at = <T extends Block>(b: T, pageId: string, y: number): T => ({ ...b, layout: { ...b.layout, pageId, y } });
const title = (pageId: string, y: number) => at(createBlock("text", "fr", pageId, { text: "Exercice", style: "heading" }), pageId, y);
const q = (pageId: string, y: number) => at(createBlock("mcq", "fr", pageId, {}), pageId, y);
const pages = [{ id: "p1" }, { id: "p2" }];

describe("question numbers", () => {
  it("count from 1 again under every Task title, in reading order across the pages", () => {
    const a = q("p1", 40); // before any title
    const t1 = title("p1", 100);
    const b = q("p1", 300);
    const c = q("p1", 200);
    const t2 = title("p2", 50);
    const d = q("p2", 120);
    const n = questionNumbers([d, t2, b, a, c, t1], pages);
    expect([a, c, b, d].map((x) => n.get(x.id))).toEqual([1, 1, 2, 1]);
    expect(n.has(t1.id)).toBe(false);
  });

  it("put a title level with a question before it", () => {
    const t = title("p1", 100);
    const x = q("p1", 100);
    const before = q("p1", 50);
    expect(questionNumbers([x, before, t], pages).get(x.id)).toBe(1);
  });

  it("do not restart at the lines of the header or footer, nor at body text", () => {
    const head = { ...title("p1", 10), meta: { role: "header" as const } } as Block;
    const body = at(createBlock("text", "fr", "p1", { text: "Lisez", style: "body" }), "p1", 150);
    const a = q("p1", 100);
    const b = q("p1", 200);
    const n = questionNumbers([head, a, body, b], pages);
    expect([n.get(a.id), n.get(b.id)]).toEqual([1, 2]);
  });
});
