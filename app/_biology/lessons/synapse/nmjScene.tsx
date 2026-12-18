"use client";
// The neuromuscular junction: the same synapse scene, the motor neuron's terminal on a muscle fibre (acetylcholine,
// acetylcholinesterase, the muscle's action potential and contraction), played on the excitatory synapse's time line.

import { SynapseScene } from "./synapseScene";
import { junctionTime } from "./timing";

export const NmjScene = () => <SynapseScene kind="nmj" map={junctionTime} />;
