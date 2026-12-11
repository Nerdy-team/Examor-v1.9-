"use client";

import type { ReactNode } from "react";
import { Arrow, Circle, Group, Line, Rect, Shape } from "react-konva";
import { MATCH_DOT, PAD, type MatchItem, layoutClassify, layoutMatch, layoutOrder } from "@/app/_lib/blockLayout";
import { plainText } from "@/app/_lib/richText";
import type { ClassifyBlock, MatchBlock, OrderBlock } from "@/app/_lib/types";
import { wordNumbers } from "@/app/_lib/classifyLooks";
import { linkedLetters } from "@/app/_lib/match";
import { Answer, Cross, Title, WordBankView, type ViewProps } from "./QuestionViews";
import { INK, OneLine, RichText } from "./shared";

// Two columns (they may differ in length), then in their look: a dot on each inner side to join with lines, the items in frames, a box after
// each left item for the letters, an answer table, a grid of ticks, or the pairs on a line. The correction sheet joins the dots / writes the
// letters / ticks the grid in the answer colour.
export function MatchView({ b, n, meta, mode }: ViewProps<MatchBlock>) {
  const L = layoutMatch(b, n, meta);
  const { rtl, keyColor, body } = L.F;
  const keyMode = mode === "key";
  const look = L.look;
  const dots = look === "dots" || look === "cards";
  const letters = (l: number) => linkedLetters(b, l);
  const inBox = (text: string, r: { x: number; y: number; width: number; height: number }, color: string, bold = true) => (
    <OneLine text={text} x={r.x} y={r.y + (r.height - body.font.size) / 2 + 1} width={r.width} size={body.font.size} family={body.font.family} bold={bold} color={color} rtl={false} align="center" />
  );
  const item = (it: MatchItem, k: string) => (
    <Group key={k}>
      {it.frame && <Rect x={it.frame.x} y={it.frame.y} width={it.frame.width} height={it.frame.height} stroke="#6b7280" strokeWidth={1} cornerRadius={6} listening={false} />}
      <RichText lines={it.text.lines} x={it.text.x} y={it.text.y} width={it.text.width} rtl={rtl} />
      {dots && <Circle x={it.dot.x} y={it.dot.y} radius={MATCH_DOT} fill={INK} listening={false} />}
      {it.box && (
        <>
          <Rect x={it.box.x} y={it.box.y} width={it.box.width} height={it.box.height} stroke={keyMode ? keyColor : "#374151"} strokeWidth={1.2} cornerRadius={3} listening={false} />
          {keyMode && inBox(letters(it.i), it.box, keyColor)}
        </>
      )}
    </Group>
  );
  const A = L.answer;
  return (
    <>
      <Title box={L.title} width={b.layout.width} rtl={rtl} />
      {L.left.map((it) => item(it, `l${it.i}`))}
      {L.right.map((it) => item(it, `r${it.i}`))}
      {keyMode &&
        dots &&
        L.links.map(([l, r], k) => {
          const a = L.left.find((x) => x.i === l);
          const z = L.right.find((x) => x.i === r);
          return a && z ? <Line key={`k${k}`} points={[a.dot.x, a.dot.y, z.dot.x, z.dot.y]} stroke={keyColor} strokeWidth={1.8} lineCap="round" listening={false} /> : null;
        })}
      {A.table && (
        <Group listening={false}>
          {A.table.heads.map((h, k) => (
            <Group key={`h${k}`}>
              <Rect x={h.x} y={h.y} width={h.width} height={h.height} stroke={INK} strokeWidth={1} fill="#f3f4f6" />
              {inBox(h.label, h, INK)}
            </Group>
          ))}
          {A.table.cells.map((c, k) => (
            <Group key={`c${k}`}>
              <Rect x={c.x} y={c.y} width={c.width} height={c.height} stroke={INK} strokeWidth={1} />
              {keyMode && inBox(letters(c.l), c, keyColor)}
            </Group>
          ))}
        </Group>
      )}
      {A.grid && (
        <Group listening={false}>
          {A.grid.cols.map((c, k) => (
            <Group key={`gc${k}`}>
              <Rect x={c.x} y={c.y} width={c.width} height={c.height} stroke={INK} strokeWidth={1} fill="#f3f4f6" />
              {inBox(c.label, c, INK)}
            </Group>
          ))}
          {A.grid.rows.map((r, k) => (
            <Group key={`gr${k}`}>
              <Rect x={r.x} y={r.y} width={r.width} height={r.height} stroke={INK} strokeWidth={1} fill="#f3f4f6" />
              {inBox(r.label, r, INK)}
              {A.grid!.cols.map((c, j) => {
                const on = L.links.some(([l, x]) => l === r.l && x === c.r);
                return (
                  <Group key={j}>
                    <Rect x={c.x} y={r.y} width={c.width} height={r.height} stroke={INK} strokeWidth={1} />
                    {keyMode && on && <Cross x={c.x + c.width / 2} y={r.y + r.height / 2} r={6} color={keyColor} />}
                  </Group>
                );
              })}
            </Group>
          ))}
        </Group>
      )}
      {A.line?.map((p, k) => (
        <Group key={`p${k}`} listening={false}>
          <OneLine text={p.label.text} x={p.label.x} y={p.label.y + (body.line - body.font.size) / 2} width={p.label.width} size={body.font.size} family={body.font.family} color={body.font.color} rtl={rtl} align="center" />
          <Line points={[p.blank.x, p.blank.y + body.line - 5, p.blank.x + p.blank.width, p.blank.y + body.line - 5]} stroke={INK} strokeWidth={1.2} dash={[0.5, 3]} lineCap="round" />
          {keyMode && inBox(letters(p.blank.l), { ...p.blank, y: p.blank.y - 3 }, keyColor)}
        </Group>
      ))}
    </>
  );
}

