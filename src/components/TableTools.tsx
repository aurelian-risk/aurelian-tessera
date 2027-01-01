// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// One filter, used by every long table.
//
// The first version laid every facet out as a row of chips. That reads well for three
// values and badly for thirty: a register of a thousand rows carried more filter than
// table, and the table it was meant to serve started below the fold. Here a facet is a
// menu that says its name and how many of its values are picked; opening it shows the
// values with their counts. Nothing is hidden - a picked value is visible on the button
// itself - and the whole toolbar is one line until it needs two.
//
// The state and the filtering live in useTableFilter, so a view that is not a plain
// entity table (the coverage matrix, say) gets the same behaviour by calling one hook.
import { useMemo, useRef, useState, useEffect, type RefObject } from "react";
import { getLanguage, t as tr } from "../domain/i18n";
import { savedFilter, getGroupKey, setGroupKey as storeGroupKey, getSort, setSort as storeSort } from "../domain/viewstate";
import type { EntityRecord, EntityTypeDef, FieldDef, FieldValue, Study, Taxonomy } from "../domain/types";
import { fieldLabel, getType, optionLabel, recordTitle, scaleLabel, typeLabelPlural } from "../domain/taxonomy";
import { facetsOf, countFacets, filterItems, groupItems, sortItems, activeCount, type Selection, type Sort } from "../domain/tablefilter";
import { AnchoredMenu, Icon, useDismissOnEscape } from "./ui";

/** Who a reference points at, by title. Without one, references read as nothing and are
 *  not offered - which is what every caller got before there was a way to resolve them. */
export type NameOf = (id: string) => string;

/** How a value READS in a table - a scale as its label, not its number. Filtering and
 *  searching go by this, so a chip always says what the row says. A list, because a field
 *  can point at several records; see the note in tablefilter.ts. */
export function displayValue(f: FieldDef, v: FieldValue, nameOf?: NameOf): string[] {
  if (v == null || v === "") return [];
  switch (f.type) {
    case "scale": return typeof v === "number" ? [scaleLabel(f, v)] : [];
    case "boolean": return [v ? "yes" : "no"];
    case "multienum": return Array.isArray(v) ? v.map((o) => optionLabel(f, String(o))) : [];
    case "ref": return nameOf ? [nameOf(String(v))].filter(Boolean) : [];
    case "multiref": return nameOf && Array.isArray(v)
      ? (v as string[]).map((id) => nameOf(String(id))).filter(Boolean) : [];
    default: return [String(v)];
  }
}

/** One title lookup for the whole study, so resolving a column of references is a map
 *  read per cell rather than a scan of every record. */
export function useNameOf(tax: Taxonomy, study: Study): NameOf {
  return useMemo(() => {
    const names = new Map<string, string>();
    for (const r of study.entities) {
      const t = getType(tax, r.type);
      if (t) names.set(r.id, recordTitle(t, r));
    }
    return (id: string) => names.get(id) ?? "";
  }, [tax, study.entities]);
}

export interface TableFilter {
  scope?: string;
  preset?: string;
  snapshot: string;
  remember: (value:string) => void;
  restore: () => void;
  query: string; setQuery: (s: string) => void;
  sel: Selection; toggleFacet: (key: string, value: string) => void;
  groupKey: string; setGroupKey: (k: string) => void;
  facets: ReturnType<typeof countFacets>;
  shown: EntityRecord[];
  groupField: FieldDef | null;
  groups: ReturnType<typeof groupItems>;
  /** Which column the table is ordered by, or null for the order it was written in. */
  sort: Sort | null;
  /** Cycle one column: ascending → descending → back to the written order. */
  toggleSort: (key: string) => void;
  filtered: boolean;
  clearAll: () => void;
  total: number;
}

