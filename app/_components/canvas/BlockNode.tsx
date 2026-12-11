"use client";

import type Konva from "konva";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Group, Rect } from "react-konva";
import { blockMeta } from "@/app/_lib/blockLayout";
import { withHints } from "@/app/_lib/blocks";
import { clickTargets, editRegions, type EditField } from "@/app/_lib/editRegions";
import { scaleOf, unscaled } from "@/app/_lib/scale";
import { isFixedTable } from "@/app/_lib/table";
import type { TitleAuto } from "@/app/_lib/headingDesigns";
import type { Block, ExamMeta, ViewMode } from "@/app/_lib/types";
import type { BlockPatch } from "@/app/_lib/useExam";
import { EquationView, ImageView, TableView, TextboxView, TextView } from "./blocks/ContentViews";
import { GraphExplorer } from "./blocks/GraphExplorer";
import { GraphView } from "./blocks/GraphView";
import { ShapeView } from "./blocks/ShapeView";
import { DividerView } from "./blocks/DividerView";
import { HeaderNode } from "./blocks/headerParts";
import { ClassifyView, MatchView, OrderView } from "./blocks/MoreQuestionViews";
import { BlankView, McqView, OpenView, QuestionFrame, TrueFalseView } from "./blocks/QuestionViews";
import { MarkView, RuleView, type SheetInfo } from "./blocks/SheetViews";
import { TableHandles } from "./blocks/TableHandles";
import { MatchLinks } from "./blocks/MatchLinks";
import { setTableSel, tableSelOf } from "../table/tableSelStore";
import { cellSel } from "../table/tableSel";

export interface ResizeResult {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number; // (a text box that was turned with its handle)
}

interface Props {
  block: Block;
  x: number; // position on the canvas
  y: number;
  height: number;
  number: number;
  meta: ExamMeta;
  mode: ViewMode;
  totalPoints: number; // for the header score
  auto?: TitleAuto; // a Task title: its number and its points (titleAutos)
  sheet?: SheetInfo; // on a correction sheet: what its stickers and lines need (sheet/marks.ts)
  zoom: number;
  selected: boolean;
  grouped?: boolean; // one of several blocks selected together: outlined
  interactive: boolean; // false when exporting
  textTool: boolean; // "T" tool: one click starts typing
  drawing: boolean; // a box is being drawn on the page (text box tool): blocks ignore the mouse
  typing?: boolean; // a text box being typed in: its editor shows the words, the page only its fill and border
  typingCell?: { r: number; c: number }; // a table cell being typed in: its editor shows its words
  erasable?: boolean; // the eraser is in hand and this block is a drawing or a shape: what it draws (not its box) catches the eraser
  // Blocks over each other: the selected block takes the clicks even where another one is drawn over it. It is then put on top
  // of the others but not seen ("ghost"), while a copy that ignores the mouse ("passive") draws it in its place in the stack.
  ghost?: boolean;
  passive?: boolean;
  hovered?: boolean; // (passive copy) the mouse is over its ghost
  onHover?: (hover: boolean) => void; // (ghost) tells its passive copy
  // A click on the block (alt: Alt held, pick the block under it; shift: Shift held, add it to the selection or take it out).
  // Returns false when another block was picked instead.
  onSelect: (alt?: boolean, shift?: boolean) => boolean;
  onDragStart: () => void;
  onDragMove: (x: number, y: number) => { x: number; y: number };
  onDragEnd: (x: number, y: number) => void;
  onResize: (r: ResizeResult) => void;
  onResizing?: (r: ResizeResult | null) => void; // where the block is while its handles are dragged (null = done)
  onEdit: (field: EditField | null) => void; // null = block without text (equation, image...)
  onPatch: (patch: BlockPatch) => void;
}

