import { describe, expect, it } from "vitest";
import { addEditGuard, canEdit } from "@/app/_licence/licence";
import { barShown, notesFor, offerOf, type UpdateOffer } from "../update";
import { UPDATE_STRINGS } from "../strings";

const offer = (o: Partial<UpdateOffer> = {}): UpdateOffer => ({ version: "1.0.2", current: "1.0.1", required: false, kind: "up", texts: { ar: "", fr: "", en: "" }, ...o });
const bar = (o: UpdateOffer | null, later: string | null = null) => ({ offer: o, later, phase: "idle" as const, progress: null, nudge: 0 });

describe("update notes", () => {
  it("are shown in the interface language", () => {
    const texts = { ar: "إصلاح الطباعة", fr: "Impression corrigée", en: "Printing fixed" };
    expect(notesFor(texts, "ar")).toBe(texts.ar);
    expect(notesFor(texts, "fr")).toBe(texts.fr);
    expect(notesFor(texts, "en")).toBe(texts.en);
  });
  it("fall back to another language when that one is empty", () => {
    expect(notesFor({ ar: "إصلاح", fr: "", en: "" }, "fr")).toBe("إصلاح");
    expect(notesFor({ ar: "  ", fr: "Correctif", en: "Fix" }, "en")).toBe("Fix");
    expect(notesFor({ ar: "", fr: "Correctif", en: "" }, "en")).toBe("Correctif");
    expect(notesFor({ ar: "", fr: "", en: "" }, "ar")).toBe("");
    expect(notesFor(null, "ar")).toBe("");
  });
});

describe("the server's offer", () => {
  it("is read and checked", () => {
    expect(offerOf(null)).toBeNull();
    expect(offerOf({ version: "" })).toBeNull();
    expect(offerOf({ version: "1.0.2", current: "1.0.1", required: false, kind: "up", texts: { ar: "a", fr: "f", en: "e" } })).toEqual(offer({ texts: { ar: "a", fr: "f", en: "e" } }));
  });
  it("going back is always required", () => {
    expect(offerOf({ version: "1.0.2", kind: "back", required: false })?.required).toBe(true);
  });
  it("odd fields become plain ones", () => {
    const o = offerOf({ version: "1.0.3", kind: "sideways", required: "yes", texts: { ar: 5 } });
    expect(o).toMatchObject({ kind: "up", required: false, texts: { ar: "", fr: "", en: "" } });
  });
});

describe("the bar", () => {
  it("shows an offer until it is put off", () => {
    expect(barShown(bar(null))).toBe(false);
    expect(barShown(bar(offer()))).toBe(true);
    expect(barShown(bar(offer(), "1.0.2"))).toBe(false);
  });
  it("shows a newer version than the one put off", () => {
    expect(barShown(bar(offer({ version: "1.0.3" }), "1.0.2"))).toBe(true);
  });
  it("cannot hide a required update", () => {
    expect(barShown(bar(offer({ required: true }), "1.0.2"))).toBe(true);
  });
  it("has every word in the three languages", () => {
    const keys = Object.keys(UPDATE_STRINGS.en).sort();
    for (const lang of ["fr", "ar"] as const) {
      expect(Object.keys(UPDATE_STRINGS[lang]).sort()).toEqual(keys);
      for (const k of keys) expect(UPDATE_STRINGS[lang][k as keyof typeof UPDATE_STRINGS.en].trim()).not.toBe("");
    }
  });
});

describe("editing while a required update waits", () => {
  it("waits while a guard refuses, and comes back when it is gone", () => {
    expect(canEdit()).toBe(true);
    const remove = addEditGuard(() => false);
    expect(canEdit()).toBe(false);
    remove();
    expect(canEdit()).toBe(true);
  });
});
