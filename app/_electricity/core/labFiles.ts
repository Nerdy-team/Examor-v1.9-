import { labFiles } from "@/app/_labkit/labFiles";
import type { BenchDoc } from "./doc";

// The electricity lab's own files (Save, Save as, Open): app/_labkit/labFiles.ts.
export { fileNameOf, savePicture, writeLabAt } from "@/app/_labkit/labFiles";
export const { saveLabAs, openLabFile, fileState, useFileState } = labFiles<BenchDoc>("Nerdy electricity bench");
