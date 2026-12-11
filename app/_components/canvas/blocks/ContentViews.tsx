"use client";

import { Fragment } from "react";
import { Circle, Group, Image as KImage, Line, Path, Rect, Shape, Text } from "react-konva";
import { boxFillPath, boxLines } from "@/app/_lib/boxBorder";
import StudioShapes from "@/app/_components/shapes/StudioShapes";
import { isRtl } from "@/app/_lib/i18n";
import { TABLE_HEADER_FILL, layoutImageCaption, layoutTable, layoutText, layoutTextbox, tableFrame, type Decoration, type ListMarker, type ParagraphBox } from "@/app/_lib/blockLayout";
import { decorAccent, lighten, shade, type TitleAuto } from "@/app/_lib/headingDesigns";
import type { TableLine } from "@/app/_lib/table/model";
import { useImage } from "@/app/_lib/images";
import { svgUrl } from "@/app/_lib/library";
import { bandFill, isTitled, titledColor } from "@/app/_lib/titledBox";
import { plainText, serializeRich } from "@/app/_lib/richText";
import type { EquationBlock, ExamMeta, ImageBlock, TableBlock, TextBlock, TextboxBlock, ViewMode } from "@/app/_lib/types";
import { INK, RichText, tint } from "./shared";

// The shading and the border lines behind a paragraph (Home → Paragraph).
function ParagraphBackdrop({ box }: { box: ParagraphBox }) {
  const { x, y, width: w, height: h } = box;
  const sides = box.border ?? "";
  const color = box.borderColor ?? INK;
  return (
    <>
      {box.shading && <Rect x={x} y={y} width={w} height={h} fill={box.shading} listening={false} />}
      {sides.includes("t") && <Line points={[x, y + 0.5, x + w, y + 0.5]} stroke={color} strokeWidth={1} listening={false} />}
      {sides.includes("b") && <Line points={[x, y + h - 0.5, x + w, y + h - 0.5]} stroke={color} strokeWidth={1} listening={false} />}
      {sides.includes("l") && <Line points={[x + 0.5, y, x + 0.5, y + h]} stroke={color} strokeWidth={1} listening={false} />}
      {sides.includes("r") && <Line points={[x + w - 0.5, y, x + w - 0.5, y + h]} stroke={color} strokeWidth={1} listening={false} />}
    </>
  );
}

// The marker of a list item ("•", "1.", "أ-"), in the room kept before its text.
function Marker({ m, dy = 0, rtl }: { m: ListMarker; dy?: number; rtl: boolean }) {
  return <RichText lines={[m.line]} x={m.x} y={m.y + dy} width={m.width} rtl={rtl} align={rtl ? "right" : "left"} />;
}

// A leaf with a curl (the ornaments of a title), in a 24 × 16 box, its tip on the right.
const LEAF = "M10 8C13 2.5 19.5 2.5 24 8C19.5 13.5 13 13.5 10 8ZM9 9C7 13 3.5 14 1 12.5C3 11.5 6 10.3 9 9Z";
const CURL = "M10 8C6.5 8 3.5 5.5 4.2 3.2C4.9 1.2 7.8 1.6 7.4 3.8";

// An ornament of a title: its tip towards the words (`towardsRight`).
function Ornament({ x, y, width, height, towardsRight, color }: { x: number; y: number; width: number; height: number; towardsRight: boolean; color: string }) {
  const sx = (towardsRight ? 1 : -1) * (width / 24);
  const props = { x: towardsRight ? x : x + width, y, scaleX: sx, scaleY: height / 16, listening: false };
  return (
    <>
      <Path data={LEAF} fill={color} {...props} />
      <Path data={CURL} stroke={color} strokeWidth={1.3} strokeScaleEnabled={false} lineCap="round" {...props} />
    </>
  );
}

