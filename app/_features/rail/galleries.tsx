"use client";

import type { ReactNode } from "react";
import type { Ctx } from "@/app/_features/core/types";
import type { Block } from "@/app/_lib/types";
import { HeaderFooterTemplates } from "@/app/_features/inspectors/header-footer/HeaderFooterInspector";
import { PageBorderTemplates } from "@/app/_features/inspectors/page-border/PageBorderInspector";
import { ClassifyTemplates } from "./ClassifyTemplates";
import { FreeQuestionTemplates } from "./FreeQuestionTemplates";
import { HeadingTemplates } from "./HeadingTemplates";
import { MatchTemplates } from "./MatchTemplates";
import { McqTemplates } from "./McqTemplates";
import { OrderTemplates } from "./OrderTemplates";
import { QuestionStyleTemplates } from "./QuestionStyleTemplates";

// The features whose Templates tab is a gallery of designs: the Page items (the other two, Page format and Margins, open straight on
// their settings), Task title, Free question and the questions (their Style; Multiple choice also its answer styles and numberings, Matching, Put in order and Sort into groups their answer styles). Picking a design applies it, then `onPicked` opens the item's settings in Properties (Task title
// and Free question put a new block on the page or re-style the selected one, which turns the panel to Properties themselves).
const GALLERIES: Record<string, (ctx: Ctx, onPicked: () => void) => ReactNode> = {
  "inspector.layout.page-border": (ctx, onPicked) => <PageBorderTemplates ctx={ctx} onPicked={onPicked} />,
  "inspector.layout.header-footer": (ctx, onPicked) => <HeaderFooterTemplates ctx={ctx} onPicked={onPicked} />,
  "tool.insert.heading": (ctx) => <HeadingTemplates ctx={ctx} />,
  "tool.question.free": (ctx) => <FreeQuestionTemplates ctx={ctx} />,
  "tool.question.mcq": (ctx) => <McqTemplates ctx={ctx} />,
  "tool.question.open": (ctx) => <QuestionStyleTemplates ctx={ctx} type="open" />,
  "tool.question.truefalse": (ctx) => <QuestionStyleTemplates ctx={ctx} type="truefalse" />,
  "tool.question.match": (ctx) => <MatchTemplates ctx={ctx} />,
  "tool.question.order": (ctx) => <OrderTemplates ctx={ctx} />,
  "tool.question.classify": (ctx) => <ClassifyTemplates ctx={ctx} />,
};

export const hasGallery = (featureId: string) => featureId in GALLERIES;
export const galleryFor = (featureId: string) => GALLERIES[featureId];

// The feature whose templates fit a block, so that selecting a block on the page puts its own templates in the Templates tab: a question
// by its type, a free question (a text box), a task title, a separator.
export function templatesForBlock(b: Block | undefined): string | null {
  if (!b) return null;
  switch (b.type) {
    case "mcq":
    case "truefalse":
    case "open":
    case "match":
    case "order":
    case "classify":
      return `tool.question.${b.type}`;
    case "textbox":
      return "tool.question.free";
    case "divider":
      return "tool.insert.divider";
    case "text":
      return b.style !== "body" ? "tool.insert.heading" : null;
    default:
      return null;
  }
}
