// How the human body is shown: the view (see-through, half open, one system alone…), the systems hidden, and the immune
// organ looked at closely.

import { useSyncExternalStore } from "react";
import type { Tx } from "../core/lesson";
import type { Organ } from "../lessons/self/timing";

export type BodyView = "glass" | "half" | "skin" | "muscle" | "organs" | "vessels" | "bone";
export type System = "skin" | "muscle" | "bone" | "blood" | "organs" | "lungs" | "brain" | "lymph";

export const VIEW_NAMES: Record<BodyView, Tx> = {
  glass: { en: "See-through", fr: "Transparent", ar: "شفاف" },
  half: { en: "Half open", fr: "Moitié ouverte", ar: "نصف مفتوح" },
  skin: { en: "Skin", fr: "Peau", ar: "الجلد" },
  muscle: { en: "Muscles", fr: "Muscles", ar: "العضلات" },
  organs: { en: "Organs", fr: "Organes", ar: "الأعضاء" },
  vessels: { en: "Vessels", fr: "Vaisseaux", ar: "الأوعية" },
  bone: { en: "Skeleton", fr: "Squelette", ar: "الهيكل العظمي" },
};
export const SYSTEM_NAMES: Record<System, Tx> = {
  skin: { en: "Skin", fr: "Peau", ar: "الجلد" },
  muscle: { en: "Muscles", fr: "Muscles", ar: "العضلات" },
  bone: { en: "Skeleton", fr: "Squelette", ar: "الهيكل العظمي" },
  blood: { en: "Blood vessels", fr: "Vaisseaux sanguins", ar: "الأوعية الدموية" },
  organs: { en: "Organs", fr: "Organes", ar: "الأعضاء" },
  lungs: { en: "Lungs", fr: "Poumons", ar: "الرئتان" },
  brain: { en: "Brain and nerves", fr: "Cerveau et nerfs", ar: "الدماغ والأعصاب" },
  lymph: { en: "Lymphatic system", fr: "Système lymphatique", ar: "الجهاز اللمفاوي" },
};

export interface BodyState {
  view: BodyView;
  hidden: readonly System[];
  focus: Organ | null;
}

let state: BodyState = { view: "glass", hidden: [], focus: null };
const listeners = new Set<() => void>();

export const body = {
  get: () => state,
  set(patch: Partial<BodyState>) {
    if ((Object.keys(patch) as (keyof BodyState)[]).every((k) => state[k] === patch[k])) return;
    state = { ...state, ...patch };
    listeners.forEach((f) => f());
  },
  subscribe(f: () => void) {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  show(s: System, on: boolean) {
    const hidden = state.hidden.filter((x) => x !== s);
    body.set({ hidden: on ? hidden : [...hidden, s] });
  },
};
export const useBody = () => useSyncExternalStore(body.subscribe, body.get, body.get);
