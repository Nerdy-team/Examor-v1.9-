// The Ouchterlony test (double immunodiffusion in agar): a serum in the centre well, antigens in the wells round it.
// Antibodies and antigens diffuse towards each other; where an antibody meets the antigen it fits, they precipitate:
// a white arc between the two wells. Between two neighbouring antigen wells the arcs tell how the antigens are related:
// fused (identity: the same determinants recognised), crossed (non-identity: nothing in common), or fused with a spur
// (partial identity: the antigen with more determinants recognised sends its arc on past the other's).
// Each antigen is a set of determinants (epitopes); each serum a set of antibodies (each fits one determinant).

import type { Tx } from "../../core/lesson";

export type Antigen = "toxin" | "anatoxin" | "fragment" | "diphtheria" | "bovine" | "goat" | "saline" | "empty";
export type Serum = "tetdip" | "antitet" | "naive" | "antibov";

/** the determinants of each antigen (the anatoxin keeps the toxin's shape; fragment C carries one of its two) */
export const EPITOPES: Record<Antigen, string[]> = {
  toxin: ["t1", "t2"],
  anatoxin: ["t1", "t2"],
  fragment: ["t1"],
  diphtheria: ["d1", "d2"],
  bovine: ["b1", "b2"],
  goat: ["b1", "g2"],
  saline: [],
  empty: [],
};
/** the antibodies of each serum */
export const ANTIBODIES: Record<Serum, string[]> = {
  tetdip: ["t1", "t2", "d1", "d2"],
  antitet: ["t1", "t2"],
  naive: [],
  antibov: ["b1", "b2"],
};

export const ANTIGEN_NAME: Record<Antigen, Tx> = {
  toxin: { en: "Tetanus toxin", fr: "Toxine tétanique", ar: "الذيفان الكزازي" },
  anatoxin: { en: "Tetanus anatoxin", fr: "Anatoxine tétanique", ar: "الذيفان الكزازي المعدّل" },
  fragment: { en: "Tetanus toxin fragment", fr: "Fragment de la toxine tétanique", ar: "جزء من الذيفان الكزازي" },
  diphtheria: { en: "Diphtheria toxin", fr: "Toxine diphtérique", ar: "الذيفان الخناقي" },
  bovine: { en: "Bovine albumin", fr: "Albumine bovine", ar: "ألبومين البقر" },
  goat: { en: "Goat albumin", fr: "Albumine de chèvre", ar: "ألبومين الماعز" },
  saline: { en: "Saline (control)", fr: "Eau physiologique (témoin)", ar: "ماء فيزيولوجي (شاهد)" },
  empty: { en: "Empty", fr: "Vide", ar: "فارغ" },
};
export const SERUM_NAME: Record<Serum, Tx> = {
  tetdip: { en: "Serum: mouse immunised against tetanus and diphtheria", fr: "Sérum : souris immunisée contre le tétanos et la diphtérie", ar: "مصل فأر مُمنَّع ضد الكزاز والخناق" },
  antitet: { en: "Serum of mouse 2 (anti-tetanus)", fr: "Sérum de la souris 2 (anti-tétanique)", ar: "مصل الفأر 2 (ضد الكزاز)" },
  naive: { en: "Serum of a mouse never immunised", fr: "Sérum d'une souris non immunisée", ar: "مصل فأر غير مُمنَّع" },
  antibov: { en: "Rabbit serum anti-bovine albumin", fr: "Sérum de lapin anti-albumine bovine", ar: "مصل أرنب ضد ألبومين البقر" },
};
export const ANTIGEN_COLOR: Record<Antigen, string> = {
  toxin: "#d63a6e",
  anatoxin: "#ffb340",
  fragment: "#ff8fc0",
  diphtheria: "#46c46e",
  bovine: "#64d2ff",
  goat: "#5e7cff",
  saline: "#d8dde3",
  empty: "#000000",
};
export const SERUM_COLOR = "#f2d264";
export const ANTIGENS: Antigen[] = ["toxin", "anatoxin", "fragment", "diphtheria", "bovine", "goat", "saline", "empty"];
export const SERA: Serum[] = ["tetdip", "antitet", "naive", "antibov"];

export interface Plate {
  serum: Serum;
  wells: Antigen[];
}
/** the lesson's plate: identity (toxin, anatoxin), non-identity (anatoxin, diphtheria), a control (saline), partial
 *  identity (the fragment and the toxin) */
export const LESSON_PLATE: Plate = { serum: "tetdip", wells: ["toxin", "anatoxin", "diphtheria", "saline", "fragment", "toxin"] };

/** what of an antigen the serum recognises */
export const recognised = (serum: Serum, a: Antigen) => EPITOPES[a].filter((e) => ANTIBODIES[serum].includes(e));

export type Relation = "identity" | "partial" | "none" | null;
/** how the arcs of two neighbouring wells meet (null: one has no arc); for partial identity, which spurs */
export function relation(serum: Serum, a: Antigen, b: Antigen): { rel: Relation; spurA: boolean; spurB: boolean } {
  const ra = recognised(serum, a);
  const rb = recognised(serum, b);
  if (!ra.length || !rb.length) return { rel: null, spurA: false, spurB: false };
  const common = ra.filter((e) => rb.includes(e));
  if (!common.length) return { rel: "none", spurA: true, spurB: true };
  const aMore = ra.some((e) => !rb.includes(e));
  const bMore = rb.some((e) => !ra.includes(e));
  if (!aMore && !bMore) return { rel: "identity", spurA: false, spurB: false };
  return { rel: "partial", spurA: aMore, spurB: bMore };
}

export const RELATION_NAME: Record<Exclude<Relation, null>, Tx> = {
  identity: { en: "identity", fr: "identité", ar: "تطابق" },
  partial: { en: "partial identity", fr: "identité partielle", ar: "تطابق جزئي" },
  none: { en: "non-identity", fr: "non-identité", ar: "عدم تطابق" },
};

// ── the plate's geometry (in its plane: x right, y away; the dish's centre at 0) ──
export const WELL_RING = 4.2;
export const WELL_R = 0.62;
export const CENTRE_R = 0.75;
/** the angle of well i (well 0 at the top, then clockwise as seen from above) */
export const wellAngle = (i: number) => Math.PI / 2 - (i * Math.PI) / 3;
/** the arcs lie round the centre: radius at angle offset d from the well's own (curving out towards the ends) */
export const ARC_R0 = 2.05;
export const arcRadius = (d: number) => ARC_R0 + 0.55 * (d / (Math.PI / 6)) ** 2;
/** each arc spans ±30° round its well's direction (meeting its neighbour's on the bisector); a spur or a crossing
 *  carries it on by 12° */
export const HALF = Math.PI / 6;
export const SPUR = (12 * Math.PI) / 180;

/** each well's arc (null: no arc), as angle offsets from its well's direction: from `a` to `b` */
export function arcs(p: Plate): ({ a: number; b: number } | null)[] {
  return p.wells.map((w, i) => {
    if (!recognised(p.serum, w).length) return null;
    // clockwise neighbour (i+1) is at a smaller angle: the arc's negative side faces it
    const next = relation(p.serum, w, p.wells[(i + 1) % 6]);
    const prev = relation(p.serum, w, p.wells[(i + 5) % 6]);
    return { a: -HALF - (next.spurA ? SPUR : 0), b: HALF + (prev.spurA ? SPUR : 0) };
  });
}