// What to draw inside the block.
function Content({ block: real, number, meta, mode, interactive, selected, totalPoints, typing, typingCell, sheet, auto }: Pick<Props, "block" | "number" | "meta" | "mode" | "interactive" | "selected" | "totalPoints" | "typing" | "typingCell" | "sheet" | "auto">) {
  // On screen, empty question texts show a light example (and the selected open question its statement); export draws the real
  // (empty) text.
  const block = interactive ? withHints(real, meta.lang, { statement: selected }) : real;
  // (a question with the Titled box style: its band and frame under it)
  const framed = (view: React.ReactNode) =>
    "boxStyle" in block && block.boxStyle === "titled" ? (
      <>
        <QuestionFrame b={block} n={number} meta={meta} />
        {view}
      </>
    ) : (
      view
    );
  switch (block.type) {
    case "mcq":
      return framed(<McqView b={block} n={number} meta={meta} mode={mode} />);
    case "truefalse":
      return framed(<TrueFalseView b={block} n={number} meta={meta} mode={mode} />);
    case "blank":
      return framed(<BlankView b={block} n={number} meta={meta} mode={mode} />);
    case "open":
      return framed(<OpenView b={block} n={number} meta={meta} mode={mode} />);
    case "match":
      return framed(<MatchView b={block} n={number} meta={meta} mode={mode} />);
    case "order":
      return framed(<OrderView b={block} n={number} meta={meta} mode={mode} />);
    case "classify":
      return framed(<ClassifyView b={block} n={number} meta={meta} mode={mode} />);
    case "text":
      return <TextView b={block} meta={meta} auto={auto} />;
    case "textbox":
      return <TextboxView b={block} meta={meta} interactive={interactive} frameOnly={typing} />;
    case "table":
      return <TableView b={block} meta={meta} hideCell={typingCell} ghost={interactive} />;
    case "equation":
      // An empty equation is only a hint on screen: it is not printed.
      return interactive || block.latex.trim() ? <EquationView b={block} /> : null;
    case "image":
      return <ImageView b={block} meta={meta} mode={mode} />;
    case "graph":
      return <GraphView b={block} />;
    case "shape":
      // (its text being typed on the page: the editor over it shows the words)
      return <ShapeView b={typing ? { ...block, text: "" } : block} />;
    case "divider":
      return <DividerView b={block} />;
    case "mark":
      return <MarkView b={block} meta={meta} info={sheet} interactive={interactive} />;
    case "rule":
      return <RuleView b={block} info={sheet} interactive={interactive} />;
    case "header":
      return <HeaderNode b={block} meta={meta} mode={mode} totalPoints={totalPoints} />;
  }
}

const setCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursor: string) => {
  const stage = e.target.getStage();
  if (stage) stage.container().style.cursor = cursor;
};

