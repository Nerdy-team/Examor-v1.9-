import SheetSettings from "@/app/_components/inspector/SheetSettings";
import type { Feature } from "@/app/_features/core/types";

// The settings of the correction sheet (paper, marks column, full mark, rows, what to check, delete), at the top of the Fields panel
// while the sheet is the document shown, under its stickers (see LeftDock).
export const sheetSettingsPanel: Feature = {
  id: "panel.sheet-settings",
  kind: "panel",
  label: "Correction sheet",
  render: ({ ctx }) => {
    const { shell, doc } = ctx;
    const sheet = shell.sheet;
    if (!sheet) return null;
    return (
      <SheetSettings
        sheet={sheet.config}
        scores={sheet.scores}
        full={shell.stats.full ?? 20}
        onFullMark={shell.setFullMark}
        onGoTo={shell.selectBlock}
        meta={doc.meta}
        report={shell.sheetReport ?? null}
        fix={shell.sheetFix}
        onChange={shell.setSheet}
        onMeta={shell.setMeta}
        onRemake={() => shell.openSheetWizard(true)}
        onDelete={shell.deleteSheet}
      />
    );
  },
};
