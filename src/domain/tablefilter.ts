// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Finding one row among many: search, facet filters and grouping for the entity tables.
//
// Nothing here knows which table it is working on. Which fields can be filtered or
// grouped by is derived from the DATA, not from the schema - `framework` and `category`
// on a requirement are plain text fields, and they are the two an analyst actually wants
// to group by. The rule is cardinality: a field is worth faceting when its values repeat.
//
// Values are compared as they are DISPLAYED, so a scale reads "high" rather than 3 and a
// filter chip says what the row says. The caller passes that rendering in, which keeps
// this module free of React and of the taxonomy's presentation rules - and free of the
// study, which is why a reference arrives here already resolved to a title.
//
// A field reads as a LIST, not as one string. Most fields have one value; a field pointing
// at several records has several, and the row belongs under each of them. Spelling the
// three out as one string would make a fourth category that no other row is ever in.
import type { EntityRecord, EntityTypeDef, FieldDef, FieldValue } from "./types";

/** More distinct values than this and the chips become their own haystack. */
const MAX_FACET_VALUES = 12;
/** References are held to a wider limit. Their values are records the reader named, and
 *  the question "which of these apply to THAT one" is what a register of a thousand rows
 *  is opened for; the menu folds the tail away by itself. */
const MAX_REF_FACET_VALUES = 60;

/** What a row reads as under one field - see the note at the top on why it is a list. */
export type Display = (field: FieldDef, value: FieldValue) => string[];

export interface FacetValue { value: string; count: number }
export interface Facet { field: FieldDef; values: FacetValue[] }
/** field key → the values selected on it. Empty or absent means "no filter on this field". */
export type Selection = Record<string, string[]>;

const FACETABLE = new Set(["text", "enum", "multienum", "scale", "boolean", "number", "ref", "multiref"]);
const isRef = (f: FieldDef) => f.type === "ref" || f.type === "multiref";

const isFacetable = (f: FieldDef, titleKey: string) =>
  f.key !== titleKey && f.key !== "description" && FACETABLE.has(f.type);

/** The values one record offers a facet: one, or each of a field that holds several. */
const facetValues = (f: FieldDef, v: FieldValue, display: Display): string[] =>
  display(f, v).map((s) => s.trim()).filter(Boolean);

/** Fields whose values repeat often enough to be worth offering, most-repeating first.
 *
 *  Excluded: the title, free description text, references (a chip list is not a facet),
 *  fields nobody filled in, and fields where nearly every row differs - an identifier
 *  column would otherwise produce one chip per row. */
export function facetsOf(type: EntityTypeDef, items: EntityRecord[], display: Display): Facet[] {
  const titleKey = type.fields.find((f) => f.required && f.type === "text")?.key ?? type.fields[0]?.key ?? "";
  const out: Facet[] = [];
  for (const f of type.fields) {
    if (!isFacetable(f, titleKey)) continue;
    const counts = new Map<string, number>();
    for (const r of items) {
      for (const s of facetValues(f, r.values[f.key] ?? null, display)) counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    // A reason for being out of scope is offered from the first record that gives one: the
    // question is which records those are, and one reason answers it.
    if (f.onlySetBack && counts.size && counts.size <= MAX_FACET_VALUES) { out.push({ field: f, values: [...counts].map(([value, count]) => ({ value, count })) }); continue; }
    if (counts.size < 2 || counts.size > (isRef(f) ? MAX_REF_FACET_VALUES : MAX_FACET_VALUES)) continue;
    // Every row distinct = an identifier, not a category. Asked of references too: a
    // register where each row names an asset of its own is not one worth faceting.
    if (counts.size >= items.length) continue;
    out.push({
      field: f,
      values: [...counts].map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)),
    });
  }
  // A field the table sets rows back by is the one a reader filters on first - it decides
  // what the register is FOR, where the others only describe what is in it.
  return out.sort((a, b) => Number(!!b.field.toggle) - Number(!!a.field.toggle));
}

/** Everything about a record a search should look at: its title, its description and every
 *  displayed field value. References are left out on purpose - a search that matched the
 *  names of linked records would return rows with no visible reason for matching. */
export function haystack(type: EntityTypeDef, r: EntityRecord, display: Display): string {
  const parts: string[] = [];
  for (const f of type.fields) {
    if (f.type === "ref" || f.type === "multiref") continue;
    for (const s of display(f, r.values[f.key] ?? null)) if (s) parts.push(s);
  }
  return parts.join(" ").toLowerCase();
}

/** All words must appear, in any field and any order. Quotes keep a phrase together. */
export function matchesQuery(hay: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const terms = q.match(/"[^"]+"|\S+/g) ?? [];
  return terms.every((t) => hay.includes(t.replace(/^"|"$/g, "")));
}

/** Values selected within one field are alternatives; different fields must all hold. */
export function matchesSelection(type: EntityTypeDef, r: EntityRecord, sel: Selection, display: Display): boolean {
  for (const [key, values] of Object.entries(sel)) {
    if (!values?.length) continue;
    const f = type.fields.find((x) => x.key === key);
    if (!f) continue;
    // Within one field the picked values are alternatives, so a row pointing at several
    // records is in as soon as ONE of them is picked.
    const has = facetValues(f, r.values[key] ?? null, display);
    if (!(has.length ? has : [""]).some((v) => values.includes(v))) return false;
  }
  return true;
}

export function filterItems(items: EntityRecord[], type: EntityTypeDef, query: string, sel: Selection, display: Display): EntityRecord[] {
  const q = query.trim();
  if (!q && !Object.values(sel).some((v) => v?.length)) return items;
  return items.filter((r) =>
    matchesSelection(type, r, sel, display) && (!q || matchesQuery(haystack(type, r, display), q)));
}

