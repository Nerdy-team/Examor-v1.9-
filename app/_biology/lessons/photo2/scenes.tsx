"use client";
// Photosynthesis, lesson 2 — the scenes of the lesson, driven by its time line (parts lit in turn).

import { ChloroplastScene } from "../photo/chloroplast";
import { ChainScene } from "./chain";
import { HillScene } from "./hillScene";
import { JagendorfScene } from "./jagendorf";
import { SynthaseScene } from "./synthase";
import { PsiiScene } from "./psii";
import { RubenScene } from "./ruben";
import { StromaFlow } from "./stroma";
import { litAt } from "./timing";

export function Chloro2() {
  return (
    <group>
      <ChloroplastScene lit={litAt} />
      <StromaFlow lit={litAt} />
    </group>
  );
}

export function Membrane2() {
  return <ChainScene lit={litAt} />;
}

export function Hill2() {
  return <HillScene lit={litAt} />;
}

export function Ruben2() {
  return <RubenScene lit={litAt} />;
}

export function Psii2() {
  return <PsiiScene lit={litAt} />;
}

export function Jagendorf2() {
  return <JagendorfScene lit={litAt} />;
}

export function Synthase2() {
  return <SynthaseScene lit={litAt} />;
}
