// The dose bench's model. Morphine and naloxone compete for the opioid receptors of the pain button (naloxone binds them
// more strongly but does not act); the receptors held by morphine close part of the Ca²⁺ channels; the substance P
// released goes as the square of the Ca²⁺ coming in; the relay neuron fires as the substance P is above a threshold.

import { BINDERS, type Dose, EPSP_MV, NT_PER } from "../synapse/timing";

export const MORPH_MAX = 4;
export const NALOX_MAX = 3;
/** the docked vesicles that fuse first (so two give two receptor-channels open, like under enkephalin) */
const ORDER = [2, 3, 0, 1, 4];
const K_NALOX = 0.3;
/** the relay neuron's highest rate (impulses per second) and the release below which it does not fire */
export const MAX_RATE = 40;
const FIRE_FROM = 0.12;
/** the opioid receptors drawn on the pain button */
const SHOWN_RECEPTORS = 3;

export interface DoseEffect {
  /** the share of opioid receptors held by morphine, by naloxone */
  occM: number;
  occN: number;
  /** how much the Ca²⁺ channels open; the substance P released (0 … 1) */
  ca: number;
  release: number;
  /** the docked vesicles fused (of 5), the receptor-channels opened (of 4), the EPSP (mV) */
  ves: number;
  rec: number;
  epsp: number;
  /** the relay neuron's impulses per second, the pain felt (0 … 1) */
  rate: number;
  pain: number;
  /** the receptors drawn held by morphine, by naloxone */
  boundM: number;
  boundN: number;
  /** the condition the synapse is played under */
  cond: Dose;
}

export function doseEffect(m: number, n: number): DoseEffect {
  const occM = m / (m + 1 + n / K_NALOX);
  const occN = n / K_NALOX / (1 + m + n / K_NALOX);
  const ca = 1 - 0.8 * occM;
  const release = ca * ca;
  const ves = Math.round(5 * release);
  const set = ORDER.slice(0, ves);
  const rec = BINDERS.filter((b) => b.every((mol) => set.includes(Math.floor(mol / NT_PER)))).length;
  // no receptor-channel open, no EPSP: the relay neuron stays silent
  const rate = rec === 0 ? 0 : Math.round(MAX_RATE * Math.max(0, (release - FIRE_FROM) / (1 - FIRE_FROM)));
  const boundM = Math.min(SHOWN_RECEPTORS, Math.round(SHOWN_RECEPTORS * occM));
  const boundN = Math.min(SHOWN_RECEPTORS - boundM, Math.round(SHOWN_RECEPTORS * occN));
  return { occM, occN, ca, release, ves, rec, epsp: (EPSP_MV * rec) / BINDERS.length, rate, pain: rate / MAX_RATE, boundM, boundN, cond: { ves: set, ca } };
}