// The drawings of the Task title templates (headingDesigns.ts): a number box, an arrow, a scroll, a target, ornaments, a button, a
// thin line. `font`: the family the number of the box is written in.
function TitleDesign({ d, accent, font }: { d: Decoration; accent: string; font: string }) {
  const dark = shade(accent, 0.55);
  switch (d.kind) {
    case "numbox":
      return (
        <>
          <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={lighten(accent, 0.84)} listening={false} />
          {d.box && (
            <>
              <Rect x={d.box.x} y={d.box.y} width={d.box.width} height={d.box.height} fill={accent} listening={false} />
              <Text x={d.box.x} y={d.box.y} width={d.box.width} height={d.box.height} text={d.box.text ?? ""} align="center" verticalAlign="middle" fontFamily={font} fontStyle="bold" fontSize={Math.round(d.box.height * 0.5)} fill="#ffffff" listening={false} />
            </>
          )}
        </>
      );
    case "arrow": {
      const { x, y, width: w, height: h } = d;
      // (pointing at the words: to the right in French, to the left in Arabic)
      const pts = d.rtl ? [x + w, y, x, y + h / 2, x + w, y + h] : [x, y, x + w, y + h / 2, x, y + h];
      return <Line points={pts} closed fill={accent} listening={false} />;
    }
    case "target": {
      const r = d.width / 2;
      return (
        <>
          <Circle x={d.x + r} y={d.y + r} radius={r - 0.9} stroke={accent} strokeWidth={1.6} listening={false} />
          <Circle x={d.x + r} y={d.y + r} radius={r * 0.42} fill={accent} listening={false} />
        </>
      );
    }
    case "ornament":
      return (
        <>
          <Ornament x={d.x} y={d.y} width={d.width} height={d.height} towardsRight={!d.rtl} color={accent} />
          {d.box && <Ornament x={d.box.x} y={d.box.y} width={d.box.width} height={d.box.height} towardsRight={!!d.rtl} color={accent} />}
        </>
      );
    case "scroll": {
      const { x, y, width: w, height: h } = d;
      return (
        <>
          {d.box && d.box.width > 12 && <Line points={[d.box.x, d.box.y, d.box.x + d.box.width, d.box.y]} stroke={dark} strokeWidth={1.5} listening={false} />}
          <Rect
            x={x + 6}
            y={y}
            width={w - 12}
            height={h}
            stroke={dark}
            strokeWidth={1.5}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: w - 12, y: 0 }}
            fillLinearGradientColorStops={[0, lighten(accent, 0.45), 1, lighten(accent, 0.8)]}
            listening={false}
          />
          {/* the two rolled ends: up on one side, down on the other */}
          <Rect x={x + w - 13} y={y - 5} width={10} height={h + 5} cornerRadius={5} fill={lighten(accent, 0.6)} stroke={dark} strokeWidth={1.5} listening={false} />
          <Circle x={x + w - 8} y={y - 1.5} radius={2.6} stroke={dark} strokeWidth={1.2} listening={false} />
          <Rect x={x + 3} y={y} width={10} height={h + 5} cornerRadius={5} fill={lighten(accent, 0.35)} stroke={dark} strokeWidth={1.5} listening={false} />
          <Circle x={x + 8} y={y + h + 1.5} radius={2.6} stroke={dark} strokeWidth={1.2} listening={false} />
        </>
      );
    }
    case "button":
      return <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={accent} stroke={shade(accent, 0.3)} strokeWidth={1} cornerRadius={6} shadowColor="#000000" shadowOpacity={0.18} shadowBlur={2} shadowOffsetY={1} listening={false} />;
    case "thinline":
      return <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={accent} listening={false} />;
    default:
      return null;
  }
}

