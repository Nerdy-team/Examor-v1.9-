"use client";

import { Row, Stepper } from "@/app/_components/inspector/fields";
import type { Feature } from "@/app/_features/core/types";
import { DEFAULT_SIZE } from "@/app/_lib/blockLayout";

// Page panel → Text size: the size of the exam's question texts. (No font list here: the exam keeps its font; it is still chosen per text
// in the text bar.)
export const paperFontField: Feature = {
  id: "field.paper-font",
  kind: "field",
  label: "Paper font",
  render: ({ ctx }) => {
    const { t, doc, shell } = ctx;
    return (
      <div data-testid="paper-font" className="mx-1 flex flex-col gap-1.5 rounded-[10px] bg-surface p-2 ring-1 ring-line">
        <Row label={t("Question text size")}>
          <Stepper value={doc.meta.fontSize ?? DEFAULT_SIZE} min={9} max={24} onChange={(fontSize) => shell.setMeta({ fontSize }, "fontSize")} />
        </Row>
      </div>
    );
  },
};
