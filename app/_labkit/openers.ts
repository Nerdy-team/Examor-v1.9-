import type { NerdyKind } from "./nerdyFile";

// Which kinds of files the page shown can open when one is double-clicked in Windows: each page registers its opener once it is
// ready (its last work read back). app/_lib/openedFile.ts brings the files. Shared by the labs and the exam editor.

export interface OpenedFile {
  path: string;
  name: string;
  text: string;
}
export type Opener = (file: OpenedFile) => void | Promise<void>;

const openers = new Map<NerdyKind, Opener>();
let onNew: (() => void) | null = null;

/** This page can show files of this kind from now on. Returns the cleanup. */
export function registerOpener(kind: NerdyKind, opener: Opener): () => void {
  openers.set(kind, opener);
  onNew?.();
  return () => {
    if (openers.get(kind) === opener) openers.delete(kind);
  };
}

export const openerOf = (kind: NerdyKind) => openers.get(kind);

/** called when a page gets ready for a kind (a file may be waiting for it) */
export const onOpener = (f: () => void) => void (onNew = f);