// `auto`: what a Task title shows by itself (the number of its box, its points), from the exam.
export function TextView({ b, meta, auto }: { b: TextBlock; meta: ExamMeta; auto?: TitleAuto }) {
  const L = layoutText(b, meta, auto);
  const rtl = L.rtl;
  const accent = decorAccent(b);
  const d = L.deco;
  return (
    <>
      {L.box && <ParagraphBackdrop box={L.box} />}
      {d && <TitleDesign d={d} accent={accent} font={L.spec.font.family} />}
      {d?.kind === "underline" && <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={accent} cornerRadius={2} listening={false} />}
      {d?.kind === "bar" && <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={accent} cornerRadius={2} listening={false} />}
      {d?.kind === "band" && <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={accent} cornerRadius={6} listening={false} />}
      {d?.kind === "pill" && <Rect x={d.x} y={d.y} width={d.width} height={d.height} fill={accent} cornerRadius={d.height / 2} listening={false} />}
      {d?.kind === "boxed" && (
        <Rect x={d.x + 0.75} y={d.y + 0.75} width={d.width - 1.5} height={d.height - 1.5} fill={tint(accent)} stroke={accent} strokeWidth={1.5} cornerRadius={6} listening={false} />
      )}
      {d?.kind === "rule" &&
        (L.align === "center" ? (
          // Centered title: a line on each side of the text.
          <>
            <Line points={[d.x, d.y, (b.layout.width - d.height) / 2 - 12, d.y]} stroke={accent} strokeWidth={1.5} listening={false} />
            <Line points={[(b.layout.width + d.height) / 2 + 12, d.y, d.x + d.width, d.y]} stroke={accent} strokeWidth={1.5} listening={false} />
          </>
        ) : (
          d.width > 0 && <Line points={[d.x, d.y, d.x + d.width, d.y]} stroke={accent} strokeWidth={1.5} listening={false} />
        ))}
      {L.markers.map((m, k) => (
        <Marker key={k} m={m} rtl={rtl} />
      ))}
      <RichText lines={L.text.lines} x={L.x} y={L.text.y} width={L.width} rtl={rtl} align={L.align} />
    </>
  );
}

// A text box: its paragraphs wrapped inside it (each with its alignment), on its fill color and inside its
// border (both printed). On screen the box shows as a light dashed frame, and an empty one shows a grey
// hint (neither is printed).
// While it is typed in (`frameOnly`), the editor over it shows the words: only the fill and the border are drawn here, under
// it (the editor is see-through, so shapes and images over the box stay in sight).
// A titled box (titledBox.ts) has its first paragraph on a band, a light shade of its colour, with a line under it.
export function TextboxView({ b, meta, interactive, frameOnly }: { b: TextboxBlock; meta: ExamMeta; interactive: boolean; frameOnly?: boolean }) {
  const titled = isTitled(b);
  const ar = meta.lang === "ar";
  const grey = (text: string) => serializeRich([{ text, style: { color: "#9ca3af" } }]);
  const hint = !interactive || plainText(b.text).trim() ? undefined : titled ? [grey(ar ? "اكتب السؤال هنا…" : "Tapez la question ici…"), grey(ar ? "اكتب السياق هنا…" : "Tapez le contexte ici…")] : grey(ar ? "اكتب هنا…" : "Tapez ici…");
  const L = layoutTextbox(b, meta, hint);
  const fill = boxFillPath(b, b.layout.width, L.height);
  return (
    <>
      {b.background && <Path data={fill} fill={b.background} listening={false} />}
      {titled && L.band !== undefined && (
        <>
          <Group clip={{ x: -2, y: -2, width: b.layout.width + 4, height: L.band + 2 }} listening={false}>
            <Path data={fill} fill={bandFill(b)} />
          </Group>
          <Line points={[0, L.band, b.layout.width, L.band]} stroke={titledColor(b)} strokeWidth={b.borderWidth ?? 1} listening={false} />
        </>
      )}
      {b.border ? (
        boxLines(b, b.layout.width, L.height).map((l, i) => (
          <Path
            key={i}
            data={l.d}
            fill={l.fill ? b.border : undefined}
            stroke={l.w ? b.border : undefined}
            strokeWidth={l.w}
            dash={l.dash}
            lineCap={l.round ? "round" : "butt"}
            opacity={l.o ?? 1}
            listening={false}
          />
        ))
      ) : (
        interactive && <Path data={boxFillPath(b, b.layout.width, L.height)} stroke="#cbd5e1" strokeWidth={1} dash={[4, 3]} listening={false} />
      )}
      {!frameOnly && L.paragraphs.map((p, k) => p.slot ? null : (
        <Fragment key={k}>
          {p.box && <ParagraphBackdrop box={{ ...p.box, y: L.y + p.box.y }} />}
          {p.marker && <Marker m={p.marker} dy={L.y} rtl={p.rtl} />}
          <RichText lines={p.lines} x={p.x} y={L.y + p.y} width={p.width} rtl={p.rtl} align={p.align} />
        </Fragment>
      ))}
    </>
  );
}

