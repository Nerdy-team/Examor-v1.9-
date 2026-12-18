"use client";
// The inhibitory synapse: the same synapse scene, the interneuron's button (GABA, Cl⁻ channels), played on the
// excitatory synapse's time line.

import { SynapseScene } from "./synapseScene";
import { inhTime } from "./timing";

export const InhSynapseScene = () => <SynapseScene kind="inh" map={inhTime} />;
