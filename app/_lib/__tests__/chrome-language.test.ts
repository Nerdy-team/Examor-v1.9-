import { describe, expect, it } from "vitest";
import { defaultHeaderFields } from "../blocks";
import { adoptHeaders, refreshChrome, setChrome, syncChrome } from "../pageChrome";
import { plainText } from "../richText";
import { buildDoc, templateById } from "../templates";
import type { Block, ExamDoc, HeaderBlock } from "../types";

const t = ((s: string) => s) as never;
const footerText = (doc: ExamDoc) =>
  doc.blocks
    .filter((b) => b.meta?.role === "footer")
    .map((b: Block) => ("text" in b ? plainText(String(b.text ?? "")) : ""))
    .join(" ");

describe("the words of headers and footers follow the paper's language", () => {
  it("writes the page number in the paper's language, whatever the app's", () => {
    let doc: ExamDoc = buildDoc(templateById("blank-fr"));
    doc = { ...doc, meta: { ...doc.meta, lang: "ar" } };
    doc = setChrome(doc, "footer", { enabled: true, templateId: "footer.page-number", data: {} }, undefined, t);
    expect(footerText(doc)).toContain("الصفحة");
    expect(footerText(doc)).not.toContain("Page");
  });

  it("writes again, as it is opened, an exam whose footer was saved in another language", () => {
    let doc: ExamDoc = buildDoc(templateById("blank-fr"));
    doc = setChrome(doc, "footer", { enabled: true, templateId: "footer.page-number", data: {} }, undefined, t);
    // (saved by an older version: the exam set to Arabic, its footer still in French)
    const stale: ExamDoc = { ...doc, meta: { ...doc.meta, lang: "ar" } };
    expect(footerText(stale)).toContain("Page");
    expect(footerText(refreshChrome(stale))).toContain("الصفحة");
  });

  it("does not print the placeholder name of a new exam", () => {
    let doc: ExamDoc = buildDoc(templateById("blank-fr"));
    doc = { ...doc, meta: { ...doc.meta, title: "Untitled exam" } };
    doc = setChrome(doc, "footer", { enabled: true, templateId: "footer.title-page", data: {} }, undefined, t);
    expect(footerText(doc)).not.toContain("Untitled");
    expect(footerText(doc)).toContain("1/1");
  });

  it("writes an Arabic header on an Arabic exam even when its French default texts were saved as typed ones", () => {
    let doc: ExamDoc = buildDoc(templateById("blank-fr"));
    // (as an older file or a template's header kept them: every text, the defaults included)
    const fr = Object.fromEntries(Object.entries(defaultHeaderFields("fr")).filter(([, v]) => typeof v === "string")) as Record<string, string>;
    doc = setChrome(doc, "header", { enabled: true, templateId: "header.classic-school", data: { ...fr, school: "Lycée Ibn Khaldoun" } }, undefined, t);
    doc = refreshChrome({ ...doc, meta: { ...doc.meta, lang: "ar" } });
    const h = doc.blocks.find((b): b is HeaderBlock => b.type === "header")!;
    expect(h.fields.title).toBe(defaultHeaderFields("ar").title);
    expect(h.fields.subject).toBe(defaultHeaderFields("ar").subject);
    expect(h.fields.school).toBe("Lycée Ibn Khaldoun"); // (typed: kept)
  });
});

describe("the header texts of the example exams follow the exam's language", () => {
  it("writes the SVT example's header in Arabic once the exam is set to Arabic, and back in French", () => {
    const d0 = refreshChrome(adoptHeaders(buildDoc(templateById("example-svt-fr"))));
    const ar = syncChrome(d0, { ...d0, meta: { ...d0.meta, lang: "ar" } }, t);
    const h = ar.blocks.find((b): b is HeaderBlock => b.type === "header" && b.meta?.role === "header")!;
    expect(h.fields).toMatchObject({ title: "الفرض الثاني", subject: "علوم الطبيعة والحياة", level: "السنة الأولى متوسط", duration: "ساعة واحدة" });
    const fr = syncChrome(ar, { ...ar, meta: { ...ar.meta, lang: "fr" } }, t);
    const back = fr.blocks.find((b): b is HeaderBlock => b.type === "header" && b.meta?.role === "header")!;
    expect(back.fields).toMatchObject({ title: "Devoir de SVT n°2", subject: "Sciences de la vie et de la Terre", level: "1ère année collège" });
  });
});