// A line of a table with a look of its own: thicker, dashed, dotted, or two thin lines side by side
function StyledLine({ pts, look, color }: { pts: [number, number, number, number]; look: TableLine; color: string }) {
  const w = look.w ?? 1;
  const stroke = look.color ?? color;
  if (look.dash === "double") {
    const [x1, y1, x2, y2] = pts;
    const d = Math.max(1.5, w * 1.5);
    const o = y1 === y2 ? [0, d] : [d, 0];
    return (
      <>
        <Line points={[x1 - o[0], y1 - o[1], x2 - o[0], y2 - o[1]]} stroke={stroke} strokeWidth={Math.max(0.6, w / 2)} />
        <Line points={[x1 + o[0], y1 + o[1], x2 + o[0], y2 + o[1]]} stroke={stroke} strokeWidth={Math.max(0.6, w / 2)} />
      </>
    );
  }
  const dash = look.dash === "dashed" ? [5 * w, 3 * w] : look.dash === "dotted" ? [0.01, 2.5 * w] : undefined;
  return <Line points={pts} stroke={stroke} strokeWidth={w} dash={dash} lineCap={look.dash === "dotted" ? "round" : "butt"} />;
}

const VERSE_GHOST = ["صدر البيت", "عجز البيت"];

function TableBody({ b, meta, hideCell, ghost }: { b: TableBlock; meta: ExamMeta; hideCell?: { r: number; c: number }; ghost?: boolean }) {
  const hidden = (r: number, c: number) => hideCell?.r === r && hideCell?.c === c;
  // In Arabic the first column is on the right.
  const L = layoutTable(b, meta);
  const rtl = L.F.rtl;
  const w = b.layout.width;

  // A table with merged cells, cell looks, borders, banding or formulas: fills, then the text, then every line in one stroke.
  if (L.ext) {
    const lines = L.lines;
    return (
      <Group listening={false}>
        {L.cellBoxes.map((cell) => cell.fill && <Rect key={`f${cell.r}-${cell.c}`} x={cell.x} y={cell.y} width={cell.w} height={cell.h} fill={cell.fill} />)}
        {L.cellBoxes.map((cell) => !hidden(cell.r, cell.c) && cell.rot && (
          // sideways: the text laid out in the cell turned (from the bottom-left corner for 270, the top-right one for 90)
          <Group key={`t${cell.r}-${cell.c}`} x={cell.rot === 270 ? cell.x : cell.x + cell.w} y={cell.rot === 270 ? cell.y + cell.h : cell.y} rotation={cell.rot === 270 ? -90 : 90}>
            <RichText lines={cell.text.lines} x={6} y={cell.textY} width={cell.h - 12} rtl={rtl} align={cell.align} />
          </Group>
        ))}
        {ghost && b.verse && L.cellBoxes.map((cell) => !hidden(cell.r, cell.c) && !plainText(b.cells[cell.r]?.[cell.c] ?? "") && (
          // (an empty hemistich: a light example, on screen only)
          <Text key={`g${cell.r}-${cell.c}`} text={VERSE_GHOST[cell.c % 2]} x={cell.x + 6} y={cell.textY} width={cell.w - 12} align="center" fontFamily={cell.spec.font.family} fontSize={cell.spec.font.size} lineHeight={cell.spec.line / cell.spec.font.size} fill="#b8bcc4" listening={false} />
        ))}
        {L.cellBoxes.map((cell) => !hidden(cell.r, cell.c) && !cell.rot && (
          <RichText key={`t${cell.r}-${cell.c}`} lines={cell.text.lines} x={cell.x + 6} y={cell.textY} width={cell.w - 12} rtl={rtl} align={cell.align} />
        ))}
        {lines.length > 0 && (
          <Shape
            stroke={b.borderColor ?? INK}
            strokeWidth={1}
            sceneFunc={(ctx, shape) => {
              ctx.beginPath();
              for (const [x1, y1, x2, y2] of lines) {
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
              }
              ctx.strokeShape(shape);
            }}
          />
        )}
        {L.styled.map(({ pts, look }, i) => <StyledLine key={`l${i}`} pts={pts} look={look} color={b.borderColor ?? INK} />)}
      </Group>
    );
  }

  return (
    <Group listening={false}>
      {b.header && L.rows[0] && <Rect width={w} height={L.rows[0].height} fill={TABLE_HEADER_FILL} />}
      {L.rows.map((row, r) => (
        <Group key={r}>
          {r > 0 && <Line points={[0, row.y, w, row.y]} stroke={INK} strokeWidth={1} />}
          {row.cells.map((cell, c) => !hidden(r, c) && (
            <RichText
              key={c}
              lines={cell.lines}
              x={L.colX[c] + 6}
              y={row.y + (row.height - cell.height) / 2}
              width={L.colW[c] - 12}
              rtl={rtl}
              align={row.bold ? "center" : undefined}
            />
          ))}
        </Group>
      ))}
      {/* A line on the left edge of every column, except at the table's own edge */}
      {L.colX.map((x, c) => x > 0.5 && <Line key={c} points={[x, 0, x, L.height]} stroke={INK} strokeWidth={1} />)}
      <Rect width={w} height={L.height} stroke={INK} strokeWidth={1.2} />
    </Group>
  );
}

