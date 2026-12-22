// What each layer of the body is made of, and how every layer is shown in each view, for each organ looked at closely, and
// at each organ's turn in the lesson. Pure: the drawing follows it.

import type { Vec3 } from "../core/lesson";
import { type Organ, ORGANS, organLit, span } from "../lessons/self/timing";
import type { BodyState, BodyView, System } from "./state";
import { MIDDLE } from "./tissue";

type Group = "skin" | "face" | "eyes" | "muscle" | "bone" | "blood" | "organs" | "lungs" | "brain" | "spleen" | "thymus" | "tonsil" | "lymph";
export interface LayerDef {
  /** its tissue (tissue.ts) */
  kind: string;
  group: Group;
  /** its turn among the glass layers */
  order: number;
  /** how wet it shines */
  coat: number;
  /** its colour where it is drawn alone (the small models) */
  tone: string;
}
const L = (kind: string, group: Group, order: number, coat: number, tone: string): LayerDef => ({ kind, group, order, coat, tone });
export const LAYERS: Record<string, LayerDef> = {
  skin: L("skin", "skin", 30, 0.03, "#c9977c"),
  brow: L("hair", "face", 0, 0, "#2c2018"),
  hair: L("hair", "face", 0, 0.1, "#2c2018"),
  sclera: L("sclera", "eyes", 0, 1, "#e6e1dc"),
  iris: L("iris", "eyes", 0, 0, "#5a3c22"),
  cornea: L("black", "eyes", 9, 1, "#111111"),
  lens: L("black", "eyes", 0, 0, "#111111"),
  muscle: L("muscle", "muscle", 26, 0.4, "#a8382e"),
  ligament: L("lig", "muscle", 24, 0.3, "#c9bda8"),
  linea: L("lig", "muscle", 24, 0.3, "#c9bda8"),
  bone: L("bone", "bone", 22, 0.08, "#d3c3a3"),
  cartilage: L("cartilage", "bone", 21, 0.4, "#c3cbc4"),
  tooth: L("tooth", "bone", 20, 0.8, "#ece6d8"),
  femur: L("bone", "bone", 22, 0.08, "#d3c3a3"),
  femurcut: L("cut", "bone", 0, 0.45, "#b5463a"),
  artery: L("artery", "blood", 14, 0.6, "#c23a30"),
  vein: L("vein", "blood", 14, 0.6, "#4a62a8"),
  nerve: L("nerve", "brain", 12, 0.3, "#e2cf92"),
  brain: L("brain", "brain", 13, 0.6, "#d5a89f"),
  airway: L("airway", "organs", 4, 0.5, "#dccac0"),
  larynx: L("cartilage", "organs", 4, 0.4, "#c3cbc4"),
  heart: L("heart", "organs", 8, 0.7, "#a83c33"),
  liver: L("liver", "organs", 10, 0.75, "#7d3a2e"),
  stomach: L("stomach", "organs", 9, 0.7, "#d89a8b"),
  smallgut: L("gut", "organs", 9, 0.7, "#dda091"),
  largegut: L("colon", "organs", 10, 0.6, "#ca9b86"),
  duodenum: L("gut", "organs", 8, 0.7, "#dda091"),
  esophagus: L("stomach", "organs", 6, 0.5, "#d89a8b"),
  pancreas: L("pancreas", "organs", 7, 0.4, "#c79a75"),
  gallbladder: L("gall", "organs", 7, 0.9, "#6b8038"),
  bladder: L("stomach", "organs", 7, 0.7, "#d89a8b"),
  kidney: L("kidney", "organs", 6, 0.8, "#94453a"),
  adrenal: L("pancreas", "organs", 6, 0.4, "#c79a75"),
  ureter: L("airway", "organs", 6, 0.4, "#dccac0"),
  salivary: L("pancreas", "organs", 6, 0.4, "#c79a75"),
  tongue: L("tongue", "organs", 6, 0.6, "#cf7d76"),
  mesentery: L("fat", "organs", 7, 0.4, "#d2a862"),
  lung: L("lung", "lungs", 16, 0.45, "#c08a86"),
  spleen: L("spleen", "spleen", 0, 0.85, "#7f2f49"),
  thymus: L("thymus", "thymus", 0, 0.5, "#cf9583"),
  tonsil: L("tonsil", "tonsil", 0, 0.7, "#cf6a62"),
  lymphvessels: L("lymph", "lymph", 0, 0.5, "#69b974"),
  lymphnodes: L("node", "lymph", 0, 0.7, "#8fb872"),
};