// Each item with the place its rank is written (a box before or after it, a circle, brackets, a dotted line, a cell under it), or lettered
// with a chain of boxes for the letters; a sentence's words between slashes or on tiles. The correction sheet writes the ranks / letters /
// sentence in the answer colour.
export function OrderView({ b, n, meta, mode }: ViewProps<OrderBlock>) {
  const L = layoutOrder(b, n, meta);
  const { rtl, keyColor, body, answer } = L.F;
  const keyMode = mode === "key";
  const look = L.look;
  const stroke = keyMode ? keyColor : "#374151";
  // a word written in the middle of a box
  const inBox = (text: string, r: { x: number; y: number; width: number; height: number }, color: string, bold = true) => (
    <OneLine text={text} x={r.x} y={r.y + (r.height - body.font.size) / 2 + 1} width={r.width} size={body.font.size} family={body.font.family} bold={bold} color={color} rtl={false} align="center" />
  );
  return (
    <>
      <Title box={L.title} width={b.layout.width} rtl={rtl} />
      {L.sentence && (
        <>
          {L.sentence.words && <RichText lines={L.sentence.words.lines} x={PAD} y={L.sentence.words.y} width={b.layout.width - PAD * 2} rtl={rtl} />}
          {L.tiles?.map((t, k) => (
            <Group key={k}>
              <Rect x={t.x} y={t.y} width={t.width} height={t.height} stroke="#6b7280" strokeWidth={1} cornerRadius={6} fill="#f9fafb" listening={false} />
              <RichText lines={t.text.lines} x={t.text.x} y={t.text.y} width={t.text.width} rtl={rtl} align="center" />
            </Group>
          ))}
          <Answer area={L.sentence.area} keyMode={keyMode} rtl={rtl} spec={answer} />
        </>
      )}
      {L.rows.map((r, k) => {
        const m = r.mark;
        const cy = m.y + m.height / 2;
        let mark: ReactNode = null;
        if (look === "box" || look === "boxEnd") mark = <Rect x={m.x} y={m.y} width={m.width} height={m.height} stroke={stroke} strokeWidth={1.2} cornerRadius={3} listening={false} />;
        else if (look === "circle") mark = <Circle x={m.x + m.width / 2} y={cy} radius={m.height / 2} stroke={stroke} strokeWidth={1.2} listening={false} />;
        else if (look === "brackets")
          mark = (
            <Shape
              stroke={INK}
              strokeWidth={1.2}
              listening={false}
              sceneFunc={(ctx, shape) => {
                const h = m.height / 2 - 1;
                ctx.beginPath();
                ctx.moveTo(m.x + 6, cy - h);
                ctx.quadraticCurveTo(m.x, cy, m.x + 6, cy + h);
                ctx.moveTo(m.x + m.width - 6, cy - h);
                ctx.quadraticCurveTo(m.x + m.width, cy, m.x + m.width - 6, cy + h);
                ctx.strokeShape(shape);
              }}
            />
          );
        else if (look === "dots") {
          // (on the line of the words, the rank written just above it)
          const ly = cy + body.font.size * 0.38 + 3;
          mark = <Line points={[m.x, ly, m.x + m.width, ly]} stroke={INK} strokeWidth={1.2} dash={[0.5, 3]} lineCap="round" listening={false} />;
        }
        else if (look === "table")
          mark = (
            <>
              {r.frame && <Rect x={r.frame.x} y={r.frame.y} width={r.frame.width} height={r.frame.height} stroke={INK} strokeWidth={1} listening={false} />}
              <Rect x={m.x} y={m.y} width={m.width} height={m.height} stroke={INK} strokeWidth={1} listening={false} />
            </>
          );
        return (
          <Group key={k}>
            {mark}
            {r.leader && <Line points={[r.leader.x1, r.leader.y, r.leader.x2, r.leader.y]} stroke="#9ca3af" strokeWidth={1} dash={[1.5, 3]} lineCap="round" listening={false} />}
            {r.label ? inBox(r.label, m, body.font.color) : keyMode && inBox(String(r.item + 1), look === "dots" ? { ...m, y: m.y - 3 } : m, keyColor)}
            <RichText lines={r.text.lines} x={r.text.x} y={r.text.y} width={r.text.width} rtl={rtl} align={r.align} />
          </Group>
        );
      })}
      {L.chain && (
        <Group listening={false}>
          {L.chain.boxes.map((c, k) => (
            <Group key={k}>
              <Rect x={c.x} y={c.y} width={c.width} height={c.height} stroke={stroke} strokeWidth={1.2} cornerRadius={3} />
              {keyMode && inBox(c.key, c, keyColor)}
            </Group>
          ))}
          {L.chain.arrows.map((a, k) => (
            <Arrow key={`a${k}`} points={[a.x1, a.y, a.x2, a.y]} stroke={INK} fill={INK} strokeWidth={1.2} pointerLength={5} pointerWidth={5} />
          ))}
        </Group>
      )}
    </>
  );
}

