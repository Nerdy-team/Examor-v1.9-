"use client";

import { ChevronDown, ChevronUp, Shuffle } from "lucide-react";
import { useEffect, useState } from "react";
import { addOrderItem, removeOrderItem, reshuffle, setSentence } from "@/app/_lib/blocks";
import { BANK_LOOKS, classifyLook } from "@/app/_lib/classifyLooks";
import { MAX_MATCH, addItem, addPair, linkedLetters, matchSides, removeItem, rightLetter, setItem } from "@/app/_lib/match";
import { plainText } from "@/app/_lib/richText";
import { fixOrder } from "@/app/_lib/shuffle";
import type { ClassifyBlock, MatchBlock, OrderBlock } from "@/app/_lib/types";
import { useT } from "@/app/_lib/uiLang";
import { AddRowButton, Field, Group, RemoveButton, RichInput, Segmented, TextAction, TextArea, TextInput, Toggle } from "./fields";
import { QuestionBasics, type OnChange } from "./QuestionEditors";

const MAX_ROWS = 12;

const lines = (s: string) => s.split("\n").map((w) => w.trim()).filter(Boolean);

// The row number at the start of a pair or an item (in a 28px cell, on the middle of its first line).
const RowNumber = ({ children, title }: { children: string | number; title?: string }) => (
  <span title={title} className="grid h-7 w-4 shrink-0 place-items-center self-start text-xs font-semibold tabular-nums text-muted">
    {children}
  </span>
);

// "Mix again", at the end of a list's label line.
function MixAction({ onClick, title }: { onClick: () => void; title?: string }) {
  const t = useT();
  return (
    <TextAction onClick={onClick} title={title}>
      <Shuffle size={12} strokeWidth={2} aria-hidden />
      {t("Mix again")}
    </TextAction>
  );
}

// The two columns of a matching question, each with its own items (they may differ in length). The links between them are drawn on the
// page (drag from a dot to a dot; click a link to take it away); each left item shows the letters it goes with. The paper prints the right
// column mixed up.
export function MatchEditor({ b, onChange }: { b: MatchBlock; onChange: OnChange }) {
  const t = useT();
  const { left, right } = matchSides(b);
  const order = fixOrder(b.order, right.length);
  const letter = (i: number) => rightLetter(order.indexOf(i));

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} />
      <Group title={t("Left column")} hint={t("Draw the links on the page: drag from a dot to a dot. Click a link to take it away.")}>
        <div className="flex flex-col gap-1.5" data-match-left="">
          {left.map((v, i) => {
            const linked = linkedLetters(b, i);
            return (
              <div key={i} className="flex items-start gap-1">
                <RowNumber>{i + 1}</RowNumber>
                <RichInput value={v} placeholder={t("Item…")} onChange={(x) => onChange(setItem(b, "left", i, x), `left${i}`)} />
                <span title={t("Links")} data-match-links={i} className={`grid h-7 min-w-9 shrink-0 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${linked ? "text-emerald-700" : "text-faint"}`}>
                  {linked ? `→ ${linked}` : "—"}
                </span>
                {left.length > 1 && <RemoveButton title={t("Remove")} onClick={() => onChange(removeItem(b, "left", i), "left")} />}
              </div>
            );
          })}
          {Math.max(left.length, right.length) < MAX_MATCH && <AddRowButton onClick={() => onChange(addPair(b), "pairs")}>{t("Add pair")}</AddRowButton>}
          {left.length < MAX_MATCH && <AddRowButton onClick={() => onChange(addItem(b, "left"), "left")}>{t("Add item")}</AddRowButton>}
        </div>
      </Group>
      <Group title={t("Right column")} action={<MixAction onClick={() => onChange(reshuffle(right.length), "order")} title={t("Mix the right column again")} />}>
        <div className="flex flex-col gap-1.5" data-match-right="">
          {right.map((v, i) => (
            <div key={i} className="flex items-start gap-1">
              <RowNumber title={t("Printed as")}>{letter(i)}</RowNumber>
              <RichInput value={v} placeholder={t("Match…")} onChange={(x) => onChange(setItem(b, "right", i, x), `right${i}`)} />
              {right.length > 1 && <RemoveButton title={t("Remove")} onClick={() => onChange(removeItem(b, "right", i), "right")} />}
            </div>
          ))}
          {right.length < MAX_MATCH && <AddRowButton onClick={() => onChange(addItem(b, "right"), "right")}>{t("Add item")}</AddRowButton>}
        </div>
      </Group>
    </>
  );
}

