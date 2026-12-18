import type { Feature } from "@/app/_features/core/types";
import { openLicenceDialog } from "@/app/_licence/licence";

// File → Licence…: who the licence is for, until when, this computer's code, and a field for a new key (app/_licence).
// In a browser there is no licence, and the item opens nothing.
export const fileLicenceAction: Feature = {
  id: "action.file.licence",
  kind: "menu-item",
  label: "Licence…",
  order: 5,
  run: () => openLicenceDialog(),
};