export function useTableFilter(type: EntityTypeDef, items: EntityRecord[],
  opts?: { onGroupChange?: () => void; nameOf?: NameOf; scope?: string;
    /** How a row READS, for ordering by the title column. */
    titleOf?: (r: EntityRecord) => string }): TableFilter {
  const { onGroupChange, nameOf, scope, titleOf } = opts ?? {};
  const display = useMemo<(f: FieldDef, v: FieldValue) => string[]>(
    () => (f, v) => displayValue(f, v, nameOf), [nameOf]);
  // A preset is applied only on request, never just by reopening the study.
  const [preset, setPreset] = useState(() => scope ? savedFilter.get(scope) : undefined);
  useEffect(() => setPreset(scope ? savedFilter.get(scope) : undefined), [scope]);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<Selection>({});
  // How the table is ARRANGED comes back with the reader; what it is filtered to does not.
  // A table that silently holds fewer rows than it has, because of a facet set on a
  // previous visit, is a trap - see viewstate.ts.
  const [groupKey, setGroupKeyRaw] = useState(() => (scope ? getGroupKey(scope) : ""));
  const [sort, setSortRaw] = useState<Sort | null>(() => (scope ? getSort(scope) : null));
  useEffect(() => { setSortRaw(scope ? getSort(scope) : null); }, [scope]);

  const facetSet = useMemo(() => facetsOf(type, items, display), [type, items, display]);
  const facets = useMemo(() => countFacets(facetSet, items, type, query, sel, display), [facetSet, items, type, query, sel, display]);
  const matched = useMemo(() => filterItems(items, type, query, sel, display), [items, type, query, sel, display]);
  // Sorted BEFORE grouping, so the groups keep their own order (by size) and the rows
  // inside each one follow the column the reader chose.
  const shown = useMemo(() => sortItems(matched, type, sort, display, titleOf ?? ((r) => r.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matched, type, sort, display]);
  const groupField = groupKey ? type.fields.find((f) => f.key === groupKey) ?? null : null;
  const groups = useMemo(() => groupItems(shown, groupField, display), [shown, groupField, display]);

  const toggleFacet = (key: string, value: string) => setSel((s) => {
    const cur = s[key] ?? [];
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
    const out = { ...s, [key]: next };
    if (!next.length) delete out[key];
    return out;
  });
  const setGroupKey = (k: string) => { setGroupKeyRaw(k); if (scope) storeGroupKey(scope, k); onGroupChange?.(); };
  // Three steps, not two: the order the records were WRITTEN in is a state worth being
  // able to get back to, and a two-way toggle makes it unreachable without a reload.
  const toggleSort = (key: string) => {
    const next: Sort | null = !sort || sort.key !== key ? { key, dir: "asc" }
      : sort.dir === "asc" ? { key, dir: "desc" } : null;
    setSortRaw(next);
    if (scope) storeSort(scope, next);
  };

  const snapshot = JSON.stringify({query,sel});
  const remember = (value:string) => {
    if (!scope) return;
    savedFilter.set(scope,value);
    setPreset(value);
  };
  const restore = () => {
    try {
      const data = JSON.parse(preset || "");
      if (typeof data.query !== "string" || !data.sel || typeof data.sel !== "object" ||
          !Object.values(data.sel).every(v=>Array.isArray(v) && v.every(x=>typeof x==="string"))) return remember("");
      setQuery(data.query);
      setSel(data.sel);
    } catch { remember(""); }
  };
  return {
    preset, remember, restore, snapshot, scope, query, setQuery, sel, toggleFacet, groupKey, setGroupKey, facets, shown,
    groupField, groups, sort, toggleSort,
    filtered: query.trim() !== "" || activeCount(sel) > 0,
    clearAll: () => { setQuery(""); setSel({}); },
    total: items.length,
  };
}

/** Values shown inside an open facet menu before the rest fold behind a "show all". */
const FACET_PREVIEW = 12;

/** Which columns a table shows. The taxonomy decides which columns a type HAS; how many
 *  of them fit the window someone reads in is not the taxonomy's business - see
 *  EntitySection for the widths, and viewstate.ts for where the choice is kept. */
export interface ColumnChoice {
  fields: FieldDef[];
  hidden: Set<string>;
  toggle: (key: string) => void;
  showAll: () => void;
}

/** Close when the click lands outside, or on Escape. Both menus in this toolbar dismiss
 *  the same way, and Escape is the one place the other menus already use. */
function useMenuDismiss(open: boolean, box: RefObject<HTMLDivElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open, box, close]);
  useDismissOnEscape(open, close);
}

/** Which way a popup opens: leftwards from a button at the end of a full toolbar, so it
 *  stays inside the panel that clips its overflow - but rightwards from a button that IS
 *  the toolbar, as on a table with no search, where "leftwards" ran under the sidebar and
 *  showed the last four letters of every column name. Measured, not assumed. */
