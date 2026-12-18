"use client";
// The blood-group bench's windows. The card: a sample of a group (or an unknown one), tested on the card, kept in the
// results (the reactions in the four wells and the group read from them). The transfusion: a donor and a recipient,
// the donor's blood given; the table of the ABO transfusions possible. Both tables can go to an exam.

import { Check, Eye, Play, Trash2 } from "lucide-react";
import { useAfter } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { useView } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { ABO, type Abo, type Blood, bloodName, compatible, GROUP_WORD, reacts, SERA, SERUM_NAME } from "./abo";
import { type CardRow, cardStore, lessonRows, useCard } from "./cardState";
import { span } from "./timing";

type Lang = "en" | "fr" | "ar";
const W = {
  card: { en: "Blood-group card", fr: "Carte de groupage", ar: "بطاقة تحديد الزمرة" },
  trans: { en: "Transfusion", fr: "Transfusion", ar: "نقل الدم" },
  sample: { en: "Sample", fr: "Échantillon", ar: "العينة" },
  rhesus: { en: "Rhesus", fr: "Rhésus", ar: "الريزوس" },
  test: { en: "Test", fr: "Tester", ar: "اختبار" },
  keep: { en: "Keep", fr: "Garder", ar: "الاحتفاظ" },
  show: { en: "Show the group", fr: "Montrer le groupe", ar: "إظهار الزمرة" },
  donor: { en: "Donor", fr: "Donneur", ar: "المعطي" },
  recipient: { en: "Recipient", fr: "Receveur", ar: "المستقبل" },
  give: { en: "Give the blood", fr: "Transfuser", ar: "نقل الدم" },
  course: { en: "lesson", fr: "leçon", ar: "الدرس" },
  grid: { en: "Donor ↓ · Recipient →", fr: "Donneur ↓ · Receveur →", ar: "المعطي ↓ · المستقبل ←" },
  results: { en: "Blood-group tests", fr: "Tests de groupage", ar: "اختبارات تحديد الزمرة" },
  table: { en: "ABO transfusions", fr: "Transfusions ABO", ar: "نقل الدم حسب ABO" },
} satisfies Record<string, Tx>;
export const CARD_TITLE = W.card;
export const TRANS_TITLE = W.trans;