// Items in the right order; the paper prints them mixed up.
export function OrderEditor({ b, onChange }: { b: OrderBlock; onChange: OnChange }) {
  const t = useT();
  const sentence = b.style === "sentence";
  const order = fixOrder(b.order, b.items.length);
  // The sentence is kept while typing (spaces included); the words follow it.
  const [typed, setTyped] = useState(b.items.join(" "));
  const move = (i: number, to: number) => {
    if (to < 0 || to >= b.items.length) return;
    const items = [...b.items];
    [items[i], items[to]] = [items[to], items[i]];
    // The printed order stays the same on paper: swap the two indexes in it too.
    onChange({ items, order: order.map((k) => (k === i ? to : k === to ? i : k)) }, "items-order");
  };
  const mix = <MixAction onClick={() => onChange(reshuffle(b.items.length), "order")} />;
  const arrow = "grid h-3.5 w-5 place-items-center rounded-[3px] text-muted outline-none hover:bg-hover hover:text-ink focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} />
      <Group title={t("Items")}>
      <Field group label={t("Kind")}>
        <Segmented
          value={sentence ? "sentence" : "list"}
          onChange={(v) => {
            if (v === "sentence") {
              const words = plainText(b.items.join(" "));
              setTyped(words);
              onChange({ style: "sentence", ...setSentence(b, words) }, "style");
            } else onChange({ style: "list" }, "style");
          }}
          options={[
            { value: "list", label: t("Steps to number") },
            { value: "sentence", label: t("Words of a sentence") },
          ]}
        />
      </Field>
      {sentence ? (
        <>
          <Field label={t("Correct sentence")} hint={t("Its words are printed mixed up; the student writes the sentence on the line.")} action={mix}>
            <TextInput
              value={typed.split(/\s+/).filter(Boolean).join(" ") === b.items.join(" ") ? typed : b.items.join(" ")}
              placeholder={t("e.g. The cat sleeps on the chair.")}
              ariaLabel={t("Correct sentence")}
              onChange={(v) => {
                setTyped(v);
                onChange(setSentence(b, v), "sentence");
              }}
            />
          </Field>
          {b.items.length > 1 && (
            <p className="rounded-[8px] bg-track px-2 py-1 text-xs leading-snug text-muted [overflow-wrap:anywhere]" dir="auto">
              {order.map((i) => plainText(b.items[i])).join("  /  ")}
            </p>
          )}
        </>
      ) : (
        <Field group label={t("Items, in the right order")} hint={t("The paper prints them mixed up, with a box for the rank.")} action={mix}>
          <div className="flex flex-col gap-1.5">
            {b.items.map((item, i) => (
              <div key={i} className="flex items-start gap-1">
                <RowNumber>{i + 1}</RowNumber>
                <RichInput value={item} placeholder={t("Item…")} onChange={(v) => onChange({ items: b.items.map((x, k) => (k === i ? v : x)) }, `item${i}`)} />
                <div className="flex h-7 shrink-0 flex-col justify-center">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} title={t("Move up")} aria-label={t("Move up")} className={arrow}>
                    <ChevronUp size={12} strokeWidth={2} aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === b.items.length - 1} title={t("Move down")} aria-label={t("Move down")} className={arrow}>
                    <ChevronDown size={12} strokeWidth={2} aria-hidden />
                  </button>
                </div>
                {b.items.length > 2 && <RemoveButton title={t("Remove")} onClick={() => onChange(removeOrderItem(b, i), "items")} />}
              </div>
            ))}
            {b.items.length < MAX_ROWS && <AddRowButton onClick={() => onChange(addOrderItem(b), "items")}>{t("Add item")}</AddRowButton>}
          </div>
        </Field>
      )}
      </Group>
    </>
  );
}

