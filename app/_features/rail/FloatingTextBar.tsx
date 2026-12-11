"use client";

import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Underline } from "lucide-react";
import type { ReactNode } from "react";
import { FontSelect } from "@/app/_components/rich/FormatBar";
import { hasFontControls } from "@/app/_components/inspector/FontControls";
import type { Ctx } from "@/app/_features/core/types";
import { SizeCombo } from "@/app/_features/inspectors/format/FontGroup";
import { useFormatTarget, type FormatTarget } from "@/app/_features/inspectors/format/formatTarget";
import { keepFocus } from "@/app/_features/inspectors/format/ribbonUi";
import { DEFAULT_FONT } from "@/app/_lib/fonts";
import type { ParagraphAlign } from "@/app/_lib/types";

const ALIGNS: { align: ParagraphAlign; label: string; Icon: typeof AlignLeft }[] = [
  { align: "left", label: "Align left", Icon: AlignLeft },
  { align: "center", label: "Center", Icon: AlignCenter },
  { align: "right", label: "Align right", Icon: AlignRight },
];

// The text bar floating over the top of the page area: font, size, alignment, bold / italic / underline. It is always there; its
// controls work on what the panel's ribbon works on (the selected words, else the whole selected block, formatTarget.ts) and are
// greyed out while nothing with text is selected. A press in it keeps the text being typed in open (data-text-format).
export default function FloatingTextBar({ ctx }: { ctx: Ctx }) {
  const { t, doc } = ctx;
  // (the block selected on the page, not one whose properties only stayed in the panel)
  const onPage = ctx.selection ? doc.blocks.find((b) => b.id === ctx.selection) : undefined;
  const selected = onPage && hasFontControls(onPage) ? onPage : undefined;
  const live = useFormatTarget(ctx, selected);
  // (nothing selected: the controls show the exam's own font and size, greyed out)
  const shown: FormatTarget | null = live ?? null;
  const on = !!shown;
  const align = shown?.para.can.align ? shown.para.align ?? "left" : undefined;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-4">
      <div
        data-text-format=""
        data-testid="floating-text-bar"
        role="toolbar"
        aria-label={t("Text")}
        className={`pointer-events-auto flex h-11 items-center gap-2 rounded-[14px] bg-surface/95 px-2.5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_4px_16px_rgb(0_0_0/0.08)] backdrop-blur ${on ? "" : "[&_.tb-ctl]:pointer-events-none [&_.tb-ctl]:opacity-45"}`}
      >
        <span className="text-xs text-muted">{t("Font")}</span>
        <div className="tb-ctl w-36" aria-disabled={!on}>
          {shown ? (
            <FontSelect value={shown.family} onChange={shown.setFamily} defaultLabel={`${t("Exam font")} (${doc.meta.fontFamily ?? DEFAULT_FONT})`} className={fieldCls} />
          ) : (
            <select disabled className={fieldCls} aria-label={t("Font")}>
              <option>{doc.meta.fontFamily ?? DEFAULT_FONT}</option>
            </select>
          )}
        </div>
        <span className="text-xs text-muted">{t("Size")}</span>
        <div className="tb-ctl" aria-disabled={!on}>
          {shown ? (
            <SizeCombo t={t} target={shown} />
          ) : (
            <span className="flex h-7 w-[52px] items-center rounded-md bg-subtle px-2 text-xs text-ink tabular-nums">{doc.meta.fontSize ?? 14}</span>
          )}
        </div>
        <Segment>
          {ALIGNS.map(({ align: a, label, Icon }) => (
            <BarButton key={a} title={t(label)} pressed={align === a} disabled={!shown?.para.can.align} onClick={() => shown?.para.setAlign(a)}>
              <Icon size={15} />
            </BarButton>
          ))}
        </Segment>
        <Segment>
          <BarButton title={`${t("Bold")} (Ctrl+B)`} pressed={!!shown?.style.bold} disabled={!on} onClick={() => shown?.toggle("bold")}>
            <Bold size={15} />
          </BarButton>
          <BarButton title={`${t("Italic")} (Ctrl+I)`} pressed={!!shown?.style.italic} disabled={!on} onClick={() => shown?.toggle("italic")}>
            <Italic size={15} />
          </BarButton>
          <BarButton title={`${t("Underline")} (Ctrl+U)`} pressed={!!shown?.style.underline} disabled={!on} onClick={() => shown?.toggle("underline")}>
            <Underline size={15} />
          </BarButton>
        </Segment>
      </div>
    </div>
  );
}

const fieldCls = "h-7 w-full rounded-[8px] border border-transparent bg-subtle px-2 text-xs text-ink outline-none hover:border-line focus:border-accent focus:bg-white disabled:opacity-100";

function Segment({ children }: { children: ReactNode }) {
  return <div className="tb-ctl flex items-center gap-0.5 rounded-[9px] bg-subtle p-0.5">{children}</div>;
}

function BarButton({ title, pressed, disabled, onClick, children }: { title: string; pressed: boolean; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={pressed}
      disabled={disabled}
      onMouseDown={keepFocus}
      onClick={onClick}
      className={`grid h-7 w-8 place-items-center rounded-[7px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:text-faint ${
        pressed ? "bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.12)]" : "text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