const opensLeft = (el: HTMLElement | null, width = 220): boolean => {
  if (!el) return false;
  const panel = el.closest(".panel") as HTMLElement | null;
  const r = el.getBoundingClientRect(), pr = panel?.getBoundingClientRect();
  const right = pr ? pr.right : window.innerWidth;
  return r.left + width > right;
};

function ColumnsMenu({ columns, type }: { columns: ColumnChoice; type: EntityTypeDef }) {
  const [open, setOpen] = useState(false);
  const [toLeft, setToLeft] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useMenuDismiss(open, box, () => setOpen(false));
  const shown = columns.fields.length - columns.hidden.size;
  return (
    <div className="facet-menu" ref={box}>
      {/* Styled as a facet menu, but not one: the second class is what tells a check - and
          a reader of the DOM - which of the two this button is. */}
      <button type="button" className={"facet-btn cols-btn" + (columns.hidden.size ? " on" : "")}
        aria-expanded={open} onClick={() => { setToLeft(opensLeft(box.current)); setOpen((o) => !o); }}
        title={tr('ui.tabletools.which-columns-this-table-shows', 'Which columns this table shows')}>
        {tr('ui.tabletools.columns', 'Columns')}
        {columns.hidden.size > 0 && <span className="facet-n">{shown}/{columns.fields.length}</span>}
        <span className="facet-caret"><Icon.chevron /></span>
      </button>
      {open && (
        <AnchoredMenu className={"facet-pop" + (toLeft ? " to-left" : "")}>
          {columns.fields.map((c) => {
            const on = !columns.hidden.has(c.key);
            return (
              <button key={c.key} type="button" className={"facet-opt" + (on ? " on" : "")}
                aria-pressed={on} onClick={() => columns.toggle(c.key)}>
                <span className="facet-tick">{on ? <Icon.check /> : null}</span>
                <span className="facet-v">{fieldLabel(c, type)}</span>
              </button>
            );
          })}
          {columns.hidden.size > 0 && (
            <button type="button" className="facet-opt more" onClick={columns.showAll}>
              {tr('ui.tabletools.show-all-columns', 'show all {0}').replace('{0}', String(columns.fields.length))}
            </button>
          )}
        </AnchoredMenu>
      )}
    </div>
  );
}

function FacetMenu({ facet, chosen, onToggle, type }:
  { facet: TableFilter["facets"][number]; chosen: string[]; onToggle: (v: string) => void;
    /** The register the facet belongs to: a field key is not unique, so its name is looked
     *  up under the type as well. */
    type: EntityTypeDef }) {
  const [open, setOpen] = useState(false);
  const [toLeft, setToLeft] = useState(false);
  const [all, setAll] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useMenuDismiss(open, box, () => setOpen(false));

  const values = all ? facet.values : facet.values.slice(0, FACET_PREVIEW);
  const hidden = facet.values.length - values.length;
  return (
    <div className="facet-menu" ref={box}>
      <button type="button" className={"facet-btn" + (chosen.length ? " on" : "")}
        aria-expanded={open} onClick={() => { setToLeft(opensLeft(box.current)); setOpen((o) => !o); }}>
        {fieldLabel(facet.field, type)}
        {chosen.length > 0 && <span className="facet-n">{chosen.length}</span>}
        <span className="facet-caret"><Icon.chevron /></span>
      </button>
      {open && (
        <AnchoredMenu className={"facet-pop" + (toLeft ? " to-left" : "")}>
          {values.map((v) => {
            const on = chosen.includes(v.value);
            return (
              <button key={v.value} type="button" className={"facet-opt" + (on ? " on" : "")}
                aria-pressed={on} onClick={() => onToggle(v.value)}>
                <span className="facet-tick">{on ? <Icon.check /> : null}</span>
                <span className="facet-v">{v.value}</span>
                <span className="facet-n">{v.count}</span>
              </button>
            );
          })}
          {hidden > 0 && (
            <button type="button" className="facet-opt more" onClick={() => setAll(true)}>
              {tr("ui.tabletools.show-remaining", "show the remaining {0}").replace("{0}", String(hidden))}
            </button>
          )}
        </AnchoredMenu>
      )}
    </div>
  );
}

/** What a reference field points AT, by the name of the type - "asset", not the field's own
 *  "Applies to assets". A sentence about one row needs the singular. */