// One block on the canvas: handles select, hover, drag and resize. Draws its content inside.
export default function BlockNode(props: Props) {
  const { block, x, y, height, selected, interactive, textTool, drawing, onSelect, onDragMove, onDragEnd, onResize, onEdit } = props;
  // A block drawn shrunk (scale.ts: a page of the exam on a correction sheet): what it draws is laid out at its own size, in a group shrunk as much
  const k = scaleOf(block);
  const inner = unscaled(block);
  // (a block written the other way round than the exam is drawn in its own language)
  const meta = blockMeta(block, props.meta);
  const [hoverHere, setHoverHere] = useState(false);
  const hover = props.passive ? !!props.hovered : hoverHere;
  // (Konva may tell a block the mouse is over it before React has finished putting it on the page: a block just added or selected
  // under the mouse. It is not hovered yet then; the next move of the mouse says so.)
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const setHover = (h: boolean) => {
    if (!mounted.current) return;
    setHoverHere(h);
    props.onHover?.(h);
  };
  // Was the block already selected when the mouse went down? Then one click on a text types in it.
  const wasSelected = useRef(false);
  // The click picked another block (Alt+click on blocks over each other): this one neither moves nor types.
  const passedOn = useRef(false);
  const width = block.layout.width;
  // (a page header draws its own room, cut to the page border: a white box under it could hide the border's corners)
  const media = block.type === "image" || block.type === "equation" || block.type === "shape" || block.type === "divider" || block.type === "mark" || block.type === "rule" || (block.type === "header" && !!block.inset);
  const moveCursor = textTool ? "text" : "move";
  const groupRef = useRef<Konva.Group>(null);

  // A graph double-clicked is looked around in: dragging moves its window and the wheel zooms (GraphExplorer), instead of moving the
  // block. Double-click again, Esc, or selecting something else ends it.
  const [exploring, setExploring] = useState(false);
  const [wasPicked, setWasPicked] = useState(selected);
  if (wasPicked !== selected) {
    setWasPicked(selected);
    if (!selected) setExploring(false);
  }
  const explore = exploring && selected && interactive && !textTool && block.type === "graph";
  useEffect(() => {
    if (!explore) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExploring(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [explore]);

  // After a drag or a resize, the node is put back where the exam says the block is. React only moves it when x/y change, and
  // a drop that lands where the block already was (pushed back, kept in its page…) changes nothing: the node would stay where
  // the mouse left it, and the page would show the block somewhere the exam (and so the PDF) does not have it.
  const [settled, setSettled] = useState(0);
  useLayoutEffect(() => {
    if (!settled) return;
    const node = groupRef.current;
    if (node && !node.isDragging() && (node.x() !== x || node.y() !== y)) node.position({ x, y });
  }, [settled, x, y]);

  // Resizing scales the group; turn that scale into a real width/height. The drawn height is what was
  // scaled (a text box can be taller than it was made, to fit its text).
  const handleTransformEnd = (e: Konva.KonvaEventObject<Event>) => {
    const node = e.target;
    const sx = node.scaleX();
    const sy = node.scaleY();
    node.scale({ x: 1, y: 1 });
    props.onResizing?.(null);
    onResize({ x: node.x(), y: node.y(), width: width * sx, height: height * sy, ...(block.type === "textbox" ? { rotation: node.rotation() } : {}) });
    setSettled((n) => n + 1);
  };

  return (
    <Group
      ref={groupRef}
      id={props.passive ? undefined : block.id}
      x={x}
      y={y}
      rotation={block.type === "textbox" ? (block.layout.rotation ?? 0) : 0}
      opacity={props.ghost ? 0 : 1}
      draggable={interactive && !textTool && !drawing && !props.passive && !explore}
      listening={interactive && (!drawing || !!props.erasable) && !props.passive}
      onMouseDown={(e) => {
        if (props.erasable) return; // (the eraser rubs it, it does not pick it)
        wasSelected.current = selected;
        passedOn.current = !onSelect(e.evt.altKey, e.evt.shiftKey);
      }}
      onTap={() => {
        passedOn.current = false;
        onSelect();
      }}
      onDblClick={() => {
        if (passedOn.current) return;
        if (block.type === "graph" && interactive && !textTool) setExploring((on) => !on);
        else onEdit(null);
      }}
      // (the canvas draws the dragged block over the others: ExamCanvas's drawOrder)
      onDragStart={(e) => {
        if (passedOn.current) return e.target.stopDrag();
        props.onDragStart();
      }}
      onDragMove={(e) => e.target.position(onDragMove(e.target.x(), e.target.y()))}
      onDragEnd={(e) => {
        onDragEnd(e.target.x(), e.target.y());
        setSettled((n) => n + 1);
      }}
      onTransform={(e) => props.onResizing?.({ x: e.target.x(), y: e.target.y(), width: width * e.target.scaleX(), height: height * e.target.scaleY() })}
      onTransformEnd={handleTransformEnd}
      onMouseEnter={(e) => {
        if (props.erasable) return;
        setHover(true);
        setCursor(e, moveCursor);
      }}
      onMouseLeave={(e) => {
        if (props.erasable) return;
        setHover(false);
        setCursor(e, ""); // (back to what the workspace shows: the arrow, or the sticker in hand)
      }}
    >
      {/* Background: also the area you can click and drag. Never opaque: the blocks may lie on top of each other (the paper is white) */}
      <Rect
        width={width}
        height={height}
        fill={media ? "transparent" : selected && interactive ? "#f7f7ff" : "#ffffff"}
        stroke={interactive && props.grouped ? "#0071e3" : interactive && hover && !selected ? "#c6dff9" : undefined}
        strokeWidth={props.grouped ? 1.5 / props.zoom : 1}
        dash={props.grouped ? [5 / props.zoom, 3 / props.zoom] : [4, 3]}
        cornerRadius={4}
        listening={!props.erasable || block.type === "mark" || block.type === "rule"} // (a sticker or a line is rubbed out by its box: what it draws does not catch the mouse)
      />
      <Group scaleX={k} scaleY={k}>
      {explore && inner.type === "graph" ? (
        <GraphExplorer b={inner} height={height / k} zoom={props.zoom * k} onPatch={props.onPatch} />
      ) : (
        <Content block={inner} number={props.number} meta={meta} mode={props.mode} interactive={interactive} selected={selected} totalPoints={props.totalPoints} typing={props.typing} typingCell={props.typingCell} sheet={props.sheet} auto={props.auto} />
      )}

      {/* Invisible areas on top of the texts: double-click, click a selected block (or click with
          the T tool) to type there. A text box: a first click selects it, the next one types anywhere inside it. */}
      {interactive &&
        !props.erasable &&
        editRegions(withHints(inner, meta.lang, { statement: selected }), props.number, meta, props.mode).map((r, i) => (
          <Rect
            key={`e${i}`}
            {...(r.hit ?? { x: r.x - 2, y: r.y - 1, width: r.width + 4, height: Math.max(r.height, 16) + 2 })}
            fill="transparent"
            stroke={hover && (textTool || selected) && !r.hit ? "#e5f0fc" : undefined}
            strokeWidth={1}
            cornerRadius={3}
            onMouseEnter={(e) => setCursor(e, textTool || selected ? "text" : moveCursor)}
            onMouseLeave={(e) => setCursor(e, moveCursor)}
            onClick={(e) => {
              if (passedOn.current) return;
              // A table, like a spreadsheet: a first click selects it whole, a second one the cell, a third one types in that cell
              // (Shift: the cells from the selected one to this one). A double-click types at once.
              if (block.type === "table" && r.field.kind === "cell" && !textTool) {
                const { r: row, c: col } = r.field;
                if (!wasSelected.current) return setTableSel(block.id, null);
                e.cancelBubble = true;
                const cur = tableSelOf(block.id);
                const one = cur && cur.anchor.r === cur.focus.r && cur.anchor.c === cur.focus.c;
                if (e.evt.shiftKey && cur) return setTableSel(block.id, { anchor: cur.anchor, focus: { r: row, c: col } });
                if (one && cur.anchor.r === row && cur.anchor.c === col) return onEdit(r.field);
                return setTableSel(block.id, cellSel(row, col));
              }
              if (!textTool && !wasSelected.current) return;
              e.cancelBubble = true;
              onEdit(r.field);
            }}
            onDblClick={(e) => {
              if (passedOn.current) return;
              e.cancelBubble = true;
              onEdit(r.field);
            }}
          />
        ))}

      {/* Click a circle / box to set the correct answer */}
      {interactive &&
        !props.erasable &&
        clickTargets(inner, props.number, meta).map((t, i) => (
          <Rect
            key={`c${i}`}
            x={t.x}
            y={t.y}
            width={t.width}
            height={t.height}
            fill="transparent"
            onMouseEnter={(e) => setCursor(e, "pointer")}
            onMouseLeave={(e) => setCursor(e, moveCursor)}
            onClick={() => {
              if (!passedOn.current) props.onPatch(t.patch);
            }}
          />
        ))}

      {/* Draw the links of the selected matching question (its right answers), on screen only */}
      {interactive && selected && !textTool && !props.erasable && inner.type === "match" && (
        <MatchLinks b={inner} n={props.number} meta={meta} zoom={props.zoom * k} onPatch={props.onPatch} />
      )}

      {/* Drag the lines of the selected table to resize its columns and rows (not a fixed one: it is scaled as a whole, like a picture) */}
      {interactive && selected && !textTool && inner.type === "table" && !isFixedTable(inner) && (
        <TableHandles b={inner} meta={meta} zoom={props.zoom * k} onPatch={props.onPatch} />
      )}
      </Group>
    </Group>
  );
}
