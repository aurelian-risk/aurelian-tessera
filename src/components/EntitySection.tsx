// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { getLanguage, t as tr, tn } from "../domain/i18n";
import { Sentence } from "./Sentence";
import type { EntityRecord, EntityTypeDef, FieldDef, FieldType, FieldValue, Study, Taxonomy } from "../domain/types";
import { columnFields, fieldLabel, fieldRelation, getType, inForce, isSetBack, isSetBackIn, optionLabel, optionLabels, recordTitle, refFields, scaleLabel, scaleMax, setBackBlocked, titleField, typeLabel, typeLabelPlural, typeNameOf } from "../domain/taxonomy";
import { registerMode, foldScope, getFolds, getHiddenColumns, setFolds, setHiddenColumns } from "../domain/viewstate";
import { scopeChange, deleteChange } from "../domain/scope";
import { isCatalogTarget } from "../domain/catalog";
import { TableTools, refTypeLabel, useNameOf, useTableFilter } from "./TableTools";
import { useStore } from "../domain/store";
import { ChangeHistoryModal, IntegrityBadge } from "./ChangeHistoryModal";
import { deletedRefs, entryOf } from "../domain/audit";
import { ratesThreat, threatColumns, THREAT_FIELDS, thresholdsOf, threatLevel, zoneOf, type ZoneThresholds } from "../domain/ecosystem";
import { ThreatBadge } from "./ThreatMap";
import { EntityModal } from "./EntityModal";
import { RichText } from "./RichText";
import { scaleColor } from "../domain/viz";
import { Icon, Overlay, ScaleBadge, ScaleBars, useDismissOnEscape } from "./ui";
import { useHScrollMember, useHeightVar } from "./HScroll";

/** Records shown per incoming relation before the rest fold behind a "+n more". */
const BACKREF_PREVIEW = 12;

// ── How wide a table gets ────────────────────────────────────────────────────
//
// The name column takes whatever is left over, so it grows with the window; every other
// column is sized by WHAT IT HOLDS. One flat width for all of them fails in both directions
// at once: a badge column pays rent on 150px it does not use while a column of chips wraps
// its rows. Measured at 1280px before these numbers: 13 of 28 tables scrolled sideways and
// 38 columns were more than 60px wider than their content.
//
// The numbers are Aurelian Lite's measurement (harness/table-width.mjs, docs/table-width.md)
// rather than a second guess at the same question - what each field type wants to show one
// value on one line, chips truncated. Taking their figures is the point: two answers to one
// question is how a shared engine drifts apart while it still looks merged.
/* The pixel widths that used to sit here (number 80, enum 124, scale 148, text 156,
   multiref 164) are what the unit counts below are rounded from: they were right about the
   RATIOS and wrong to be pixels, which is what gave every table a grid of its own. */
/** WHAT A COLUMN NEEDS, IN PIXELS, BY WHAT IT HOLDS.
 *
 *  Aurelian Lite's figures from their own harness (harness/table-width.mjs), taken as they
 *  are rather than guessed at a second time: two answers to one question is how a shared
 *  engine drifts apart while it still looks merged.
 *
 *  This replaces a ladder of percentages that made every register of a workshop share one
 *  grid. The alignment was worth having and the cost was not: a share is a share of the
 *  TABLE, so on a narrow window the value columns gave up width they had no room to lose -
 *  measured at 1100px, the category chips were sliced at the panel's edge - while the name
 *  column still held 355px. A pixel width is a floor as well as a preference: the value
 *  columns keep exactly what their content needs at every window size, and the name column,
 *  which is prose and reads at any width, gives up the difference until the table reaches
 *  its own minimum. Past that the workshop's registers move sideways together (HScroll.tsx). */
const COL_WIDTH: Record<FieldType, number> = {
  number: 80,
  boolean: 96,
  // 124 in their tree, where the vocabularies are English. "Externe Netzanschlüsse"
  // measures 130px at the cell's 11px, and a pill that has to wrap is a pill that
  // reads as broken - so the column carries the word this product's own lists hold.
  enum: 156,
  multienum: 164,  // two words and a count
  scale: 148,      // bars plus the longest scale label
  text: 156,
  textarea: 156,   // never a column today (columnFields drops it), sized for completeness
  ref: 156,        // one chip
  multiref: 164,   // two chips and a "+n", wrapped within the cell
};
/** The floor for the name column, and the only thing the table's minimum adds to the sum of
 *  its value columns. Nothing is reserved for a trailing spacer: there is none. */
/* 308, not 320, and the twelve pixels come out of the PADDING rather than out of the words:
   the first cell carried 18px on each side, so the title had width - 36. At 12px it has the
   same text width in a column twelve pixels narrower - measured on the example study, the
   same 75 titles wrap either way, and every register is 12px shorter. Below that the count
   climbs (300/12 → 89), which is where "no new line breaks" stops being true. */
const NAME_MIN = 308;
// Short register values should not force all peer tables to the width of prose.
const registerWidth = (c: FieldDef) => {
  const widths: Record<string, number> = { ref_id: 114, modal_verb: 104, sec_level: 141, umsetzung: 115, scope: 138 };
  return widths[c.key] ?? COL_WIDTH[c.type];
};
const tableMinWidth = (cols: FieldDef[]) =>
  NAME_MIN + cols.reduce((w, c) => w + registerWidth(c), 0);
/** ...and it is the WORKSHOP's minimum, not this register's.
 *
 *  A minimum per register is why the tables of one workshop stopped lining up: the widest
 *  reached its own floor while the others still had room, so it stood 12px wider than the
 *  four beside it and its right edge sat outside theirs. Sharing the widest peer's minimum
 *  means they reach it together and none leaves the others behind - the frames line up at
 *  every window size, and below it they all scroll. The cost is that a register of three
 *  columns keeps the width of one with six; that is the trade, and the alignment is what it
 *  is taken for. */
/** One of the method's four ratings: a figure and its bars; the words are the tooltip. */
const RATING_WIDTH = 126;
const groupMinWidth = (tax: Taxonomy, group: string | undefined, cols: FieldDef[]) => {
  const peers = tax.entityTypes.filter((t) => (t.group ?? "") === (group ?? ""));
  return Math.max(tableMinWidth(cols), ...peers.map((t) => tableMinWidth(columnFields(t))));
};