/** the system of the switches a layer belongs to */
export function systemOf(layer: string): System {
  const g = LAYERS[layer].group;
  if (g === "spleen" || g === "thymus" || g === "tonsil") return "lymph";
  return g === "face" || g === "eyes" ? "skin" : g;
}
/** the lesson's element a layer is, if it is one */
export const ELEMENT_OF: Record<string, string> = { spleen: "spleen", thymus: "thymus", tonsil: "tonsils", lymphnodes: "lymphnodes", lymphvessels: "lymphvessels" };

/** how solid: 0 hidden, 1 solid, between: glass */
type Show = Partial<Record<Group, number>>;
const S = 1;
const H = 0;
const VIEWS: Record<BodyView, Show> = {
  glass: { skin: 0.01, face: H, eyes: S, muscle: H, bone: S, blood: S, organs: S, lungs: 0.35, brain: S, lymph: S },
  half: { skin: S, face: S, eyes: S, muscle: S, bone: S, blood: S, organs: S, lungs: S, brain: S, lymph: S },
  skin: { skin: S, face: S, eyes: S, muscle: H, bone: H, blood: H, organs: H, lungs: H, brain: H, lymph: H, spleen: H, thymus: H, tonsil: H },
  muscle: { skin: H, face: H, eyes: S, muscle: S, bone: S, blood: H, organs: H, lungs: H, brain: H, lymph: H, spleen: H, thymus: H, tonsil: H },
  organs: { skin: 0.01, face: H, eyes: S, muscle: H, bone: H, blood: H, organs: S, lungs: S, brain: S, lymph: H },
  vessels: { skin: 0.01, face: H, eyes: H, muscle: H, bone: 0.01, blood: S, organs: H, lungs: H, brain: H, lymph: S },
  bone: { skin: H, face: H, eyes: H, muscle: H, bone: S, blood: H, organs: H, lungs: H, brain: H, lymph: H, spleen: H, thymus: H, tonsil: H },
};

interface Close {
  from: Vec3;
  at: Vec3;
  show: Show;
  lit?: Group;
  /** layers more see-through than their group */
  glass?: Record<string, number>;
}
/** each organ looked at closely: the camera, the lit organ, how the rest stands back */
const CLOSE: Record<Organ, Close> = {
  bonemarrow: { from: [0.75, 1.08, 2.2], at: [0.02, 1.0, 0], show: { spleen: H, thymus: H, tonsil: H, organs: H, lungs: H, blood: H, brain: H, lymph: H, bone: S } },
  thymus: { from: [0.24, 1.45, 0.66], at: [0, 1.325, 0.02], show: { bone: 0.01, lungs: 0.12, blood: S, organs: S, lymph: H }, lit: "thymus" },
  lymphnodes: { from: [0.42, 1.36, 1.75], at: [0, 1.12, 0], show: { bone: 0.06, organs: H, lungs: H, blood: 0.03, lymph: S, brain: H }, lit: "lymph" },
  spleen: { from: [0.86, 1.28, 0.42], at: [0.05, 1.15, 0], show: { bone: 0.01, lungs: 0.1, organs: S, blood: S, lymph: H }, lit: "spleen", glass: { stomach: 0.35, largegut: 0.3, heart: 0.5 } },
  tonsils: {
    from: [0.13, 1.6, 0.44],
    at: [0, 1.527, 0.03],
    show: { bone: 0.02, organs: S, lungs: H, blood: 0.05, brain: H, lymph: H, eyes: H },
    lit: "tonsil",
    glass: { tongue: 0.3, cartilage: 0.01, tooth: 0.1, salivary: 0.05, larynx: 0.35, airway: 0.5 },
  },
};
/** an organ's turn in the lesson, the whole body in view: everything but the lymphoid organs stands back; the vessels, all
 *  over the body, are solid at the nodes' turn only (they would hide the others) */
const TURN: Show = { bone: 0.05, blood: 0.02, organs: 0.02, lungs: H, brain: H, eyes: H, lymph: 0.1 };
/** seen from afar, an organ lit at its turn glows more */
const FAR = 7;
const ORGAN_OF: Partial<Record<Group, Organ>> = { thymus: "thymus", lymph: "lymphnodes", spleen: "spleen", tonsil: "tonsils" };
export const GLOW: Partial<Record<Group, string>> = { thymus: "#ff7d94", lymph: "#4be36b", spleen: "#d8587c", tonsil: "#ff6a5c" };

