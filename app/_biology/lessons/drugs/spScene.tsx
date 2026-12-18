"use client";
// The synapse in the dorsal horn: first the substance P synapse alone — lesson 2's synapse scene with the pain fibre's
// button (substance P, its receptors on the relay neuron, broken down by an enzyme in the cleft), played on that lesson's
// excitatory synapse time line — then with the enkephalin button on it.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { SynapseScene } from "../synapse/synapseScene";
import { EnkSynapseScene } from "./enkScene";
import { span, spTime } from "./timing";

const enkOn = () => clock.get().t >= span("enkephalin").start;

export function SpSynapseScene() {
  const enk = useSyncExternalStore(clock.subscribe, enkOn, () => false);
  return enk ? <EnkSynapseScene /> : <SynapseScene kind="sp" map={spTime} />;
}
