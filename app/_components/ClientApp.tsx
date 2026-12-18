"use client";

import dynamic from "next/dynamic";
import { loadStart } from "@/app/_lib/storage";

// The editor uses the browser only (canvas, files), so it is never pre-rendered. The exam being worked on and the library are read
// (from the app's files) before it shows.
const Editor = dynamic(
  async () => {
    const [{ default: Editor }, start] = await Promise.all([import("./Editor"), loadStart()]);
    return function StartedEditor() {
      return <Editor start={start} />;
    };
  },
  {
    ssr: false,
    loading: EditorSkeleton,
  },
);

// While the editor loads: an outline of it (the top bar and a blank page on the desk, softly pulsing) instead of a line of text, so the
// switch from the home screen shows the editor coming. The side panels are left out: which ones show is the teacher's choice.
function EditorSkeleton() {
  return (
    <div className="flex h-screen flex-col bg-canvas" role="status" aria-label="Loading Nerdy…">
      <div className="h-9 shrink-0 border-b border-line bg-surface" />
      <div className="flex min-h-0 flex-1 justify-center overflow-hidden px-6 pt-8">
        <div className="aspect-[210/297] h-[calc(100vh-7rem)] max-w-full rounded-sm bg-surface p-10 shadow-sm motion-safe:animate-pulse">
          <div className="h-5 w-1/2 rounded bg-line" />
          <div className="mt-8 h-3 w-full rounded bg-line" />
          <div className="mt-3 h-3 w-11/12 rounded bg-line" />
          <div className="mt-3 h-3 w-4/5 rounded bg-line" />
        </div>
      </div>
    </div>
  );
}

export default function ClientApp() {
  return <Editor />;
}
