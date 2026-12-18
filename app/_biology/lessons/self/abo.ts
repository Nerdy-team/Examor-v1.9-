// Blood groups (ABO and rhesus): what each group carries and makes, what each test serum reacts with, and which
// transfusions are possible. Group A: antigen A on the red cells, anti-B in the plasma; B: antigen B, anti-A; AB: both
// antigens, no antibody; O: no antigen, both antibodies. Rh+: antigen D (no anti-D is made without a contact with Rh+
// blood). A serum agglutinates the red cells carrying its antigen. A transfusion is possible when the recipient's
// antibodies meet none of the donor's antigens (and an Rh- recipient takes only Rh- blood).

import type { Tx } from "../../core/lesson";

export type Abo = "A" | "B" | "AB" | "O";
export const ABO: Abo[] = ["A", "B", "AB", "O"];
export interface Blood {
  abo: Abo;
  rh: boolean;
}
export type Serum = "antiA" | "antiB" | "antiAB" | "antiD";
export const SERA: Serum[] = ["antiA", "antiB", "antiAB", "antiD"];
export const SERUM_NAME: Record<Serum, string> = { antiA: "anti-A", antiB: "anti-B", antiAB: "anti-AB", antiD: "anti-D" };

/** the antigens on the red cells */
export const antigens = (g: Abo) => ({ A: g === "A" || g === "AB", B: g === "B" || g === "AB" });
/** the antibodies in the plasma (against the antigen it lacks) */
export const antibodies = (g: Abo) => ({ antiA: !antigens(g).A, antiB: !antigens(g).B });

/** does the serum agglutinate this blood */
export function reacts(b: Blood, s: Serum): boolean {
  const ag = antigens(b.abo);
  if (s === "antiA") return ag.A;
  if (s === "antiB") return ag.B;
  if (s === "antiAB") return ag.A || ag.B;
  return b.rh;
}
/** the group read from the reactions (as on the card) */
export function readGroup(r: Record<Serum, boolean>): Blood {
  const abo: Abo = r.antiA && r.antiB ? "AB" : r.antiA ? "A" : r.antiB ? "B" : "O";
  return { abo, rh: r.antiD };
}

/** can the donor's blood be given to the recipient; why not */
export function compatible(donor: Blood, recipient: Blood): { ok: boolean; abo: boolean; rh: boolean } {
  const d = antigens(donor.abo);
  const ab = antibodies(recipient.abo);
  const abo = !(d.A && ab.antiA) && !(d.B && ab.antiB);
  const rh = !(donor.rh && !recipient.rh);
  return { ok: abo && rh, abo, rh };
}

export const bloodName = (b: Blood) => `${b.abo} Rh${b.rh ? "+" : "−"}`;
/** the same, kept left to right inside an Arabic line drawn in the scene (else its sign jumps to the other end) */
export const bloodWord = (b: Blood) => `\u2066${bloodName(b)}\u2069`;
export const GROUP_WORD: Tx = { en: "Group", fr: "Groupe", ar: "الزمرة" };
/** the lesson's sample on the card; the lesson's two transfusions (incompatible, then compatible) */
export const LESSON_SAMPLE: Blood = { abo: "A", rh: true };
export const LESSON_TRANSFUSIONS: { donor: Blood; recipient: Blood }[] = [
  { donor: { abo: "A", rh: true }, recipient: { abo: "B", rh: true } },
  { donor: { abo: "O", rh: true }, recipient: { abo: "B", rh: true } },
];
