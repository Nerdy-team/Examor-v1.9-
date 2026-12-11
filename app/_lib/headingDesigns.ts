// The designs of a Task title (TextBlock.decor) beyond the plain decorations: the colours each starts in, the Arabic word they
// stretch, the number of the "number box" and the points written after the title (TextBlock.showPoints).
import { parseRich, serializeRich, type Run } from "./richText";
import type { HeadingDecor, Lang, TextBlock } from "./types";

export const DEFAULT_ACCENT = "#4f46e5";

// The colour each design starts in (the one its template sets); the Accent color of Properties recolours it.
export const DECOR_ACCENT: Partial<Record<HeadingDecor, string>> = {
  numbox: "#e8641b",
  arrow: "#b3131f",
  scroll: "#8cc43f",
  target: "#c8102e",
  ornament: "#e39b2d",
  button: "#1f3a8a",
  thinline: "#111827",
};

/** The colour of a title's decoration: its own, else the one its design starts in. */
export const decorAccent = (b: Pick<TextBlock, "decor" | "accent">) => b.accent ?? DECOR_ACCENT[b.decor ?? "plain"] ?? DEFAULT_ACCENT;

// Designs whose words are in the accent colour, and designs drawn on a filled colour (white words).
export const ACCENT_TEXT: HeadingDecor[] = ["arrow", "target"];
export const FILLED: HeadingDecor[] = ["band", "pill", "button"];
// Designs that stretch the first Arabic word ("التمـــــرين").
export const STRETCHED: HeadingDecor[] = ["arrow", "target"];

/** `hex` darkened towards black by `k` (0 = the same, 1 = black). */
export function shade(hex: string, k: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v: number) => Math.round(v * (1 - k)).toString(16).padStart(2, "0");
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** `hex` lightened towards white by `k` (0 = the same, 1 = white). */
export function lighten(hex: string, k: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v: number) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0");
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

const TATWEEL = "ـ";
const STRETCH = 5; // tatweels put in the word
// Arabic letters that do not join the letter after them (a tatweel cannot follow them).
const NON_JOINING = new Set([..."اأإآدذرزوؤةء"]);
const ARABIC_LETTER = /[ؠ-ي]/;

// Where a word is stretched: after a letter that joins the next one, near the middle (after the article "ال").
function stretchAt(word: string): number {
  const chars = [...word];
  let best = -1;
  for (let i = 2; i <= chars.length - 2; i++) {
    const c = chars[i];
    const next = chars[i + 1];
    if (!ARABIC_LETTER.test(c) || NON_JOINING.has(c) || !next || !ARABIC_LETTER.test(next) || next === "ء") continue;
    if (best < 0 || Math.abs(i - chars.length * 0.55) < Math.abs(best - chars.length * 0.55)) best = i;
  }
  return best;
}

/** The text with its first Arabic word of 4 letters or more stretched (tatweels put after a joining letter); the same text when it has none. */
export function stretchArabic(text: string): string {
  const runs = parseRich(text);
  const plain = runs.map((r) => r.text).join("");
  const re = /[ؠ-ي]{4,}/g;
  let at = -1; // where the tatweels go: before this character
  for (let m = re.exec(plain); m && at < 0; m = re.exec(plain)) {
    const i = stretchAt(m[0]);
    if (i >= 0) at = m.index + i + 1;
  }
  if (at < 0) return text;
  let start = 0;
  const out: Run[] = runs.map((r) => {
    const k = at - start;
    start += r.text.length;
    return k >= 0 && k < r.text.length && !r.style.math ? { ...r, text: r.text.slice(0, k) + TATWEEL.repeat(STRETCH) + r.text.slice(k) } : r;
  });
  return serializeRich(out);
}

/** Two digits at least ("06", "12", "02,5"). */
export function twoDigits(n: number, lang: Lang): string {
  const whole = Math.trunc(n);
  const rest = Math.round((n - whole) * 1000) / 1000; // (to an eighth: 0.125)
  const head = String(whole).padStart(2, "0");
  if (!rest) return head;
  return `${head}${lang === "fr" ? "," : "."}${String(rest).slice(2)}`;
}

/** The points written after a title: "(06 نقاط)", "(06 pts)". */
export function headingPoints(points: number, lang: Lang): string {
  const n = twoDigits(points, lang);
  if (lang === "ar") {
    const unit = points === 2 ? "نقطتان" : points >= 3 && points <= 10 && Number.isInteger(points) ? "نقاط" : "نقطة";
    return `(${n} ${unit})`;
  }
  return `(${n} pt${points > 1 ? "s" : ""})`;
}

/** What a Task title shows of its own: the number of a "number box" design (in reading order), the total of the points of the questions
 * under it (shown unless the teacher typed the exercise's points: TextBlock.points). */
export interface TitleAuto {
  number?: number;
  points?: number;
}

/** The text a title shows: stretched for the designs that stretch it, then its points when it shows them (`points` missing: as many
 * characters as a two-digit total, so the room it takes stays the same). */
export function shownHeadingText(b: TextBlock, lang: Lang, hidePoints: boolean | undefined, auto?: TitleAuto): string {
  const decor = b.decor ?? "plain";
  let text = STRETCHED.includes(decor) ? stretchArabic(b.text) : b.text;
  if (b.showPoints && b.style !== "body" && !hidePoints) {
    const runs = parseRich(text);
    const last = runs.length ? runs[runs.length - 1].style : {};
    text = serializeRich([...runs, { text: ` ${headingPoints(b.points ?? auto?.points ?? 10, lang)}`, style: last }]);
  }
  return text;
}
