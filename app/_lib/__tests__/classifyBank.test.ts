import { describe, expect, it } from "vitest";
import { bankPatch, bankText, bankWords, reconcileBank, splitBank } from "../classifyBank";
import { classifyWords } from "../classifyLooks";

const b = { id: "c1", groups: [{ name: "Fruits", items: ["pomme", "poire"] }, { name: "Légumes", items: ["chou"] }] };

describe("typing the box of words of a sort-into-groups question", () => {
  it("shows the words of the categories, '/' between them", () => {
    expect(bankText(bankWords(b))).toBe("pomme / poire / chou");
    expect(splitBank("pomme /  poire / ")).toEqual(["pomme", "poire"]);
  });

  it("keeps a word's category while it is edited where it was", () => {
    const words = reconcileBank(bankWords(b), splitBank("pommes / poire / chou"));
    expect(words.map((w) => w.g)).toEqual([0, 0, 1]);
  });

  it("gives a new word no category, and keeps the others' when one is added or taken away", () => {
    const added = reconcileBank(bankWords(b), splitBank("pomme / navet / poire / chou"));
    expect(added).toEqual([{ text: "pomme", g: 0 }, { text: "navet", g: -1 }, { text: "poire", g: 0 }, { text: "chou", g: 1 }]);
    const removed = reconcileBank(bankWords(b), splitBank("pomme / chou"));
    expect(removed.map((w) => w.g)).toEqual([0, 1]);
  });

  it("writes the categories' words and the words of no category, printed in the box with the others", () => {
    const patch = bankPatch(b, [{ text: "pomme", g: 0 }, { text: "navet", g: -1 }, { text: "chou", g: 1 }]);
    expect(patch).toEqual({ groups: [{ name: "Fruits", items: ["pomme"] }, { name: "Légumes", items: ["chou"] }], extra: ["navet"] });
    const words = classifyWords({ ...b, ...patch });
    expect(words.find((w) => w.text === "navet")?.g).toBe(-1);
  });
});
