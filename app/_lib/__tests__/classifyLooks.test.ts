import { describe, expect, it } from "vitest";
import { classifyWords, wordNumbers } from "../classifyLooks";
import { shuffled } from "../shuffle";

const b = { id: "c1", groups: [{ name: "Fruits", items: ["pomme", "poire", " "] }, { name: "Légumes", items: ["chou"] }] };

describe("the words of a sort-into-groups question", () => {
  it("are mixed as the box of words prints them, each with its category", () => {
    const words = classifyWords(b);
    expect(words.map((w) => w.text)).toEqual(shuffled(["pomme", "poire", "chou"], "c1"));
    for (const w of words) expect(b.groups[w.g].items).toContain(w.text);
  });

  it("give each category the numbers of its words in the numbered list", () => {
    const words = classifyWords(b);
    const fruits = words.map((w, k) => (w.g === 0 ? k + 1 : 0)).filter(Boolean).join(", ");
    expect(wordNumbers(b, 0)).toBe(fruits);
    expect(wordNumbers(b, 1)).toBe(String(words.findIndex((w) => w.text === "chou") + 1));
  });
});
