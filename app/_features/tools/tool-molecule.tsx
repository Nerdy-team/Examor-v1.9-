import { MoleculeIcon } from "@/app/_components/icons";
import { toolFeature } from "@/app/_features/core/toolFeature";
import type { ToolAction } from "@/app/_lib/tools";

const action: ToolAction = { kind: "molecule" };

// Opens the Molecule Studio; inserting from there puts a molecule on the page.
export const toolMolecule = toolFeature({
  id: "tool.chemistry.molecule",
  action,
  label: "Molecules library",
  icon: <MoleculeIcon />,
  tone: "emerald",
  tags: ["chemistry", "chimie", "formula", "structure", "lewis", "molecule", "molécule", "كيمياء", "جزيء"],
});