// The shapes and pictures over a table (the block is what is selected on the page, not them).
const noop = () => {};
const TableShapes = ({ b }: { b: TableBlock }) => (b.shapes?.length ? <StudioShapes shapes={b.shapes} selectedId={null} interactive={false} scale={1} onSelect={noop} onChange={noop} /> : null);

// A table: its cells and lines, then the shapes and pictures over it. A fixed one (with shapes or pictures) is laid out at the width they
// were put in and drawn scaled to the block's width, like a picture (see tableFrame).
export function TableView({ b, meta, hideCell, ghost }: { b: TableBlock; meta: ExamMeta; hideCell?: { r: number; c: number }; ghost?: boolean }) {
  const { block, k } = tableFrame(b);
  return (
    <Group listening={false} scaleX={k} scaleY={k}>
      <TableBody b={block} meta={meta} hideCell={hideCell} ghost={ghost} />
      <TableShapes b={block} />
    </Group>
  );
}

// Shows a picture; a light placeholder while it loads.
// `flip`: mirrored, its right side on the left.
function Picture({ src, width, height, flip }: { src: string; width: number; height: number; flip?: boolean }) {
  const img = useImage(src);
  if (!img) return <Rect width={width} height={height} fill="#f4f4f5" cornerRadius={4} listening={false} />;
  return <KImage image={img} width={width} height={height} {...(flip ? { x: width, scaleX: -1 } : {})} listening={false} />;
}

export function EquationView({ b }: { b: EquationBlock }) {
  if (!b.svg) return <Rect width={b.layout.width} height={b.layout.height} fill="#f4f4f5" cornerRadius={4} listening={false} />;
  return <Picture src={svgUrl(b.svg)} width={b.layout.width} height={b.layout.height} />;
}

// A picture, and its caption under it (a chart that is blank for the students shows the whole chart on the correction sheet).
export function ImageView({ b, meta, mode }: { b: ImageBlock; meta: ExamMeta; mode?: ViewMode }) {
  const caption = layoutImageCaption(b, meta);
  return (
    <>
      <Picture src={mode === "key" && b.srcAnswer ? b.srcAnswer : b.src} width={b.layout.width} height={b.layout.height} flip={b.flip} />
      {caption && <RichText lines={caption.lines} x={caption.x} y={caption.y} width={caption.width} rtl={isRtl(meta.lang)} align={caption.align} />}
    </>
  );
}
