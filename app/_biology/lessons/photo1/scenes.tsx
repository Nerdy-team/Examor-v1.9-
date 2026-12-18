"use client";
// Photosynthesis, lesson 1 — the scenes of the lesson: the photosynthesis models (lessons/photo) driven by the lesson's
// time line (parts lit in turn, the cut square, the gases, the light on the cell, the chloroplast opened, its granum
// spread apart).

import { clock } from "../../core/clock";
import { CellScene } from "../photo/cell";
import { ChloroplastScene } from "../photo/chloroplast";
import { ChromaScene } from "./chroma";
import { EngelmannScene } from "./engelmann";
import { SpectrumScene } from "./spectrum";
import { ChlorophyllScene } from "./chlorophyll";
import { PhotosystemScene } from "./photosystem";
import { PsMembraneScene } from "./psmembrane";
import { LeafScene } from "../photo/leaf";
import { PlantScene } from "../photo/plant";
import { cellLightAt, explodeAt, gasesAt, litAt, openAt, sideAt, squareAt } from "./timing";

const now = () => clock.get().t;

export function Plant1() {
  return <PlantScene lit={litAt} square={() => squareAt(now())} />;
}

export function Leaf1() {
  return <LeafScene lit={litAt} gases={() => gasesAt(now())} />;
}

export function Cell1() {
  return <CellScene lit={litAt} light={() => cellLightAt(now())} />;
}

export function Chloro1() {
  return <ChloroplastScene lit={litAt} open={() => openAt(now())} explode={() => explodeAt(now())} />;
}

export function Chroma1() {
  return <ChromaScene lit={litAt} />;
}

export function Spectrum1() {
  return <SpectrumScene lit={litAt} />;
}

export function Engelmann1() {
  return <EngelmannScene lit={litAt} />;
}

export function PsMembrane1() {
  return <PsMembraneScene lit={litAt} />;
}

export function Photosystem1() {
  return <PhotosystemScene lit={litAt} />;
}

export function Chlorophyll1() {
  return <ChlorophyllScene lit={litAt} side={() => sideAt(now())} />;
}