// Categories and the words that go in each. One word per line.
export function ClassifyEditor({ b, onChange }: { b: ClassifyBlock; onChange: OnChange }) {
  const t = useT();
  // Keep each list as typed (empty lines included) until the next change.
  const [lists, setLists] = useState(() => b.groups.map((g) => g.items.join("\n")));
  const setGroup = (i: number, patch: Partial<ClassifyBlock["groups"][number]>, field: string) =>
    onChange({ groups: b.groups.map((g, k) => (k === i ? { ...g, ...patch } : g)) }, `group${i}-${field}`);

  return (
    <>
      <QuestionBasics b={b} onChange={onChange} />
      <Group title={t("Categories")} hint={t("One word per line. The correction sheet fills in the answers.")}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-1.5">
          {b.groups.map((g, i) => (
            <div key={i} className="flex min-w-0 flex-col gap-1 rounded-[10px] bg-surface p-1 shadow-[0_0_0_0.5px_var(--color-line)]">
              <div className="flex items-center gap-1">
                <TextInput value={g.name} placeholder={t("Category…")} ariaLabel={t("Category")} className="w-full font-semibold" onChange={(name) => setGroup(i, { name }, "name")} />
                {b.groups.length > 2 && (
                  <RemoveButton
                    title={t("Remove")}
                    onClick={() => {
                      setLists((l) => l.filter((_, k) => k !== i));
                      onChange({ groups: b.groups.filter((_, k) => k !== i) }, "groups");
                    }}
                  />
                )}
              </div>
              <TextArea
                rows={4}
                value={lines(lists[i] ?? "").join("\n") === g.items.join("\n") ? lists[i] : g.items.join("\n")}
                placeholder={`${t("One word per line")}\n…\n…`}
                onChange={(v) => {
                  setLists((l) => b.groups.map((_, k) => (k === i ? v : (l[k] ?? ""))));
                  setGroup(i, { items: lines(v) }, "items");
                }}
              />
            </div>
          ))}
        </div>
        {b.groups.length < 4 && (
          <AddRowButton
            onClick={() => {
              setLists((l) => [...l, ""]);
              onChange({ groups: [...b.groups, { name: `${t("Category")} ${b.groups.length + 1}`, items: [] }] }, "groups");
            }}
          >
            {t("Add category")}
          </AddRowButton>
        )}
        {/* Words of the box in no category (typed in the box on the page): traps */}
        <ExtraWords b={b} onChange={onChange} />
        {/* (the looks that list the words themselves have no box to take away) */}
        {BANK_LOOKS.includes(classifyLook(b)) && (
          <>
            <Toggle checked={!b.hideBank} onChange={(show) => onChange({ hideBank: !show }, "hideBank")} label={t("Give the words in a box")} hint={t("Off: the student finds the words (e.g. in a text).")} />
            {!b.hideBank && <BankPreview words={[...b.groups.flatMap((g) => g.items), ...(b.extra ?? [])]} />}
          </>
        )}
      </Group>
    </>
  );
}

// The words of no category (typed in the box on the page, or here): printed among the others, they go in no column. Hidden while there are none
// and none is being typed.
function ExtraWords({ b, onChange }: { b: ClassifyBlock; onChange: OnChange }) {
  const t = useT();
  const [typed, setTyped] = useState((b.extra ?? []).join("\n"));
  const [open, setOpen] = useState(!!b.extra?.length);
  const shown = lines(typed).join("\n") === (b.extra ?? []).join("\n") ? typed : (b.extra ?? []).join("\n");
  if (!open && !b.extra?.length)
    return <AddRowButton onClick={() => setOpen(true)}>{t("Add words of no category")}</AddRowButton>;
  return (
    <Field label={t("Words of no category")} hint={t("Printed with the others, they go in no category (traps).")}>
      <TextArea
        rows={2}
        value={shown}
        placeholder={`${t("One word per line")}\n…`}
        onChange={(v) => {
          setTyped(v);
          const extra = lines(v);
          onChange({ extra: extra.length ? extra : undefined }, "extra");
        }}
      />
    </Field>
  );
}

// The box of words as the page shows it: the words typed in the categories go up into it, mixed up. Empty, a ghost types
// "… / … / …" in it, so it is clear where the words will go.
function BankPreview({ words }: { words: string[] }) {
  const t = useT();
  const clean = words.map((w) => plainText(w).trim()).filter(Boolean);
  return (
    <div
      title={t("Box of words on the page")}
      aria-label={t("Box of words on the page")}
      className="min-h-7 rounded-[8px] border border-dashed border-line bg-white px-2 py-1 text-center text-xs leading-snug text-ink [overflow-wrap:anywhere]"
      aria-live="polite"
    >
      {clean.length ? clean.join(" / ") : <GhostTyping text={`${t("word")} … / ${t("word")} … / ${t("word")} … / ${t("word")} …`} />}
    </div>
  );
}

// A grey text typed letter by letter, again and again (all at once when the system asks for less motion).
function GhostTyping({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(() => setN(text.length), 0);
      return () => window.clearTimeout(id);
    }
    const id = window.setInterval(() => setN((k) => (k >= text.length + 12 ? 0 : k + 1)), 70); // (a pause at the end, then again)
    return () => window.clearInterval(id);
  }, [text]);
  return (
    <span className="text-faint italic" aria-label={text}>
      {text.slice(0, Math.min(n, text.length))}
      <span className="ms-px inline-block w-px animate-pulse bg-current align-middle" style={{ height: "1em" }} aria-hidden />
    </span>
  );
}