export function refTypeLabel(tax: Taxonomy | undefined, f: FieldDef | null): string {
  if (!tax || !f?.refType) return "";
  return getType(tax, f.refType)?.label.toLowerCase() ?? "";
}

export function TableTools({ type, f, tax, groupable = true, find = true, columns }:
  { type: EntityTypeDef; f: TableFilter; tax?: Taxonomy; groupable?: boolean; find?: boolean; columns?: ColumnChoice }) {
  const [more, setMore] = useState(false);
  const quick = ["scope", "modal_verb", "umsetzung"];
  const compact = type.key === "requirement" && f.facets.length > 4;
  const search = tr("ui.tabletools.search", "Search {0}").replace("{0}", typeLabelPlural(type));
  // Two separate reasons to be here, and either alone is enough: a table somebody has to
  // search in (`find`, decided by the caller), and a wide table whose columns can be put
  // away however short it is.
  if (!find && !columns) return null;
  return (
    <div className="tbl-tools">
      {find && (
        <label className="tbl-search">
          <Icon.search />
          <input type="search" value={f.query} placeholder={search + "…"}
            onChange={(e) => f.setQuery(e.target.value)} aria-label={search} />
        </label>
      )}
      {find && f.facets.filter(({field}) => !compact || more || quick.includes(field.key) || f.sel[field.key]?.length).map((facet) => (
        <FacetMenu key={facet.field.key} facet={facet} type={type} chosen={f.sel[facet.field.key] ?? []}
          onToggle={(v) => f.toggleFacet(facet.field.key, v)} />
      ))}
      {find && compact && <button className="facet-btn" aria-expanded={more} onClick={() => setMore(!more)}>
        {more ? tr("ui.tabletools.less", "Fewer filters") : tr("ui.tabletools.more", "More filters")}
      </button>}
      {find && groupable && f.facets.length > 0 && (
        <select className="tbl-group" value={f.groupKey} onChange={(e) => f.setGroupKey(e.target.value)}
          aria-label={tr('ui.tabletools.group-by', 'Group by')} title={tr('ui.tabletools.group-the-rows-by', 'Group the rows by a column')}>
          <option value="">{tr("ui.tabletools.no-grouping", "no grouping")}</option>
          {f.facets.map((facet) => <option key={facet.field.key} value={facet.field.key}>{tr("ui.tabletools.by", "by")} {getLanguage() === "en" ? fieldLabel(facet.field, type).toLowerCase() : fieldLabel(facet.field, type)}</option>)}
        </select>
      )}
      {f.groupField?.type === "multiref" && (
        // Otherwise the group counts look like duplicated rows: they add up to more than
        // the table holds, because that is what grouping by a reference means.
        <span className="tbl-note">
          {getLanguage() === "de" ? "Einträge mit mehreren Zuordnungen erscheinen in jeder passenden Gruppe." :
            <>a row appears under each {refTypeLabel(tax, f.groupField) || "one"} it names</>}
        </span>
      )}
      {columns && columns.fields.length > 1 && <ColumnsMenu columns={columns} type={type} />}
      {type.key==="requirement" && f.scope && (f.filtered || f.preset) && <div className="filter-presets">
        {f.filtered && f.snapshot!==f.preset && <button className="btn sm" onClick={()=>f.remember(f.snapshot)}>
          {getLanguage()==="de" ? f.preset?"Filter ersetzen":"Filter merken" : f.preset?"Replace filter":"Save filter"}</button>}
        {f.preset && f.snapshot!==f.preset && <button className="btn sm" onClick={f.restore}>{getLanguage()==="de"?"Filter laden":"Load filter"}</button>}
        {f.preset && <button className="btn sm" onClick={()=>f.remember("")}>{getLanguage()==="de"?"Gespeicherten Filter löschen":"Forget saved filter"}</button>}
      </div>}
      {/* What the panel head already says, unless a filter has changed it. */}
      {find && <span className="tbl-count">
        {f.filtered ? tr("ui.tabletools.count", "{0} of {1}").replace("{0}", String(f.shown.length)).replace("{1}", String(f.total)) : `${f.total}`}
      </span>}
      {f.filtered && <button className="tbl-clear" onClick={f.clearAll} title={tr('ui.tabletools.clear-every-filter', 'Clear every filter')}><Icon.close /></button>}
    </div>
  );
}