// The box of words (or the numbered list), then in the question's look: a table with a column per category, a box per category, a table
// of ticks, a line under each category for the numbers of its words, lines from each word to its category, or a line after each word for
// its category. The correction sheet fills them in the answer colour.
export function ClassifyView({ b, n, meta, mode }: ViewProps<ClassifyBlock>) {
  const L = layoutClassify(b, n, meta);
  const { rtl, keyColor, answer } = L.F;
  const keyMode = mode === "key";
  const x0 = PAD;
  const W = b.layout.width - PAD * 2;
  const write = (text: string, x: number, y: number, width: number, align: "center" | undefined = "center") => (
    <OneLine text={text} x={x} y={y} width={width} size={answer.font.size} family={answer.font.family} color={keyColor} rtl={rtl} align={align} />
  );
  const heads = L.heads.map((h, c) => <RichText key={`h${c}`} lines={h.lines} x={h.x} y={h.y} width={h.width} rtl={rtl} align={L.headAlign} />);
  const T = L.table;
  const B = L.boxes;
  const K = L.tick;
  return (
    <>
      <Title box={L.title} width={b.layout.width} rtl={rtl} />
      {L.bank && <WordBankView bank={L.bank} rtl={rtl} />}
      {T && (
        <Group listening={false}>
          <Rect x={x0} y={T.y} width={W} height={T.headH} fill="#f3f4f6" />
          {L.heads.map((h, c) => (
            <RichText key={c} lines={h.lines} x={h.x} y={T.y + (T.headH - h.height) / 2} width={h.width} rtl={rtl} align="center" />
          ))}
          <Line points={[x0, T.y + T.headH, x0 + W, T.y + T.headH]} stroke={INK} strokeWidth={1} />
          {Array.from({ length: T.rowCount - 1 }, (_, r) => {
            const ly = T.y + T.headH + (r + 1) * T.rowH;
            return <Line key={r} points={[x0, ly, x0 + W, ly]} stroke="#d1d5db" strokeWidth={1} />;
          })}
          {T.colX.map((cx, c) => cx > x0 + 0.5 && <Line key={`c${c}`} points={[cx, T.y, cx, T.y + T.height]} stroke={INK} strokeWidth={1} />)}
          <Rect x={x0} y={T.y} width={W} height={T.height} stroke={INK} strokeWidth={1.2} />
          {keyMode &&
            b.groups.flatMap((g, c) => g.items.map((item, r) => <Group key={`${c}-${r}`}>{write(plainText(item), T.colX[c] + 6, T.y + T.headH + r * T.rowH + (T.rowH - answer.font.size) / 2, T.colW - 12)}</Group>))}
        </Group>
      )}
      {B && (
        <Group listening={false}>
          {B.list.map((x, c) => (
            <Group key={c}>
              <Rect x={x.x} y={x.y} width={x.width} height={x.headH} fill="#f3f4f6" cornerRadius={[8, 8, 0, 0]} />
              <Line points={[x.x, x.y + x.headH, x.x + x.width, x.y + x.headH]} stroke="#6b7280" strokeWidth={1} />
              {Array.from({ length: B.rowCount }, (_, r) => {
                const ly = x.y + x.headH + (r + 1) * B.rowH - 2;
                return <Line key={r} points={[x.x + 10, ly, x.x + x.width - 10, ly]} stroke="#9ca3af" strokeWidth={1} dash={[1, 3]} lineCap="round" />;
              })}
              <Rect x={x.x} y={x.y} width={x.width} height={x.height} stroke="#6b7280" strokeWidth={1.2} cornerRadius={8} />
              {keyMode && b.groups[c]?.items.map((item, r) => <Group key={r}>{write(plainText(item), x.x + 10, x.y + x.headH + r * B.rowH + B.rowH - answer.font.size - 6, x.width - 20)}</Group>)}
            </Group>
          ))}
          {heads}
        </Group>
      )}
      {K && (
        <Group listening={false}>
          <Rect x={x0} y={K.y} width={W} height={K.headH} fill="#f3f4f6" />
          {heads}
          {K.rows.map((r, k) => (
            <Group key={k}>
              <RichText lines={r.text.lines} x={r.text.x} y={r.text.y} width={r.text.width} rtl={rtl} />
              <Line points={[x0, r.y, x0 + W, r.y]} stroke={k ? "#d1d5db" : INK} strokeWidth={1} />
              {keyMode && r.g >= 0 && <Cross x={K.colX[r.g] + K.colW / 2} y={r.y + r.height / 2} r={6} color={keyColor} />}
            </Group>
          ))}
          {K.colX.map((cx, c) => <Line key={`c${c}`} points={[cx, K.y, cx, K.y + K.height]} stroke={INK} strokeWidth={1} />)}
          <Line points={[K.wordX, K.y, K.wordX, K.y + K.height]} stroke={INK} strokeWidth={1} />
          <Rect x={x0} y={K.y} width={W} height={K.height} stroke={INK} strokeWidth={1.2} />
        </Group>
      )}
      {L.lines && (
        <Group listening={false}>
          {L.tiles?.map((t, c) => <Rect key={`t${c}`} x={t.x} y={t.y} width={t.width} height={t.height} stroke="#6b7280" strokeWidth={1} cornerRadius={6} fill="#f9fafb" />)}
          {L.look === "numbers" ? heads : L.tiles ? heads : null}
          {L.lines.map((r, k) => (
            <Group key={k}>
              {L.look === "write" && <RichText lines={r.text.lines} x={r.text.x} y={r.text.y} width={r.text.width} rtl={rtl} />}
              <Line points={[r.line.x, r.line.y, r.line.x + r.line.width, r.line.y]} stroke={INK} strokeWidth={1.2} dash={[0.5, 3]} lineCap="round" />
              {keyMode && write(L.look === "numbers" ? wordNumbers(b, r.g) : plainText(b.groups[r.g]?.name ?? ""), r.line.x + 4, r.line.y - answer.font.size - 3, r.line.width - 8, L.look === "numbers" ? undefined : "center")}
            </Group>
          ))}
        </Group>
      )}
      {L.link && (
        <Group listening={false}>
          {L.link.words.map((w, k) => (
            <Group key={k}>
              <RichText lines={w.text.lines} x={w.text.x} y={w.text.y} width={w.text.width} rtl={rtl} />
              <Circle x={w.dot.x} y={w.dot.y} radius={MATCH_DOT} fill={INK} />
            </Group>
          ))}
          {L.link.dots.map((d, c) => <Circle key={`d${c}`} x={d.x} y={d.y} radius={MATCH_DOT} fill={INK} />)}
          {heads}
          {keyMode && L.link.words.map((w, k) => L.link!.dots[w.g] && <Line key={`k${k}`} points={[w.dot.x, w.dot.y, L.link!.dots[w.g].x, L.link!.dots[w.g].y]} stroke={keyColor} strokeWidth={1.8} lineCap="round" />)}
        </Group>
      )}
    </>
  );
}
