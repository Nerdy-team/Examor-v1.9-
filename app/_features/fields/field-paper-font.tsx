"use client";

import { Row, Stepper, inputCls } from "@/app/_components/inspector/fields";
import { FontSelect } from "@/app/_components/rich/FormatBar";
import type { Feature } from "@/app/_features/core/types";
import { DEFAULT_SIZE } from "@/app/_lib/blockLayout";
import { DEFAULT_FONT } from "@/app/_lib/fonts";

// Page panel → Paper font: the exam's font and the size of its question texts (they were in the default properties).
export const paperFontField: Feature = {
  id: "field.paper-font",
  kind: "field",
  label: "Paper font",
  render: ({ ctx }) => {
    const { t, doc, shell } = ctx;
    return (
      <div data-testid="paper-font" className="mx-1 flex flex-col gap-1.5 rounded-[10px] bg-surface p-2 ring-1 ring-line">
        <FontSelect value={doc.meta.fontFamily} onChange={(fontFamily) => shell.setMeta({ fontFamily })} defaultLabel={DEFAULT_FONT} className={inputCls} />
        <Row label={t("Question text size")}>
          <Stepper value={doc.meta.fontSize ?? DEFAULT_SIZE} min={9} max={24} onChange={(fontSize) => shell.setMeta({ fontSize }, "fontSize")} />
        </Row>
      </div>
    );
  },
};