function FieldValueView({ field, value, tax, study, type, recordId, onOpen, onToggle, toggleBlocked, reason }:
  { field: FieldDef; value: FieldValue; tax: Taxonomy; study: Study;
    /** The type the field belongs to. A field key is not unique - five types here declare a
     *  `status`, each with its own options - so a value reading has to be looked up under the
     *  type as well, or all five would share one wording. */
    type?: EntityTypeDef; recordId?: string;
    onOpen?: (id: string) => void;
    onToggle?: (field: FieldDef, next: string) => void;
    /** Why the switch may not be flipped right now, if it may not - see setBackBlocked. */
    toggleBlocked?: string | null;
    /** Why the record is out of scope, where it says so. */
    reason?: string }) {
  // A reference whose target was deleted leaves a hole: the field is emptied and the record
  // reads as if it never pointed anywhere. The log still knows what stood there, so the gap
  // is shown rather than left silent - in the colour of something that is gone, not of
  // something merely quiet.
  const lost = recordId ? (deletedRefs(study.log, recordId).get(field.key) ?? []) : [];
  const gonePill = (x: { id: string; title: string }) => (
    <span className="chip gone" key={"gone-" + x.id} title={`${x.title} - deleted`}>{x.title}</span>
  );
  const nameOf = (id: string) => {
    const r = study.entities.find((e) => e.id === id);
    const t = r && getType(tax, r.type);
    return r && t ? recordTitle(t, r) : " - ";
  };
  const chip = (id: string) => onOpen
    // The NAME as the tooltip, not the verb: in a table cell the chip is truncated, and the
  // title is where the rest of it is. What the click does is plain enough from the pointer.
  ? <button className="chip link" key={id} title={nameOf(id)} onClick={(e) => { e.stopPropagation(); onOpen(id); }}>{nameOf(id)}</button>
    : <span className="chip" key={id} title={nameOf(id)}>{nameOf(id)}</span>;
  switch (field.type) {
    case "enum": {
      // A two-state field that is flipped often is a switch, not a label to open a form for.
      if (field.toggle && field.options?.length === 2 && onToggle) {
        const on = inForce(field, value) === 1;
        // Blocked only in the direction that would take the record out of play: putting
        // one IN is never in conflict with anything.
        const blocked = on ? toggleBlocked ?? null : null;
        return (
          <>
          <button className={"cell-toggle" + (on ? " on" : "") + (blocked ? " locked" : "")}
            disabled={!!blocked}
            title={blocked ?? `${optionLabel(field, field.options[on ? 0 : 1], type)} instead`}
            onClick={(e) => { e.stopPropagation(); if (!blocked) onToggle(field, field.options![on ? 0 : 1]); }}>
            {optionLabel(field, field.options[on ? 1 : 0], type)}
          </button>
          {!on && reason && <div className="hint scope-why">{reason}</div>}
          </>
        );
      }
      // A two-state field is never unset. Silence means the first state is NOT in force -
      // `isSetBack` reads it that way, every count reads it that way - so a read-only view
      // has to say so too. Rendered without a switch (the row detail passes no onToggle) an
      // untouched record showed a dash, which reads as "not decided" for something the study
      // has already decided.
      if (field.toggle && field.options?.length === 2)
        { const shown = optionLabel(field, field.options[inForce(field, value)], type);
          return <span className="badge" title={shown}>{shown}</span>; }
      return value ? <span className="badge" title={optionLabel(field, String(value), type)}>{optionLabel(field, String(value), type)}</span> : <span className="hint"> - </span>;
    }
    case "multienum": {
      const picked = Array.isArray(value) ? (value as string[]) : [];
      if (!picked.length) return <span className="hint"> - </span>;
      return <div className="multi" title={optionLabels(field, picked, type)}>
        {picked.map((o) => <span className="badge" key={o}>{optionLabel(field, o, type)}</span>)}</div>;
    }
    case "scale": {
      // Not rated is not the lowest rating. Drawn as step 1, a feared event nobody has judged
      // yet read "negligible" - and an unset strength read "weak" beside a quantification
      // that takes it as very strong.
      if (typeof value !== "number") return <span className="hint"> - </span>;
      const v = value;
      return <ScaleBadge value={v} max={scaleMax(field)} label={scaleLabel(field, v, type)} positive={field.polarity === "positive"} />;
    }
    case "boolean":
      return <span className="badge">{value ? "yes" : "no"}</span>;
    case "ref":
      if (typeof value === "string" && value) return chip(value);
      return lost.length ? <>{lost.map(gonePill)}</> : <span className="hint"> - </span>;
    case "multiref": {
      const ids = Array.isArray(value) ? (value as string[]) : [];
      if (!ids.length) return lost.length ? <div className="multi">{lost.map(gonePill)}</div> : <span className="hint"> - </span>;
      // Compact in the table: first two, then a count - the full list is in the row detail.
      return (
        <div className="multi">
          {ids.slice(0, 2).map(chip)}
          {lost.map(gonePill)}
          {ids.length > 2 && <span className="chip more" title={ids.map(nameOf).join(", ")}>+{ids.length - 2}</span>}
        </div>
      );
    }
    default:
      return <span>{String(value ?? "") || <span className="hint"> - </span>}</span>;
  }
}

/** A record present but not in play: shown, and visibly set back. Declared in the taxonomy
 *  (dimWhen) rather than decided here - which states are dormant is a property of the
 *  method, not of the table.
 *
 *  This product records the WHOLE published ruleset and sets back what no rule reached, so
 *  a register of a thousand rows is only readable if the difference shows at a glance.
 *  Without it a table says "in scope" and "out of scope" in the same tone. */
function dimPredicate(tax: Taxonomy, typeKey: string): (r: EntityRecord) => boolean {
  const rules = (tax.dimWhen ?? []).filter((d) => d.type === typeKey);
  if (!rules.length) return () => false;
  return (r) => rules.some((d) => d.values.includes(String(r.values[d.field] ?? "")));
}

/** Which registers are folded away, by study and type. Kept out of the study on purpose:
 *  it is how someone is reading right now, not something about the analysis, so it must not
 *  land in an export or in the change record. Module-level, so switching workshop and coming
 *  back does not silently lay every thousand-row register out again. */
const folded = new Set<string>();

function Rating({ field, type, value }: { field: FieldDef; type: EntityTypeDef; value: FieldValue }) {
  if (typeof value !== "number") return <span className="hint"> - </span>;
  const max = scaleMax(field), label = `${value}/${max} · ${scaleLabel(field, value, type)}`;
  return (
    <span className="rate" title={label} aria-label={label}>
      <span className="rate-n">{value}</span>
      <span className="scale">{Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < value ? "on" : ""} style={{ ["--sev" as string]: scaleColor(value, max, field.polarity === "positive") }} />))}</span>
    </span>
  );
}

const THREAT_WIDTH = 170;
/** The computed level and zone, or a dash while one of the four ratings is missing. */
function ThreatOf({ type, record, th }: { type: EntityTypeDef; record: EntityRecord; th: ZoneThresholds }) {
  const level = threatLevel(type, record);
  return level === null ? <span className="hint"> - </span> : <ThreatBadge level={level} zone={zoneOf(level, th)} />;
}

/** A row someone asked to be shown - from the study-wide search, where a hit names a
 *  record that may sit behind a fold, a filter or three screens of charts. `n` makes a
 *  second request for the same record a new one. */
export interface Reveal { id: string; n: number }

