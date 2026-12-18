import type { Lang } from "./types";

// The header texts of the example exams (templateExamples.ts), in French and in Arabic: they are the example's, not the
// teacher's, so they follow the exam's language like the defaults do (an example set to Arabic gets an Arabic header).
const PAIRS: { fr: string; ar: string }[] = [
  // titles
  { fr: "Contrôle n°1 — Les triangles", ar: "الفرض الأول — المثلثات" },
  { fr: "Évaluation de français", ar: "تقويم في اللغة الفرنسية" },
  { fr: "Devoir de SVT n°2", ar: "الفرض الثاني" },
  { fr: "Contrôle — Le circuit électrique", ar: "الفرض — الدارة الكهربائية" },
  { fr: "Devoir n°1", ar: "الفرض الأول" },
  // subjects
  { fr: "Mathématiques", ar: "الرياضيات" },
  { fr: "Français", ar: "اللغة الفرنسية" },
  { fr: "Sciences de la vie et de la Terre", ar: "علوم الطبيعة والحياة" },
  { fr: "Physique-chimie", ar: "العلوم الفيزيائية" },
  { fr: "Langue arabe", ar: "اللغة العربية" },
  // classes
  { fr: "1ère année collège", ar: "السنة الأولى متوسط" },
  { fr: "2ème année collège", ar: "السنة الثانية متوسط" },
  { fr: "CE2", ar: "السنة الثالثة ابتدائي" },
  // durations
  { fr: "1 heure", ar: "ساعة واحدة" },
  { fr: "45 minutes", ar: "45 دقيقة" },
];

const BY_TEXT = new Map<string, { fr: string; ar: string }>();
for (const p of PAIRS) {
  BY_TEXT.set(p.fr, p);
  BY_TEXT.set(p.ar, p);
}

/** A text of an example exam in this language (any other text as it is). */
export const exampleText = (text: string, lang: Lang): string => BY_TEXT.get(text.trim())?.[lang === "ar" ? "ar" : "fr"] ?? text;

/** Header settings with the texts of an example exam in this language. */
export function exampleTexts(data: Record<string, string>, lang: Lang): Record<string, string> {
  let changed = false;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) {
    const next = exampleText(v, lang);
    if (next !== v) changed = true;
    out[k] = next;
  }
  return changed ? out : data;
}

/** One of the example exams' texts (kept, in the exam's language, even when it is also a default). */
export const isExampleText = (text: string) => BY_TEXT.has(text.trim());
