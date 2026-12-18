import Inspector from "@/app/_components/inspector/Inspector";
import { titleAutos } from "@/app/_lib/blocks";
import { examFullMark } from "@/app/_lib/examMark";
import { canStepSlot } from "@/app/_lib/textboxSlots";
import type { Feature } from "@/app/_features/core/types";

// Properties of the selected block (the Properties tab).
export const inspectorPanel: Feature = {
  id: "panel.inspector",
  kind: "panel",
  label: "Properties",
  render: ({ ctx }) => {
    const { shell, doc } = ctx;
    const block = shell.selected;
    return (
      <>
      <Inspector
        block={block}
        // (the panel stays loaded while it is slid away: a new key each time the block is selected or let go)
        selectKey={`${block?.id}:${shell.pageSelected ? "on" : "held"}`}
        keyboardOpen={shell.mathKeyboard}
        onToggleKeyboard={() => shell.toggleMathKeyboard()}
        onInsertBelow={shell.insertBelow}
        inBox={block?.meta?.slot ? { up: canStepSlot(doc, block.id, -1), down: canStepSlot(doc, block.id, 1) } : undefined}
        onStepInBox={(dir) => block && shell.stepInBox(block.id, dir)}
        meta={doc.meta}
        titleTotal={block?.type === "text" && block.style === "heading" ? (titleAutos(doc.blocks, doc.pages).get(block.id)?.points ?? 0) : undefined}
        stats={shell.stats}
        fullMark={examFullMark(shell.fullDoc)}
        onFullMark={shell.setFullMark}
        onGoTo={shell.selectBlock}
        onChange={shell.updateBlock}
        onLatex={shell.onLatex}
        onDelete={shell.deleteBlock}
        onDuplicate={shell.duplicateBlock}
        onOrder={shell.orderBlock}
        onSaveToLibrary={shell.saveToLibrary}
        onReplaceImage={shell.replaceImage}
        onOpenTableStudio={(start) => block && shell.openStudio("table", block.id, start)}
        onOpenChartStudio={() => block && shell.openStudio("chart", block.id)}
        onOpenImageStudio={() => block && shell.openStudio("image", block.id)}
        onMeta={shell.setMeta}
        onChangeTemplate={shell.openPicker}
        sheet={shell.sheet}
        sheetReport={shell.sheetReport}
        sheetFix={shell.sheetFix}
        onSheet={shell.setSheet}
        hasSheet={shell.hasSheet}
        onOpenCorrection={() => shell.setMode("key")}
        onDeleteSheet={shell.deleteSheet}
        onRemakeSheet={() => shell.openSheetWizard(true)}
        onClose={shell.selectNone}
      />
      </>
    );
  },
};