export function EntitySection({ type, study, tax, color, draggableRows, renderDetailExtra, headerExtra, hideAdd, reveal }:
  { type: EntityTypeDef; study: Study; tax: Taxonomy; color: string;
    draggableRows?: boolean; renderDetailExtra?: (r: EntityRecord) => ReactNode; headerExtra?: ReactNode; hideAdd?: boolean;
    reveal?: Reveal | null }) {
  const deleteEntity = useStore((s) => s.deleteEntity);
  const updateEntity = useStore((s) => s.updateEntity);
  const dimmed = useMemo(() => dimPredicate(tax, type.key), [tax, type.key]);
  const de = getLanguage() === "de";

  const [expanded, setExpanded] = useState<string | null>(null);
  // The scope switch is the only way in or out of the perimeter now, so the dialog that
  // knows what hangs on a record belongs beside the switch rather than in the row detail.
  const [scopeAsk, setScopeAsk] = useState<EntityRecord | null>(null);
  const [modal, setModal] = useState<{ typeKey: string; record: EntityRecord | null } | null>(null);
  const foldKey = `${study.id}:${type.key}`;
  const [open, setOpen] = useState(() => !folded.has(foldKey));
  const bodyRef = useRef<HTMLDivElement>(null);
  // The body moves sideways with the other registers of the workshop, under one bar, and
  // its heading and column heads stay in view while the rows go by (HScroll.tsx).
  const joinScroll = useHScrollMember();
  const bodyEl = useCallback((el: HTMLDivElement | null) => { bodyRef.current = el; joinScroll(el); }, [joinScroll]);
  const headEl = useHeightVar("--ph", (el) => el.parentElement);
  const fold = () => setOpen((o) => { o ? folded.add(foldKey) : folded.delete(foldKey); return !o; });

  const items = study.entities.filter((e) => e.type === type.key);
  const allCols = threatColumns(type, items) ?? columnFields(type);
  const longFields = type.fields.filter((x) => x.type === "textarea");
  const title = titleField(type);

  // One filter, shared with every other long table - see TableTools.
  // The table's own name, so its arrangement is remembered per study and per type.
  const tableScope = foldScope(study.id, type.key);
  const [layout, setLayout] = useState(() => registerMode.get(tableScope) || "");
  useEffect(() => setLayout(registerMode.get(tableScope) || ""), [tableScope]);
  const compact = layout.includes("c"), side = layout.includes("s");
  const changeMode = (mode:string) => {
    const next = layout.includes(mode) ? layout.replace(mode,"") : layout+mode;
    registerMode.set(tableScope,next);
    setLayout(next);
  };
  const nameOf = useNameOf(tax, study);
  const f = useTableFilter(type, items,
    { onGroupChange: () => setCollapsed(new Set()), nameOf, scope: tableScope, titleOf: (r) => recordTitle(type, r) });
  const { shown, groups, groupField, filtered } = f;
  // What this reader folded away here last time. Kept out of the study on purpose: a fold
  // belongs to whoever is reading, not to the analysis - see viewstate.ts. Grouping by a
  // different field is a different layout, so the axis is part of the name.
  const scope = foldScope(study.id, type.key, groupField?.key ?? "");
  const [collapsed, setCollapsed] = useState<Set<string>>(() => getFolds(scope));
  useEffect(() => { setCollapsed(getFolds(scope)); }, [scope]);
  // Which columns this reader put away. Independent of the grouping axis - the same
  // choice of columns holds however the rows are arranged - so it hangs on the table's
  // own name, and like the folds it stays out of the study.
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => getHiddenColumns(tableScope));
  useEffect(() => { setHiddenCols(getHiddenColumns(tableScope)); }, [tableScope]);
  const cols = allCols.filter((c) => !hiddenCols.has(c.key));
  const isRating = (c: FieldDef) => ratesThreat(type) && (THREAT_FIELDS as readonly string[]).includes(c.key);
  const widthOf = (c: FieldDef) => (isRating(c) ? RATING_WIDTH : registerWidth(c));
  const setColumns = (next: Set<string>) => { setHiddenCols(next); setHiddenColumns(tableScope, next); };
  // Search, facets and grouping belong to the two tables a catalogue fills, and to no
  // other. A row count decided it before, and the reader could not see the rule: the same
  // table carried a search box at nine rows and none at seven, and a two-row table got one
  // because it happened to be wide.
  // A reason for being out of scope is the other thing that is looked for rather than read:
  // "what did we defer?" cuts across a table of any length.
  const reasonF = type.fields.find((x) => x.onlySetBack);
  const reasonOf = (r: EntityRecord) => { const v = reasonF ? String(r.values[reasonF.key] ?? "") : ""; return reasonF && v ? optionLabel(reasonF, v, type) : undefined; };
  const findable = isCatalogTarget(tax, type.key) || items.some((r) => !!reasonOf(r));
  // The threat level is worked out, not entered, so it is a column without a field.
  const threat = ratesThreat(type) ? thresholdsOf(study) : null;
  // The column choice is offered on every table that has columns to choose between. It
  // used to hang on the table's width (wider than 960px of columns), and the reader could
  // not see the rule: one register had the button, the one beside it did not, and "why?"
  // was the only possible reaction. One rule everyone can see.
  const showTools = findable || allCols.length > 2;
  const clearAll = f.clearAll;
  const toggleGroup = (k: string) => setCollapsed((c) => {
    const n = new Set(c); n.has(k) ? n.delete(k) : n.add(k);
    setFolds(scope, n);        // coalesced; a burst of clicks writes once
    return n;
  });

  // Bringing a record into view is done in two steps, because the row has to EXIST before
  // it can be scrolled to: first whatever hides it is undone - a filter that leaves it
  // out, a fold that holds it - and the row is opened; then, once React has drawn it, it
  // is scrolled to and marked for a moment so the eye lands on it among its neighbours.
  // The mark is state, not a class added by hand: the row's className is React's, and the
  // render that opens the row would write over anything put there from outside.
  const [arrived, setArrived] = useState<string | null>(null);
  const revealed = useRef<number>(0);
  const arriveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!reveal || !items.some((r) => r.id === reveal.id)) return;
    // The whole register may be folded away here; a row cannot be shown in a closed panel.
    if (!open) fold();
    if (!shown.some((r) => r.id === reveal.id)) clearAll();
    const g = groups.find((gr) => gr.items.some((r) => r.id === reveal.id));
    if (g && groupField && collapsed.has(g.key)) toggleGroup(g.key);
    setExpanded(reveal.id);
  // The row is looked up by what the reveal names; the list states are read once, when it changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);
  useEffect(() => {
    if (!reveal || expanded !== reveal.id || revealed.current === reveal.n) return;
    const tr = bodyRef.current?.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(reveal.id)}"]`);
    if (!tr) return;
    revealed.current = reveal.n;
    tr.focus({ preventScroll: true });
    tr.scrollIntoView({ block: "center", inline: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    setArrived(reveal.id);
    if (arriveTimer.current) clearTimeout(arriveTimer.current);
    arriveTimer.current = setTimeout(() => setArrived(null), 2400);
  });
  useEffect(() => () => { if (arriveTimer.current) clearTimeout(arriveTimer.current); }, []);

  // Page only after filtering and sorting. A grouped record can occur under
  // several headings, so leave those groups intact with their own fold controls.
  const pageSize = 50;
  const [allRows, setAllRows] = useState(false);
  const [page, setPage] = useState(0);
  const paged = !groupField && shown.length > pageSize;
  const pages = Math.ceil(shown.length / pageSize);
  const currentPage = Math.max(0, Math.min(page, pages - 1));
  const start = currentPage * pageSize;
  const visible = paged && !allRows ? shown.slice(start, start + pageSize) : shown;
  useEffect(() => setPage(0), [f.query, f.sel, f.sort, f.groupKey]);
  useEffect(() => {
    if (!reveal || revealed.current === reveal.n || !paged || allRows) return;
    const index = shown.findIndex(r => r.id === reveal.id);
    if (index >= 0) setPage(Math.floor(index / pageSize));
  }, [reveal, shown, paged, allRows]);
  const turn = (next: number) => {
    setAllRows(next < 0);
    setPage(Math.max(0, next));
    const panel = bodyRef.current?.parentElement;
    if (panel) panel.scrollIntoView({block:"start"});
  };
  const firstGroup = groups.find(g => g.items.length && !(groupField && collapsed.has(g.key)));
  const refTargets = (typeKey: string) => study.entities.filter((e) => e.type === typeKey);
  const missingReq = type.fields.find((f) => f.type === "ref" && f.required && refTargets(f.refType ?? "").length === 0);
  const targetLabel = missingReq ? missingReq.refType ? typeNameOf(tax, missingReq.refType) : "entity" : "";
  // Name BOTH ends. The field a reference sits in is usually named after the type it
  // points at, so "Create a Business Asset first - required by \u201cBusiness Asset\u201d" told the
  // reader the same word twice and left them to work out who was asking. The record they
  // are trying to make is the missing half, and the field is only worth naming where it
  // is called something else.
  const blockField = missingReq ? fieldLabel(missingReq, type) : "";
  // The German reading builds the sentence WITHOUT an article in front of the type name:
  // a template cannot know that "Geschäftswert" takes "einen" and "Anforderung" takes
  // "eine", and "braucht ein Geschäftswert" is what guessing produces.
  const addBlocked = !missingReq ? null
    : blockField === targetLabel
      ? tr("ui.entitysection.needs-first", "A {0} refers to a {1} - create one of those first.")
          .replace("{0}", typeLabel(type)).replace("{1}", targetLabel)
      : tr("ui.entitysection.needs-first-field", "A {0} refers to a {1} for \u201c{2}\u201d - create one of those first.")
          .replace("{0}", typeLabel(type)).replace("{1}", targetLabel).replace("{2}", blockField);

  /** One column head: the label, its state, and the press that changes it. */
  const sortableHead = (key: string, label: string) => {
    const on = f.sort?.key === key ? f.sort.dir : null;
    const next = !on ? tr("ui.entitysection.sort-asc", "Sort by {0}, lowest first")
      : on === "asc" ? tr("ui.entitysection.sort-desc", "Sort by {0}, highest first")
      : tr("ui.entitysection.sort-off", "Back to the order {0} was written in");
    return (
      <th key={key} className={"sortable" + (on ? " sorted " + on : "")}
        aria-sort={on === "asc" ? "ascending" : on === "desc" ? "descending" : "none"}
        title={next.replace("{0}", label)} onClick={() => f.toggleSort(key)}>
        {label}<span className="th-sort" aria-hidden="true">{on === "asc" ? "\u2191" : on === "desc" ? "\u2193" : "\u2195"}</span>
      </th>
    );
  };

  // Open a linked entity from ANOTHER workshop (or type) in the modal popup.
  const openEntity = (id: string) => { const r = study.entities.find((e) => e.id === id); if (r) setModal({ typeKey: r.type, record: r }); };

  return (
    <>
    <div data-density={compact?"compact":"regular"} className={"panel ws-accent" + (open ? "" : " folded")} style={{ ["--ws-color" as string]: color, marginBottom: 20 }}>
      <div className="panel-head" ref={headEl}>
        {/* The heading is the switch: a workshop holding several registers of a thousand
            rows is unreadable if every one of them is always laid out in full. */}
        <button className="panel-fold" aria-expanded={open} onClick={fold}
          title={open ? `Fold ${typeLabelPlural(type).toLowerCase()} away` : `Show ${typeLabelPlural(type).toLowerCase()}`}>
          <Icon.chevron />
        </button>
        <h3 onClick={fold} style={{ cursor: "pointer" }}>{typeLabelPlural(type)}</h3>
        <span className="badge" title={filtered ? `${shown.length} shown of ${items.length}` : undefined}>{filtered ? `${shown.length} / ${items.length}` : items.length}</span>
        <span className="spacer" />
        {open && type.key==="requirement" && <div className="reg-options">
          <button className="btn sm" aria-pressed={compact} onClick={()=>changeMode("c")}>{de?"Kompakt":"Compact"}</button>
          <button className="btn sm" aria-pressed={side} onClick={()=>changeMode("s")}>{de?"Seitenansicht":"Side panel"}</button>
        </div>}
        {open && paged && <div className="register-pages">
          <button className="btn sm" aria-label={tr("ui.pages.prev", "Previous page")} disabled={allRows || !currentPage}
            onClick={() => turn(currentPage - 1)}>‹</button>
          <select aria-label={tr("ui.pages.range", "Rows")} value={allRows ? -1 : currentPage}
            onChange={e => turn(Number(e.target.value))}>
            {Array.from({ length: pages }, (_, i) =>
              <option key={i} value={i}>{i * pageSize + 1}–{Math.min((i + 1) * pageSize, shown.length)}</option>)}
            <option value={-1}>{tr("ui.pages.all", "Show all")}</option>
          </select>
          <button className="btn sm" aria-label={tr("ui.pages.next", "Next page")} disabled={allRows || currentPage >= pages - 1}
            onClick={() => turn(currentPage + 1)}>›</button>
        </div>}
        {open && headerExtra}
        {open && !hideAdd && (
          <button className="btn sm primary" disabled={!!addBlocked} title={addBlocked ?? undefined}
            onClick={() => setModal({ typeKey: type.key, record: null })}>
            <Icon.plus /> {typeLabel(type)}
          </button>
        )}
      </div>

      {/* Not `warn`: nothing has gone wrong. This is the order the method works in, said
          before the reader presses a button that would refuse them. */}
      {open && addBlocked && <div style={{ padding: "12px 16px 0" }}><div className="guide">{addBlocked}</div></div>}

      {open && showTools && <TableTools type={type} f={f} tax={tax} find={findable} columns={{
        fields: allCols, hidden: new Set(allCols.filter((c) => hiddenCols.has(c.key)).map((c) => c.key)),
        toggle: (key) => { const n = new Set(hiddenCols); n.has(key) ? n.delete(key) : n.add(key); setColumns(n); },
        showAll: () => setColumns(new Set()),
      }} />}

      {open && <div className="panel-body" ref={bodyEl}>
        {items.length === 0 ? (
          // An empty table used to state the absence and stop there. On a study somebody
          // has just created, that is every panel on the screen - the one moment where
          // the reader most needs to be told what the next act is. Where the button is
          // there, name it; where it is refused, the line above already says why.
          <div className="empty" style={{ padding: "28px 16px" }}>
            {hideAdd || addBlocked
              ? tr("ui.entitysection.none-yet", "None yet.")
              : tr("ui.entitysection.none-yet-add", "None yet - \u201c{0}\u201d above adds the first.")
                  .replace("{0}", typeLabel(type))}
          </div>
        ) : shown.length === 0 ? (
          <div className="empty" style={{ padding: "28px 16px" }}>
            {tr('ui.entitysection.nothing-matches', 'Nothing matches.')} <button className="btn ghost sm" onClick={clearAll}>{tr('ui.entitysection.clear-filters', 'Clear filters')}</button>
          </div>
        ) : (
          <table className="tbl tbl-cols" style={{ minWidth: groupMinWidth(tax, type.group, cols) + (threat ? THREAT_WIDTH : 0) }}>
            {/* The name column takes what the value columns leave. It used to be a percentage
                with an empty column absorbing the remainder, which left a headerless gap -
                103px on a register with five value columns, 403px on one with three - so
                every table ended somewhere else. Under a FIXED layout neither an auto column
                nor `calc(100% - …)` absorbs it: the percentage does not resolve against the
                table's width and the leftover simply stays unallocated. The table is laid out
                automatically instead, where the widths below are hints and the name column
                takes the rest. */}
            <colgroup>
              {/* No width on the name: under a fixed layout the unsized column takes what the
                  sized ones leave, so it grows with the window and there is no dead gutter. */}
              <col />
              {threat && <col style={{ width: THREAT_WIDTH }} />}
              {cols.map((c) => <col key={c.key} style={{ width: widthOf(c) }} />)}
            </colgroup>
            <thead>
              {/* A column head orders the table. Three steps - up, down, back to the order
                  the records were written in - and the head says which state it is in, so
                  a sorted table is never mistaken for the order somebody entered. */}
              <tr>
                {sortableHead(title, (() => { const f = type.fields.find((x) => x.key === title); return f ? fieldLabel(f, type) : "Name"; })())}
                {threat && <th>{tr("ui.threatmap.level", "Threat level")}</th>}
                {cols.map((c) => sortableHead(c.key, fieldLabel(c, type)))}
              </tr>
            </thead>
            {groups.map((g) => (
            <tbody key={g.key || "_"} className={groupField ? "grouped" : undefined}>
              {groupField && (
                <tr className="group-row" onClick={() => toggleGroup(g.key)}>
                  <th colSpan={cols.length + 1 + (threat ? 1 : 0)}>
                    <span className={"caret" + (collapsed.has(g.key) ? "" : " open")}><Icon.chevron /></span>
                    {g.key || <span className="hint">
                      {groupField.refType ? `no ${refTypeLabel(tax, groupField)} named` : `no ${groupField.label.toLowerCase()}`}
                    </span>}
                    <span className="badge">{g.items.length}</span>
                  </th>
                </tr>
              )}
              {(!groupField ? visible : collapsed.has(g.key) ? [] : g.items).map((r, rowIndex) => {
                const isOpen = expanded === r.id;
                const detail = isOpen && <EntityDetail type={type} record={r} tax={tax} study={study} color={color}
                            onEdit={() => setModal({ typeKey: type.key, record: r })}
                            onDelete={() => deleteEntity(r.id)} onOpenEntity={openEntity}
                            extra={renderDetailExtra ? renderDetailExtra(r) : null} />;
                return (
                  <Fragment key={r.id}>
                    <tr className={"row-clickable" + (isOpen ? " expanded" : "") + (draggableRows ? " row-drag" : "") + (dimmed(r) ? " row-dim" : "") + (arrived === r.id ? " row-revealed" : "")}
                      data-id={r.id} tabIndex={-1}
                      onClick={() => setExpanded(isOpen ? null : r.id)}>
                      <td>
                        <div className="name">
                          {draggableRows && <span className="drag-grip" draggable title={tr("ui.chain.drag", "Drag to a tactic")}
                            onDragStart={e => { e.dataTransfer.setData("text/plain", r.id); e.dataTransfer.effectAllowed = "move"; }}>⠿</span>}
                          <button type="button" className={"caret row-open" + (isOpen ? " open" : "")}
                            aria-expanded={isOpen} aria-label={recordTitle(type, r)}
                            tabIndex={g === firstGroup && rowIndex === 0 ? 0 : -1}
                            onKeyDown={e => {
                              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                              e.preventDefault();
                              const buttons = Array.from(bodyRef.current!.querySelectorAll<HTMLButtonElement>(".row-open"));
                              const next = buttons[buttons.indexOf(e.currentTarget) + (e.key === "ArrowDown" ? 1 : -1)];
                              if (next) {
                                next.focus({preventScroll:true});
                                next.scrollIntoView({block:"center",inline:"nearest"});
                              }
                            }}><Icon.chevron /></button>
                          {recordTitle(type, r)}
                        </div>
                        {type.key === "requirement" && <div className="req-summary">
                          {["ref_id", "umsetzung"].map(k => {
                            const field = type.fields.find(f => f.key === k);
                            const v = r.values[k];
                            if (!field || !v || hiddenCols.has(k)) return null;
                            return <span key={k}>{k === "ref_id" ? String(v) :
                              fieldLabel(field, type) + " · " + optionLabel(field, String(v), type)}</span>;
                          })}
                        </div>}
                        {/* Keep the full catalogue text available at every column width. */}
                        {r.values.ref_id
                          ? typeof r.values.description === "string" && r.values.description
                            ? <RichText className="desc" text={r.values.description} clamp /> : null
                          : longFields.map((x) => typeof r.values[x.key] === "string" && String(r.values[x.key]).trim()
                            ? <RichText key={x.key} className="desc" text={String(r.values[x.key])} clamp /> : null)}
                      </td>
                      {threat && <td><ThreatOf type={type} record={r} th={threat} /></td>}
                      {cols.map((c) => <td key={c.key} data-done={c.key==="umsetzung"?String(r.values[c.key]):undefined}>{isRating(c) ? <Rating field={c} type={type} value={r.values[c.key] ?? null} /> : <FieldValueView field={c} type={type} value={r.values[c.key] ?? null} tax={tax} study={study} recordId={r.id}
                        onOpen={openEntity} toggleBlocked={setBackBlocked(tax, study, r)} reason={c.toggle ? reasonOf(r) : undefined}
                        onToggle={(f, next) => {
                          // Out of the perimeter is the direction with consequences: what
                          // cannot stand without this record goes too, and what would be
                          // left pointing at it has to be named. Coming back IN never
                          // conflicts with anything, so that stays one click. And where
                          // nothing hangs off the record the dialog would have nothing to
                          // say, so it does not appear.
                          const out = next === f.options?.[0];
                          const ch = out ? scopeChange(tax, study, r.id) : null;
                          if (ch && (ch.carried.length > 1 || ch.blocked.length || ch.weakened.length)) {
                            setScopeAsk(r);
                            return;
                          }
                          updateEntity(r.id, { ...r.values, [f.key]: next }, `${fieldLabel(f, type)}: ${optionLabel(f, next, type)}`);
                        }} />}</td>)}
                    </tr>
                    {isOpen && (side ? createPortal(
                      <aside className="record-side" aria-label={recordTitle(type,r)}
                        onKeyDown={e=>{if(e.key==="Escape") {e.stopPropagation();setExpanded(null);bodyRef.current?.querySelector<HTMLButtonElement>(".row-open.open")?.focus({preventScroll:true})}}}>
                        <header><strong>{String(r.values.ref_id || "")} · {recordTitle(type,r)}</strong>
                          <button className="btn sm" autoFocus aria-label={de?"Schließen":"Close"} onClick={()=>{setExpanded(null);bodyRef.current?.querySelector<HTMLButtonElement>(".row-open.open")?.focus({preventScroll:true})}}>×</button></header>
                        {detail}
                      </aside>,document.body,r.id) :
                      <tr className="detail-row">
                        <td colSpan={cols.length + 1 + (threat ? 1 : 0)}>{detail}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
            ))}
          </table>
        )}
      </div>}

      {scopeAsk && <ScopeDialog record={scopeAsk} tax={tax} study={study} onClose={() => setScopeAsk(null)} />}
      {modal && <EntityModal type={getType(tax, modal.typeKey)!} tax={tax} study={study} record={modal.record} onClose={() => setModal(null)} />}
    </div>
    </>
  );
}

/** What disabling a record would do, shown before it is done.
 *
 *  Three lists, no prose: what is in use here (and therefore refuses), what goes with it,
 *  what stays with one reason fewer. Each entry is a box carrying the record, its type and
 *  the field it hangs on - a sentence would say the same and be read less carefully. */
function ScopeDialog({ record, tax, study, onClose }:
  { record: EntityRecord; tax: Taxonomy; study: Study; onClose: () => void }) {
  const setScope = useStore((s) => s.setScope);
  const change = scopeChange(tax, study, record.id);
  const inPlay = !isSetBack(tax, record);
  const typeOf = (r: EntityRecord) => typeNameOf(tax, r.type);
  const title = (r: EntityRecord) => { const t = getType(tax, r.type); return t ? recordTitle(t, r) : r.id; };
  useDismissOnEscape(true, onClose);

  const boxes = (items: { record: EntityRecord; note?: string }[], tone: string, cap = 10) => (
    <div className="dep-grid">
      {items.slice(0, cap).map((x, i) => (
        <div className={"dep " + tone} key={`${x.record.id}-${i}`}>
          <b>{title(x.record)}</b>
          <span>{typeOf(x.record)}{x.note ? ` · ${x.note}` : ""}</span>
        </div>
      ))}
      {items.length > cap && <div className={"dep " + tone + " more"}>{tn("ui.entitysection.more", items.length - cap, "+{0} more", "+{0} more")}</div>}
    </div>
  );

  const others = change.carried.filter((r) => r.id !== record.id);
  const blocked = change.blocked.map((b) => ({ record: b.record, note: b.field }));
  const weak = change.weakened.map((w) => ({ record: w.record,
    note: `${w.field}: ` + (w.left === 0
      ? tr("ui.entitysection.none-left", "none left")
      : tn("ui.entitysection.n-others", w.left, "{0} other", "{0} others")) }));

  return (
    <Overlay onClose={onClose}>
      <div className="modal-lg scope-dlg" style={{ maxWidth: 620 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-lg-head">
          <h3>{inPlay
            ? <Sentence k="ui.entitysection.disable-record" en="Disable {0}"
                parts={[<span className="scope-name">{title(record)}</span>]} />
            : <Sentence k="ui.entitysection.enable-record" en="Enable {0}"
                parts={[<span className="scope-name">{title(record)}</span>]} />}</h3>
        </div>
        <div className="modal-lg-body">
          {!inPlay ? (
            <p className="scope-lead">{tr('ui.entitysection.counts-again-everywhere', 'Counts again everywhere.')}</p>
          ) : blocked.length ? (
            <>
              <p className="scope-lead warn">{tn("ui.entitysection.currently-in-use", blocked.length,
                "Currently in use by {0} record", "Currently in use by {0} records")}</p>
              {boxes(blocked, "block")}
              {/* Standing in the way is a judgement about the perimeter, not a technical
                  impossibility - so it can be overruled, the way a delete can. What it
                  costs is said first: the ones in the way go too, and whatever stands in
                  THEIR way after that, or the same contradiction reappears one step out. */}
              {/* Says what the number on the button means, and nothing else. The count is
                  larger than the list above because taking those out can be refused in
                  turn, and that refusal is lifted with them. */}
              <p className="scope-lead"><Sentence k="ui.entitysection.taking-it-out-anyway"
                en="Taking it out anyway takes {0} with it - {1} records in all."
                parts={[tn("ui.entitysection.that-one", blocked.length, "that one", "those {0}"),
                        String(change.forced.length)]} /></p>
            </>
          ) : (
            <>
              {others.length > 0 && (
                <>
                  <p className="scope-h">{tn("ui.entitysection.disabled-with-it", others.length,
                    "Disabled with it ({0})", "Disabled with it ({0})")}</p>
                  {boxes(others.map((r) => ({ record: r })), "carry")}
                </>
              )}
              {weak.length > 0 && (
                <>
                  {/* Not "still used elsewhere": some of these lose their last link in the
                      field named and keep standing for another reason entirely. "Affected"
                      is what they have in common; the box says the rest. */}
                  <p className="scope-h">{tn("ui.entitysection.also-affected", weak.length,
                    "Also affected ({0})", "Also affected ({0})")}</p>
                  {boxes(weak, "weak", 6)}
                </>
              )}
              {!others.length && !weak.length && <p className="scope-lead">{tr('ui.entitysection.nothing-else-is-affected', 'Nothing else is affected.')}</p>}
              {!change.possible && <p className="scope-lead warn">{tr('ui.entitysection.a-type-involved-has', 'A type involved has no switch in this taxonomy.')}</p>}
            </>
          )}
        </div>
        <div className="modal-lg-foot">
          <span className="spacer" />
          <button className="btn ghost sm" onClick={onClose}>{tr('ui.entitysection.cancel', 'Cancel')}</button>
          {inPlay && blocked.length > 0 && change.possible && (
            <button className="btn sm danger" onClick={() => {
              setScope(change.forced.map((r) => r.id), false,
                `Out of scope with ${change.forced.length - 1} dependent record${change.forced.length === 2 ? "" : "s"}, over ${blocked.length} in use`);
              onClose();
            }}>
              <Icon.ban /> {tn("ui.entitysection.out-of-scope-anyway", change.forced.length,
                "Out of scope anyway ({0})", "Out of scope anyway ({0})")}
            </button>
          )}
          {/* Not shown beside the override: a dead button next to a live one asks the reader
              to work out why one of them is grey. Where the refusal cannot be lifted at all -
              a type without a switch - it stays, disabled, because then there IS nothing else. */}
          {!(inPlay && blocked.length > 0 && change.possible) && (
          <button className={"btn sm " + (inPlay ? "danger" : "primary")}
            disabled={inPlay && (blocked.length > 0 || !change.possible)}
            onClick={() => {
              if (inPlay) setScope(change.carried.map((r) => r.id), false, others.length ? `Disabled with ${others.length} dependent record${others.length === 1 ? "" : "s"}` : "Disabled");
              else setScope([record.id], true, "Enabled");
              onClose();
            }}>
            {/* The count is what WILL happen; with the action refused there is nothing to
                count, and a disabled button reading "Disable 4" reads like a threat. */}
            {inPlay
              ? <><Icon.ban /> {tr("ui.entitysection.disable", "Disable")}{others.length && !blocked.length ? ` ${change.carried.length}` : ""}</>
              : tr("ui.entitysection.enable", "Enable")}
          </button>
          )}
        </div>
      </div>
    </Overlay>
  );
}

// Deleting asks the same question as disabling and answers it destructively. The warning
// and the store read the SAME traversal (domain/scope.ts), so what is listed here is what
// will happen - a warning derived separately would eventually describe something else.
function DeleteDialog({ record, tax, study, onConfirm, onClose }:
  { record: EntityRecord; tax: Taxonomy; study: Study; onConfirm: () => void; onClose: () => void }) {
  const change = deleteChange(tax, study, record.id);
  const typeOf = (r: EntityRecord) => typeNameOf(tax, r.type);
  const title = (r: EntityRecord) => { const t = getType(tax, r.type); return t ? recordTitle(t, r) : r.id; };
  useDismissOnEscape(true, onClose);

  const boxes = (items: { record: EntityRecord; note?: string }[], tone: string, cap = 10) => (
    <div className="dep-grid">
      {items.slice(0, cap).map((x, i) => (
        <div className={"dep " + tone} key={`${x.record.id}-${i}`}>
          <b>{title(x.record)}</b>
          <span>{typeOf(x.record)}{x.note ? ` · ${x.note}` : ""}</span>
        </div>
      ))}
      {items.length > cap && <div className={"dep " + tone + " more"}>{tn("ui.entitysection.more", items.length - cap, "+{0} more", "+{0} more")}</div>}
    </div>
  );

  const others = change.removed.filter((r) => r.id !== record.id);
  const lost = [
    ...change.cleared.map((c) => ({ record: c.record,
      note: `${c.field}: ` + tr("ui.entitysection.emptied", "emptied") })),
    ...change.shortened.map((c) => ({ record: c.record,
      note: `${c.field}: ` + (c.left === 0
        ? tr("ui.entitysection.none-left", "none left")
        : tn("ui.entitysection.n-left", c.left, "{0} left", "{0} left")) })),
  ];

  return (
    <Overlay onClose={onClose}>
      <div className="modal-lg scope-dlg" style={{ maxWidth: 620 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-lg-head">
          <h3>{tr('ui.entitysection.delete', 'Delete')} <span className="scope-name">{title(record)}</span></h3>
        </div>
        <div className="modal-lg-body">
          {others.length > 0 ? (
            <>
              <p className="scope-lead warn">{tn("ui.entitysection.deleted-with-it", others.length,
                "Deleted with it ({0}) - this cannot be undone", "Deleted with it ({0}) - this cannot be undone")}</p>
              {boxes(others.map((r) => ({ record: r })), "block")}
            </>
          ) : lost.length > 0 ? (
            <p className="scope-lead">{tr('ui.entitysection.this-record-alone-is', 'This record alone is deleted.')}</p>
          ) : null}
          {lost.length > 0 && (
            <>
              {/* These keep standing; what they lose is the LINK to the record being
                  deleted. "Loses a reference to it" read as though the deleted record were
                  losing something - the relation the wrong way round, over a list of other
                  records. The subject has to be the list. */}
              <p className="scope-h">{tn("ui.entitysection.these-stay-and-lose", lost.length,
                "These stay, and lose their link to it ({0})", "These stay, and lose their link to it ({0})")}</p>
              {boxes(lost, "weak", 6)}
            </>
          )}
          {/* Say what WILL happen, not two things that will not. "Nothing else is deleted.
              Nothing else is affected." is a pair of negations followed by advice, and a
              reader looking at it learns nothing about their own study. */}
          {!others.length && !lost.length && (
            <p className="scope-lead">{tr('ui.entitysection.nothing-in-the-study', 'Nothing in the study refers to it. Deleting removes this one record, and the deletion is recorded.')}</p>
          )}
          <p className="scope-lead">{tr('ui.entitysection.to-keep-the-record', 'To keep the record and its judgement out of the figures, disable it instead.')}</p>
        </div>
        <div className="modal-lg-foot">
          <span className="spacer" />
          <button className="btn ghost sm" onClick={onClose}>{tr('ui.entitysection.cancel', 'Cancel')}</button>
          <button className="btn sm danger" onClick={() => { onConfirm(); onClose(); }}>
            <Icon.trash /> {tr("ui.entitysection.delete", "Delete")}{others.length ? ` ${change.removed.length}` : ""}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

// Inline expandable detail. Linked entities (refs + referenced-by) are
// clickable → open in the popup (used to reach items from other workshops).
function EntityDetail({ type, record, tax, study, color, onEdit, onDelete, onOpenEntity, extra }: {
  type: EntityTypeDef; record: EntityRecord; tax: Taxonomy; study: Study; color: string;
  onEdit: () => void; onDelete: () => void; onOpenEntity: (id: string) => void; extra?: ReactNode;
}) {
  const [histOpen, setHistOpen] = useState(false);
  const [delAsk, setDelAsk] = useState(false);
  const [openRels, setOpenRels] = useState<Set<string>>(new Set());
  const title = titleField(type);
  const scalarFields = type.fields.filter((f) => f.key !== title && f.type !== "textarea" && f.type !== "ref" && f.type !== "multiref");
  const scaleFields = scalarFields.filter((f) => f.type === "scale");
  const otherScalars = scalarFields.filter((f) => f.type !== "scale");
  const relFields = refFields(type);
  const descFields = type.fields.filter((f) => f.type === "textarea");

  const linkChip = (id: string) => {
    const r = study.entities.find((e) => e.id === id);
    const t = r && getType(tax, r.type);
    return (
      <button className="chip link" key={id} onClick={() => onOpenEntity(id)} title={r && t ? recordTitle(t, r) : ""}>
        {r && t ? recordTitle(t, r) : " - "}
      </button>
    );
  };

  // What points at this record, grouped by WHO points and THROUGH WHICH relation. An
  // asset a hundred requirements name is a wall of chips as one flat list; as "Requirements
  // - applies to (93)" it is a sentence, and the hundred are one press away.
  const backGroups = new Map<string, { type: EntityTypeDef; rel: string; ids: string[] }>();
  for (const e of study.entities) {
    const et = getType(tax, e.type);
    if (!et || e.id === record.id) continue;
    for (const f of refFields(et)) {
      const v = e.values[f.key];
      const ids = f.type === "multiref" ? (Array.isArray(v) ? (v as string[]) : []) : v ? [v as string] : [];
      if (!ids.includes(record.id)) continue;
      const rel = fieldRelation(f, et);
      const key = `${et.key}::${rel}`;
      const g = backGroups.get(key);
      if (g) g.ids.push(e.id);
      else backGroups.set(key, { type: et, rel, ids: [e.id] });
    }
  }
  const incoming = [...backGroups.values()].sort((a, b) => b.ids.length - a.ids.length);

  return (
    <div className="detail">
      <div className="detail-actions">
        <span className="d-sub" style={{ margin: 0, flex: 1 }}>{tr('ui.entitysection.details', 'Details')}</span>
        <button className="btn sm" style={{ background: `color-mix(in oklch, ${color} 20%, transparent)`, borderColor: `color-mix(in oklch, ${color} 45%, transparent)`, color: "var(--fg)" }} onClick={onEdit}><Icon.edit /> {tr('ui.entitysection.edit', 'Edit')}</button>
        {/* No second door into the perimeter. Scope is one state with one rule, and the
            switch in the table carries it - including the dialog, when something hangs on
            the record. A button here would be the same field with a different name and a
            different rule, which is what it had become. */}
        <button className="btn sm danger" onClick={() => setDelAsk(true)}><Icon.trash /> {tr('ui.entitysection.delete', 'Delete')}</button>
      </div>
      {delAsk && <DeleteDialog record={record} tax={tax} study={study}
        onConfirm={onDelete} onClose={() => setDelAsk(false)} />}
      {record.source && <div className="ent-source" style={{ marginBottom: 8 }} title={tr('ui.entitysection.extracted-from-this-source', 'Extracted from this source')}><Icon.doc /> {record.source}</div>}
      {descFields.map((f) => {
        const v = record.values[f.key];
        if (typeof v !== "string" || !v.trim()) return null;
        const text = <RichText className="d-desc" text={v} />;
        // A second long text says which one it is; the first is the description.
        return f === descFields[0] && descFields.length === 1 && f.key === "description" ? <div key={f.key}>{text}</div>
          : <div className="long-field" key={f.key}><span className="d-k">{fieldLabel(f, type)}</span>{text}</div>;
      })}
      {extra && <div className="detail-extra">{extra}</div>}
      {scaleFields.length > 0 && (
        <div className="d-scales">
          {scaleFields.map((f) => {
            const v = record.values[f.key];
            return (
              <div className="d-scale-row" key={f.key}>
                <span className="d-k">{fieldLabel(f, type)}</span>
                {typeof v === "number"
                  ? <ScaleBars value={v} max={scaleMax(f)} label={scaleLabel(f, v, type)} positive={f.polarity === "positive"} />
                  : <span className="hint"> - </span>}
              </div>
            );
          })}
          {ratesThreat(type) && (
            <div className="d-scale-row">
              <span className="d-k">{tr("ui.threatmap.level", "Threat level")}</span>
              <ThreatOf type={type} record={record} th={thresholdsOf(study)} />
            </div>
          )}
        </div>
      )}
      <div className="detail-grid">
        {otherScalars.filter((f) => !f.onlySetBack || isSetBackIn(type, record)).map((f) => (
          <div className="d-item" key={f.key}>
            <span className="d-k">{fieldLabel(f, type)}</span>
            <div className="d-v"><FieldValueView field={f} value={record.values[f.key] ?? null} tax={tax} study={study} type={type} recordId={record.id} /></div>
          </div>
        ))}
        {relFields.map((f) => {
          const v = record.values[f.key];
          const ids = f.type === "multiref" ? (Array.isArray(v) ? (v as string[]) : []) : v ? [v as string] : [];
          return (
            <div className="d-item" key={f.key}>
              <span className="d-k">{fieldLabel(f, type)}</span>
              <div className="d-v multi">{ids.length ? ids.map(linkChip) : <span className="hint"> - </span>}</div>
            </div>
          );
        })}
      </div>
      {incoming.length > 0 && (
        <div className="detail-rels">
          <span className="d-sub">{tr('ui.entitysection.referenced-by', 'Referenced by')}</span>
          {incoming.map((g) => {
            const key = `${g.type.key}::${g.rel}`;
            const all = openRels.has(key);
            const shown = all ? g.ids : g.ids.slice(0, BACKREF_PREVIEW);
            return (
              <div className="d-rel-group" key={key}>
                <div className="d-rel-head">
                  <span className="d-rel-what">{g.ids.length === 1 ? typeLabel(g.type) : typeLabelPlural(g.type)}</span>
                  <span className="d-rel-how">{g.rel} &rarr;</span>
                  <span className="badge">{g.ids.length}</span>
                </div>
                <div className="multi">
                  {shown.map(linkChip)}
                  {g.ids.length > shown.length && (
                    <button type="button" className="chip more"
                      onClick={() => setOpenRels((o) => { const n = new Set(o); n.add(key); return n; })}>
                      +{g.ids.length - shown.length} more
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {(() => {
        const hist = entryOf(study.log, record.id);
        return hist.length > 0 && (
          <button className="hist-btn" onClick={() => setHistOpen(true)}>
            <span className="d-sub" style={{ margin: 0 }}>{tr('ui.entitysection.change-history', 'Change history')}</span>
            <span className="hist-count">{hist.length}</span>
            <IntegrityBadge study={study} entityId={record.id} />
            <span className="hist-view">{tr('ui.entitysection.view', 'View →')}</span>
          </button>
        );
      })()}
      {histOpen && <ChangeHistoryModal tax={tax} study={study} record={record} onClose={() => setHistOpen(false)} />}
      <div className="detail-meta mono">{tr("ui.detail.updated", "Updated")} {new Date(record.updatedAt).toLocaleString()}</div>
    </div>
  );
}
