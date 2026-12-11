import type { Feature } from "@/app/_features/core/types";
import { ExamLanguageButton } from "@/app/_features/rail/TopSettings";

// Top bar: the exam's language, set in a small bar under the button.
export const examLanguageButtonPanel: Feature = {
  id: "panel.exam-language-button",
  kind: "panel",
  label: "Exam language",
  render: ({ ctx }) => <ExamLanguageButton ctx={ctx} />,
};
