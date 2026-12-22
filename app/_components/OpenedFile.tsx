"use client";

import { useEffect } from "react";
import { installOpenedFile } from "@/app/_lib/openedFile";

// A .nerdy file double-clicked in Windows opens in its page (app/_lib/openedFile.ts). Draws nothing.
export default function OpenedFile() {
  useEffect(() => installOpenedFile(), []);
  return null;
}
