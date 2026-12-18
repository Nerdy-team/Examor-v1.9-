import { FileIcon } from "@/app/_components/icons";
import type { Group } from "@/app/_features/core/types";
import { fileHistoryAction } from "@/app/_features/actions/file-history";
import { fileLicenceAction } from "@/app/_features/actions/file-licence";
import { fileMyExamsAction } from "@/app/_features/actions/file-my-exams";
import { fileHomeAction } from "@/app/_features/actions/file-home";
import { fileFindAction } from "@/app/_features/actions/file-find";
import { fileNewBlankAction } from "@/app/_features/actions/file-new-blank";
import { fileOpenAction } from "@/app/_features/actions/file-open";
import { filePreviewAction } from "@/app/_features/actions/file-preview";
import { fileSaveAction } from "@/app/_features/actions/file-save";
import { fileSaveAsAction } from "@/app/_features/actions/file-save-as";
import { themeDarkAction } from "@/app/_features/actions/theme-dark";
import { themeModernAction } from "@/app/_features/actions/theme-modern";
import { langArAction } from "@/app/_features/actions/lang-ar";
import { langEnAction } from "@/app/_features/actions/lang-en";
import { langFrAction } from "@/app/_features/actions/lang-fr";

// The File menu, kept short for teachers new to computers: Save as and Version history fold under "More", the app's three
// languages under one "Language" row, and the look is one Dark mode switch (light by default) plus Modern…
export const fileGroup: Group = {
  id: "group.file",
  order: 10,
  menu: true,
  className: "shrink-0",
  header: (ctx) => (
    <span className="flex items-center gap-1.5">
      <span className="ui-icon text-muted">
        <FileIcon />
      </span>
      {ctx.t("File")}
    </span>
  ),
  features: [
    fileHomeAction,
    fileMyExamsAction,
    fileNewBlankAction,
    fileOpenAction,
    fileFindAction,
    fileSaveAction,
    fileSaveAsAction,
    fileHistoryAction,
    fileLicenceAction,
    filePreviewAction,
    langEnAction,
    langFrAction,
    langArAction,
    themeDarkAction,
    themeModernAction,
  ],
};
