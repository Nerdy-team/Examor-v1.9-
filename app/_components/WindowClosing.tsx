"use client";

import { useEffect } from "react";
import { installWindowClosing } from "@/app/_lib/windowClosing";

// Every page answers the desktop window's close requests (app/_lib/windowClosing.ts). Draws nothing.
export default function WindowClosing() {
  useEffect(() => installWindowClosing(), []);
  return null;
}