export type Sort = { key: string; dir: "asc" | "desc" };

/** Order a table by one column.
 *
 *  Three rules, and each of them is the difference between an order and a shuffle:
 *
 *  · An ENUM sorts by the order its options are declared in, not alphabetically. "high,
 *    low, medium" is the alphabet's answer to a scale and it is useless - the taxonomy
 *    already says which end is which, so the column reads low → high the way the field
 *    was defined.
 *  · A NUMBER sorts as a number. "10" before "9" is what comparing the text gives.
 *  · An EMPTY value sorts LAST in both directions. A hole is not a small value, and
 *    reversing the order should not fill the top of the table with blanks.
 *
 *  Stable: equal rows keep the order they came in, so sorting by a coarse column leaves
 *  whatever the previous arrangement was intact underneath.
 */
export function sortItems(items: EntityRecord[], type: EntityTypeDef, sort: Sort | null,
  display: Display, titleOf: (r: EntityRecord) => string): EntityRecord[] {
  if (!sort) return items;
  const field = type.fields.find((f) => f.key === sort.key) ?? null;
  const sign = sort.dir === "asc" ? 1 : -1;

  const rank = (r: EntityRecord): { empty: boolean; n: number | null; s: string } => {
    if (!field) return { empty: false, n: null, s: titleOf(r) };
    const raw = r.values[field.key] ?? null;
    // `display` resolves a reference to the title it is shown as - see displayValue - so a
    // reference column is ordered by what the chips SAY, which is the only thing the
    // reader can order it by from the screen.
    const list = display(field, raw);
    const shown = list.join(", ").trim();
    if (shown === "") return { empty: true, n: null, s: "" };
    if (field.type === "enum" && field.options?.length) {
      const at = field.options.indexOf(String(raw));
      return { empty: false, n: at < 0 ? field.options.length : at, s: shown };
    }
    // A SCALE is a number wearing a label. Ordering it by the label gives "likely" before
    // "possible" - the alphabet's opinion about a severity, which is no opinion at all.
    if (field.type === "scale") {
      return { empty: false, n: typeof raw === "number" ? raw : null, s: shown };
    }
    if (field.type === "number") {
      const n = typeof raw === "number" ? raw : parseFloat(shown.replace(/[^\d.,-]/g, "").replace(",", "."));
      return { empty: false, n: Number.isFinite(n) ? n : null, s: shown };
    }
    if (field.type === "multiref") return { empty: false, n: list.length, s: shown };
    return { empty: false, n: null, s: shown };
  };

  return items.map((r, i) => ({ r, i, k: rank(r) })).sort((a, b) => {
    if (a.k.empty !== b.k.empty) return a.k.empty ? 1 : -1;      // holes last, whichever way
    if (a.k.n !== null && b.k.n !== null && a.k.n !== b.k.n) return sign * (a.k.n - b.k.n);
    const c = a.k.s.localeCompare(b.k.s, undefined, { numeric: true, sensitivity: "base" });
    return c !== 0 ? sign * c : a.i - b.i;                        // stable
  }).map((x) => x.r);
}

export interface Group { key: string; items: EntityRecord[] }

/** Group by a field's displayed value. Rows with no value form a trailing group rather
 *  than disappearing - a row that vanishes when grouping is applied looks like data loss.
 *
 *  A row under a field pointing at several records appears under EACH of them, so the group
 *  counts add up to more than the table holds. That is the grouping being asked for - "the
 *  requirements for this asset" - and the toolbar says so where it applies. */
export function groupItems(items: EntityRecord[], field: FieldDef | null, display: Display): Group[] {
  if (!field) return [{ key: "", items }];
  const map = new Map<string, EntityRecord[]>();
  for (const r of items) {
    const vals = display(field, r.values[field.key] ?? null).map((v) => v.trim()).filter(Boolean);
    for (const k of vals.length ? vals : [""]) {
      const list = map.get(k);
      if (list) list.push(r); else map.set(k, [r]);
    }
  }
  const empty = map.get("");
  map.delete("");
  const out = [...map].map(([key, list]) => ({ key, items: list }))
    .sort((a, b) => b.items.length - a.items.length || a.key.localeCompare(b.key));
  if (empty) out.push({ key: "", items: empty });
  return out;
}

/** The facets again, but counted against what the OTHER filters leave standing.
 *
 *  Which fields and which values are offered stays as it was over the whole table: chips
 *  that appeared and vanished as you filtered would move under the pointer. Only the
 *  numbers narrow, and a value with nothing left reads zero rather than disappearing.
 *
 *  A field is counted ignoring its own selection, because its values are alternatives:
 *  having picked one, the others must still show what picking them instead would give. */
export function countFacets(facets: Facet[], items: EntityRecord[], type: EntityTypeDef,
  query: string, sel: Selection, display: Display): Facet[] {
  return facets.map((f) => {
    const others: Selection = { ...sel };
    delete others[f.field.key];
    const scope = filterItems(items, type, query, others, display);
    const counts = new Map<string, number>();
    for (const r of scope) {
      for (const v of display(f.field, r.values[f.field.key] ?? null)) {
        if (v.trim()) counts.set(v.trim(), (counts.get(v.trim()) ?? 0) + 1);
      }
    }
    return { field: f.field, values: f.values.map((v) => ({ value: v.value, count: counts.get(v.value) ?? 0 })) };
  });
}

export const activeCount = (sel: Selection): number =>
  Object.values(sel).reduce((n, v) => n + (v?.length ?? 0), 0);