function Seg<T extends string | boolean>({ value, options, onChange, testid }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; testid: string }) {
  return (
    <div className="flex rounded-full bg-(--b-field) p-0.5" role="radiogroup" data-testid={testid} dir="ltr">
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${value === o.v ? "bg-[#0a84ff] text-white" : "text-(--b-ink-2) hover:text-(--b-ink)"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <span className="w-[72px] shrink-0 text-(--b-ink-2)" dir="auto">
        {label}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const GROUPS = ABO.map((g) => ({ v: g, label: g }));
const RH = [
  { v: true, label: "Rh+" },
  { v: false, label: "Rh−" },
];

/** the group shown in a row: "?" for an unknown sample not yet revealed */
const groupOf = (r: CardRow, revealed: number[]) => (r.hidden && !revealed.includes(r.id) ? "?" : bloodName(r.blood));

export function CardPanel() {
  const lang = useLang();
  const { draft, unknown, manual, results, revealed } = useCard();
  const bench = useView((v) => v.bench);
  const seen = useAfter(span("test").end);
  const rows = [...lessonRows(seen ? span("test").end : 0), ...results];
  const kept = !!manual && results.some((r) => r.id === manual.id);
  const hiddenNow = bench === "card" && manual?.hidden && !revealed.includes(manual.id);
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-abo">
      <Row label={tx(W.sample, lang)}>
        <Seg
          value={unknown ? "?" : draft.abo}
          onChange={(v) => (v === "?" ? cardStore.set({ unknown: true }) : cardStore.set({ unknown: false, draft: { ...draft, abo: v as Abo } }))}
          options={[...GROUPS, { v: "?", label: "?" }]}
          testid="bio-abo-group"
        />
      </Row>
      {!unknown && (
        <Row label={tx(W.rhesus, lang)}>
          <Seg value={draft.rh} onChange={(v) => cardStore.set({ draft: { ...draft, rh: v } })} options={RH} testid="bio-abo-rh" />
        </Row>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={() => cardStore.test()} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0a84ff] text-[13px] font-semibold text-white hover:bg-[#0077ed]" data-testid="bio-abo-test">
          <Play size={13} strokeWidth={2.6} />
          {tx(W.test, lang)}
        </button>
        <button
          type="button"
          disabled={!manual || kept}
          onClick={() => cardStore.keep()}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-(--b-field) text-[12.5px] font-semibold hover:bg-(--b-field-hover) disabled:opacity-50"
          data-testid="bio-abo-keep"
        >
          {kept ? <Check size={13} strokeWidth={2.6} /> : null}
          {tx(W.keep, lang)}
        </button>
      </div>
      {hiddenNow && manual && (
        <button type="button" onClick={() => cardStore.reveal(manual.id)} className="flex h-8 items-center justify-center gap-1.5 rounded-full bg-(--b-field) text-[12.5px] font-semibold hover:bg-(--b-field-hover)" data-testid="bio-abo-reveal">
          <Eye size={13} strokeWidth={2.4} />
          {tx(W.show, lang)}
        </button>
      )}
      {rows.length > 0 && (
        <table className="w-full border-collapse text-[11.5px]" dir="ltr">
          <thead>
            <tr className="text-(--b-soft)">
              <th className="py-1 text-start font-semibold">№</th>
              {SERA.map((s) => (
                <th key={s} className="px-1 py-1 text-center font-semibold">
                  {SERUM_NAME[s]}
                </th>
              ))}
              <th className="px-1 py-1 text-end font-semibold">{tx(GROUP_WORD, lang)}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, n) => (
              <tr key={r.id} className="border-t border-(--b-sep)">
                <td className="py-1 tabular-nums">{n + 1}</td>
                {SERA.map((s) => (
                  <td key={s} className={`px-1 py-1 text-center font-semibold ${reacts(r.blood, s) ? "text-[#ff453a]" : "text-(--b-soft)"}`}>
                    {reacts(r.blood, s) ? "+" : "−"}
                  </td>
                ))}
                <td className="px-1 py-1 text-end font-semibold">{groupOf(r, revealed)}</td>
                <td className="w-6 text-end">
                  {r.lesson ? (
                    <span className="text-[10px] text-(--b-soft)">{tx(W.course, lang)}</span>
                  ) : (
                    <button type="button" aria-label="×" onClick={() => cardStore.remove(r.id)} className="grid h-5 w-5 place-items-center rounded-full text-(--b-ink-2) hover:bg-(--b-hover)">
                      <Trash2 size={11} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** the tests as an exam table (blank: the groups left for the students) */
export function cardOut(lang: Lang, blank: boolean) {
  const s = cardStore.get();
  const rows = [...lessonRows(Infinity), ...s.results];
  const head = ["№", ...SERA.map((x) => SERUM_NAME[x]), tx(GROUP_WORD, lang)];
  const cells = rows.map((r, n) => [String(n + 1), ...SERA.map((x) => (reacts(r.blood, x) ? "+" : "−")), blank ? "" : groupOf(r, s.revealed)]);
  return { id: "bio-self-card", name: tx(W.results, lang), cells: [head, ...cells] };
}

function BloodPick({ value, onChange, testid }: { value: Blood; onChange: (b: Blood) => void; testid: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Seg value={value.abo} onChange={(abo) => onChange({ ...value, abo })} options={GROUPS} testid={`${testid}-group`} />
      <Seg value={value.rh} onChange={(rh) => onChange({ ...value, rh })} options={RH} testid={`${testid}-rh`} />
    </div>
  );
}

const mark = (d: Abo, r: Abo) => (compatible({ abo: d, rh: false }, { abo: r, rh: false }).ok ? "✓" : "✗");

export function TransfusionPanel() {
  const lang = useLang();
  const { pairDraft, pair } = useCard();
  const bench = useView((v) => v.bench);
  const shown = bench === "transfusion" ? pair : null;
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-transfusion">
      <Row label={tx(W.donor, lang)}>
        <BloodPick value={pairDraft.donor} onChange={(donor) => cardStore.set({ pairDraft: { ...pairDraft, donor } })} testid="bio-trans-donor" />
      </Row>
      <Row label={tx(W.recipient, lang)}>
        <BloodPick value={pairDraft.recipient} onChange={(recipient) => cardStore.set({ pairDraft: { ...pairDraft, recipient } })} testid="bio-trans-recipient" />
      </Row>
      <button type="button" onClick={() => cardStore.check()} className="flex h-8 items-center justify-center gap-1.5 rounded-full bg-[#0a84ff] text-[13px] font-semibold text-white hover:bg-[#0077ed]" data-testid="bio-trans-give">
        <Play size={13} strokeWidth={2.6} />
        {tx(W.give, lang)}
      </button>
      <table className="w-full border-collapse text-[12px]" dir="ltr">
        <thead>
          <tr className="text-(--b-soft)">
            <th className="py-1 text-start text-[10.5px] font-semibold" dir="auto">
              {tx(W.grid, lang)}
            </th>
            {ABO.map((r) => (
              <th key={r} className={`px-1 py-1 text-center font-semibold ${shown?.recipient.abo === r ? "text-(--b-ink)" : ""}`}>
                {r}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ABO.map((d) => (
            <tr key={d} className="border-t border-(--b-sep)">
              <td className={`py-1 font-semibold ${shown?.donor.abo === d ? "text-(--b-ink)" : "text-(--b-soft)"}`}>{d}</td>
              {ABO.map((r) => (
                <td
                  key={r}
                  className={`px-1 py-1 text-center font-semibold ${mark(d, r) === "✓" ? "text-[#30d158]" : "text-[#ff453a]"} ${shown?.donor.abo === d && shown?.recipient.abo === r ? "rounded-md bg-(--b-field)" : ""}`}
                >
                  {mark(d, r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** the ABO transfusions as an exam table (blank: left for the students) */
export function transOut(lang: Lang, blank: boolean) {
  const head = [tx(W.grid, lang), ...ABO];
  const cells = ABO.map((d) => [d, ...ABO.map((r) => (blank ? "" : mark(d, r)))]);
  return { id: "bio-self-transfusion", name: tx(W.table, lang), cells: [head, ...cells] };
}