/** the organ whose turn it is at time t of the lesson (null: none, the whole body as it is) */
export function turnAt(t: number): Organ | null {
  const s = span("organs");
  if (t < s.start + 0.8 || t >= s.end) return null;
  return ORGANS[Math.min(ORGANS.length - 1, Math.floor((t - s.start - 0.8) / 2.5))];
}

export interface Look {
  /** 0 hidden … 1 solid */
  g: number;
  /** how far it stands back (greyed) */
  dim: number;
  glow: number;
}
export interface Looks {
  layers: Record<string, Look>;
  /** how red the marrow shows through the bones */
  marrow: number;
  half: boolean;
}

export function looksAt({ view, hidden, focus }: BodyState, t: number): Looks {
  const glass = view === "glass";
  const turn = glass && !focus ? turnAt(t) : null;
  const close = glass && focus ? CLOSE[focus] : null;
  const marrowOnly = (focus ?? turn) === "bonemarrow" && glass;
  const show: Show = close ? close.show : turn ? (turn === "bonemarrow" ? CLOSE.bonemarrow.show : TURN) : {};
  const inner = VIEWS[view];
  const layers: Record<string, Look> = {};
  for (const [name, d] of Object.entries(LAYERS)) {
    let g = show[d.group] ?? inner[d.group] ?? S;
    if (turn === "lymphnodes" && d.group === "lymph") g = S;
    const more = close?.glass?.[name];
    if (more !== undefined && g > 0) g = Math.min(g, more);
    if (view === "vessels" && name === "heart") g = S;
    if (view === "skin" && name === "tooth") g = S; // (behind the lips)
    if (hidden.includes(systemOf(name)) || name === "cornea") g = H;
    const organ = ORGAN_OF[d.group];
    const glow = close ? (close.lit === d.group ? 1 : 0) : turn && !marrowOnly && organ ? (d.group === "lymph" ? 1 : FAR) * Math.max(0, (organLit(organ, t) - 0.62) / 0.38) : 0; // (0.61: its turn is over)
    const back = close ? close.lit !== d.group && !(marrowOnly && d.group === "bone") : !!turn && !organ && !(marrowOnly && d.group === "bone");
    layers[name] = { g, dim: back ? 0.55 : 0, glow };
  }
  return { layers, marrow: !glass ? 0 : marrowOnly ? 1 : close || turn ? 0 : 0.35, half: view === "half" };
}

// ── the camera and the names ──
// The poses were found with a longer lens (24°); the lab's (35°) stands nearer for the same picture.
const NEARER = Math.tan((12 * Math.PI) / 180) / Math.tan((17.5 * Math.PI) / 180);
export function closeUp(o: Organ): { position: Vec3; target: Vec3 } {
  const { from, at } = CLOSE[o];
  const target: Vec3 = [at[0], at[1] - MIDDLE, at[2]];
  return { position: [0, 1, 2].map((i) => target[i] + (from[i] - at[i]) * NEARER) as Vec3, target };
}
export const HOME: { position: Vec3; target: Vec3 } = { position: [0.55, 0.12, 3.75], target: [0, 0.045, 0] };

const at = (x: number, y: number, z: number): Vec3 => [x, y - MIDDLE, z];
export const NAME_AT: Record<string, Vec3> = {
  bonemarrow: at(0.108, 0.86, 0.02),
  thymus: at(0.012, 1.39, 0.06),
  lymphnodes: at(-0.112, 1.345, 0.02),
  spleen: at(0.095, 1.17, 0),
  tonsils: at(-0.016, 1.53, 0.03),
  lymphvessels: at(-0.255, 1.0, 0.03),
};
/** how far beside the whole body each name stands (px) */
export const NAME_REACH: Record<string, number> = { bonemarrow: 96, thymus: 120, lymphnodes: 78, spleen: 104, tonsils: 80, lymphvessels: 34 };
/** the names shown: all over the whole body, the organ's own close up */
export function namesShown({ view, focus, hidden }: BodyState): string[] {
  if (view !== "glass") return [];
  const all = focus ? (focus === "lymphnodes" ? ["lymphnodes", "lymphvessels"] : [focus]) : Object.keys(NAME_AT);
  return all.filter((id) => !hidden.includes(id === "bonemarrow" ? "bone" : "lymph"));
}
