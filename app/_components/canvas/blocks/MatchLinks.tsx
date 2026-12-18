"use client";

import type Konva from "konva";
import { useState } from "react";
import { Circle, Group, Line } from "react-konva";
import { layoutMatch } from "@/app/_lib/blockLayout";
import { matchSides, toggleLink } from "@/app/_lib/match";
import type { ExamMeta, MatchBlock } from "@/app/_lib/types";
import type { BlockPatch } from "@/app/_lib/useExam";

const LINK = "#16a34a"; // the answer colour of the screen (the links are not printed on the exam)
// A link at rest: dashed, thin and see-through, a guide of the screen and not ink of the paper (solid only under the pointer, to take it away).
const DASH = [5, 3.5];
const REST = 0.42;
const GRAB = 9; // radius of the spot a link is dragged from / dropped on (page px)

// On the selected matching question, on screen only: its links (the right answers) as faint dashed green lines, and a spot on each item's
// dot to drag a new link from to an item of the other column. Dropping on an item already linked takes the link away; so does a click on a link.
export function MatchLinks({ b, n, meta, zoom, onPatch }: { b: MatchBlock; n: number; meta: ExamMeta; zoom: number; onPatch: (patch: BlockPatch) => void }) {
  const L = layoutMatch(b, n, meta);
  const { links } = matchSides(b);
  const [drag, setDrag] = useState<{ side: "left" | "right"; i: number; x: number; y: number } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const grab = GRAB / Math.max(0.5, zoom);
  const px = 1 / Math.max(0.6, zoom); // one pixel of the screen
  const at = (side: "left" | "right", i: number) => (side === "left" ? L.left : L.right).find((it) => it.i === i)?.dot;

  // the item of the other column whose dot is nearest the drop (within reach)
  const target = (side: "left" | "right", x: number, y: number) => {
    const list = side === "left" ? L.right : L.left;
    let best: { i: number; d: number } | null = null;
    for (const it of list) {
      const d = Math.hypot(it.dot.x - x, it.dot.y - y);
      // (the words of the item count too)
      const inText = x >= it.text.x - 4 && x <= it.text.x + it.text.width + 4 && y >= it.text.y - 4 && y <= it.text.y + it.text.height + 4;
      const score = inText ? 0 : d;
      if ((inText || d <= grab * 2.2) && (!best || score < best.d)) best = { i: it.i, d: score };
    }
    return best?.i ?? null;
  };

  const spot = (side: "left" | "right", i: number, dot: { x: number; y: number }) => {
    const key = `${side}${i}`;
    // (while dragged it stays where the pointer took it: a new render must not put it back on its dot)
    const moving = drag?.side === side && drag.i === i;
    return (
      <Circle
        key={key}
        x={moving ? drag.x : dot.x}
        y={moving ? drag.y : dot.y}
        radius={grab}
        fill={hover === key || moving ? "rgba(22,163,74,0.18)" : "rgba(0,0,0,0.001)"}
        stroke={hover === key ? LINK : undefined}
        strokeWidth={1 / Math.max(0.5, zoom)}
        draggable
        data-match-spot={key}
        onMouseEnter={(e) => {
          setHover(key);
          const c = e.target.getStage()?.container();
          if (c) c.style.cursor = "crosshair";
        }}
        onMouseLeave={(e) => {
          setHover(null);
          const c = e.target.getStage()?.container();
          if (c) c.style.cursor = "";
        }}
        onMouseDown={(e) => (e.cancelBubble = true)}
        onDragStart={(e) => {
          e.cancelBubble = true;
          setDrag({ side, i, x: dot.x, y: dot.y });
        }}
        onDragMove={(e: Konva.KonvaEventObject<DragEvent>) => {
          e.cancelBubble = true;
          setDrag({ side, i, x: e.target.x(), y: e.target.y() });
        }}
        onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
          e.cancelBubble = true;
          const to = target(side, e.target.x(), e.target.y());
          e.target.position(dot);
          setDrag(null);
          if (to !== null) onPatch(side === "left" ? toggleLink(b, i, to) : toggleLink(b, to, i));
        }}
      />
    );
  };

  const from = drag && at(drag.side, drag.i);
  return (
    <Group>
      {links.map(([l, r]) => {
        const a = at("left", l);
        const z = at("right", r);
        if (!a || !z) return null;
        const key = `k${l}-${r}`;
        return (
          <Line
            key={key}
            points={[a.x, a.y, z.x, z.y]}
            stroke={LINK}
            opacity={hover === key ? 0.95 : REST}
            strokeWidth={(hover === key ? 2.4 : 1.4) * px}
            dash={hover === key ? undefined : DASH.map((d) => d * px)}
            hitStrokeWidth={10 / Math.max(0.5, zoom)}
            lineCap="round"
            data-match-link={key}
            onMouseEnter={(e) => {
              setHover(key);
              const c = e.target.getStage()?.container();
              if (c) c.style.cursor = "pointer";
            }}
            onMouseLeave={(e) => {
              setHover(null);
              const c = e.target.getStage()?.container();
              if (c) c.style.cursor = "";
            }}
            onMouseDown={(e) => (e.cancelBubble = true)}
            onClick={(e) => {
              e.cancelBubble = true;
              onPatch(toggleLink(b, l, r));
            }}
          />
        );
      })}
      {from && drag && <Line points={[from.x, from.y, drag.x, drag.y]} stroke={LINK} opacity={0.8} strokeWidth={1.6 * px} dash={DASH.map((d) => d * px)} lineCap="round" listening={false} />}
      {L.left.map((it) => spot("left", it.i, it.dot))}
      {L.right.map((it) => spot("right", it.i, it.dot))}
    </Group>
  );
}
