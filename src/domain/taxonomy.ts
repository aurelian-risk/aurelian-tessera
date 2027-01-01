// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// The generic meta-schema: how to read, validate and reconcile records against a
// taxonomy - independent of WHICH taxonomy. The taxonomy itself is a product
// decision and lives in src/profile.
import type {
  EntityRecord, EntityTypeDef, FieldDef, FieldValue, GroupDef, Study, Taxonomy,
} from "./types";
import { t as tr, tList as trList, tn } from "./i18n";
import { DEFAULT_TAXONOMY, TAXONOMY_SCHEMA_VERSION } from "../profile";

export { DEFAULT_TAXONOMY, TAXONOMY_SCHEMA_VERSION };

// ── Helpers ────────────────────────────────────────────────────────────

export function getType(tax: Taxonomy, key: string): EntityTypeDef | undefined {
  return tax.entityTypes.find((t) => t.key === key);
}

export function getGroup(tax: Taxonomy, key: string) {
  return tax.groups.find((g) => g.key === key);
}

export function titleField(t: EntityTypeDef): string {
  return t.titleField ?? (t.fields.find((f) => f.type === "text")?.key ?? "name");
}

export function recordTitle(t: EntityTypeDef, r: EntityRecord): string {
  const v = r.values[titleField(t)];
  return typeof v === "string" && v.trim() ? v : "(untitled)";
}

/** Fields shown as table columns: everything non-textarea except the title. */
export function columnFields(t: EntityTypeDef): FieldDef[] {
  const title = titleField(t);
  return t.fields.filter(
    (f) => f.key !== title && f.type !== "textarea" && f.column !== false,
  );
}

export function refFields(t: EntityTypeDef): FieldDef[] {
  return t.fields.filter((f) => f.type === "ref" || f.type === "multiref");
}

export function emptyValues(t: EntityTypeDef): Record<string, FieldValue> {
  const v: Record<string, FieldValue> = {};
  for (const f of t.fields) {
    switch (f.type) {
      // A scale starts unrated and stays absent until somebody rates it. It used to start at
      // 2, so a form saved untouched recorded a judgement nobody had made.
      case "scale": break;
      case "number": v[f.key] = 0; break;
      case "boolean": v[f.key] = false; break;
      case "multiref": case "multienum": v[f.key] = []; break;
      case "ref": v[f.key] = null; break;
      // An enum starts unanswered: its first option used to be filled in, so a form saved
      // untouched recorded a choice nobody had made. The exception is the two-state switch.
      // It has no unanswered state, and a new record is in play - the second option.
      case "enum":
        if (f.onlySetBack) break;      // a new record is in play
        v[f.key] = (f.toggle && f.options?.length === 2 ? f.options[1] : "") ?? "";
        break;
      default: v[f.key] = "";
    }
  }
  return v;
}

export function missingFields(t: EntityTypeDef, values: Record<string, FieldValue>) {
  return t.fields.filter(f => {
    const v = values[f.key];
    return f.required && (v == null || v === "" || (Array.isArray(v) && !v.length));
  });
}

export function validateRecord(t: EntityTypeDef, values: Record<string, FieldValue>): string | null {
  const first = missingFields(t,values)[0];
  return first ? `"${fieldLabel(first)}" is required.` : null;
}

// ── What a reader is shown ───────────────────────────────────────────────────
// Every string the taxonomy carries is looked up before it is shown, so a product can
// give it its own wording without the taxonomy being touched: Grundschutz++ says
// "Zielobjekt" where this says "Supporting Asset", and the stored key, the export and
// the seal do not notice. The contract, and the key scheme, are in docs/i18n.md.
//
// Reading a label directly is what these replace. It still works and still compiles,
// which is why they are named after what they return rather than after the lookup: a
// call site that says `fieldLabel(f)` reads the same as `fieldLabel(f)` did.

/** A field's key alone is not unique - "name" and "description" occur in most types - so
 *  a caller that has the type in hand gets a key that can be answered per type, and one
 *  that does not falls back to the wording shared across types. */
/** The keys a field's vocabulary may be written under, most specific first: the one scoped
 *  to this type, then the one shared by every type declaring a field of that key. Shared is
 *  right where the word is the same everywhere (a rung named "low"), scoped where it is not
 *  (five types declare a `status`, and no two mean the same by it). */
const keysFor = (f: FieldDef, t: EntityTypeDef | undefined, part: string): string[] =>
  t ? [fieldKey(f, t, part), `field.${f.key}.${part}`] : [`field.${f.key}.${part}`];

const fieldKey = (f: FieldDef, t: EntityTypeDef | undefined, part: string): string =>
  t ? `field.${t.key}.${f.key}.${part}` : `field.${f.key}.${part}`;
const fieldLookup = (f: FieldDef, t: EntityTypeDef | undefined, part: string, authored: string): string => {
  const scoped = t ? tr(fieldKey(f, t, part), "") : "";
  return scoped || tr(`field.${f.key}.${part}`, authored);
};

export const typeLabel = (t: EntityTypeDef): string => tr(`type.${t.key}.label`, t.label);
export const typeLabelPlural = (t: EntityTypeDef): string => tr(`type.${t.key}.plural`, t.labelPlural);
export const groupLabel = (g: GroupDef): string => tr(`group.${g.key}.label`, g.label);
/** The short form for a tight row; the full label where none is declared. */
export const groupShort = (g: GroupDef): string => (g.short ? tr(`group.${g.key}.short`, g.short) : groupLabel(g));
export const groupDescription = (g: GroupDef): string | undefined =>
  g.description == null ? undefined : tr(`group.${g.key}.description`, g.description);
export const fieldLabel = (f: FieldDef, t?: EntityTypeDef): string => fieldLookup(f, t, "label", f.label);
export const fieldHelp = (f: FieldDef, t?: EntityTypeDef): string | undefined =>
  f.help == null ? undefined : fieldLookup(f, t, "help", f.help);
/** How a reference reads in a sentence - "affects", "covers". Falls back to the field's
 *  own label, which is what every call site did by hand. */
export const fieldRelation = (f: FieldDef, t?: EntityTypeDef): string =>
  f.relation ? fieldLookup(f, t, "relation", f.relation) : fieldLabel(f, t);

/** What to show for an enum value: this language's reading, the one the taxonomy carries,
 *  or the value itself.
 *
 *  `optionLabels` is itself a translation into ONE language, fixed when the file was
 *  written, so a product with two languages moves it into the table for the language it
 *  was written in. It stays here as the authored fallback. */
export function optionLabel(f: FieldDef, value: string, t?: EntityTypeDef): string {
  const i = f.options?.indexOf(value) ?? -1;
  if (i < 0) return value;
  const list = trList(keysFor(f, t, "options"), f.optionLabels);
  return list?.[i] ?? f.optionLabels?.[i] ?? value;
}

/** The shown name of a type given only its KEY: this language's reading, or the key
 *  itself where the taxonomy has no such type - a record whose type was removed still has
 *  to say something. Six call sites wrote `getType(tax, k)?.label ?? k`, and every one of
 *  them read past the translation because `.label` is the authored word. */
export function typeNameOf(tax: Taxonomy, key: string): string {
  const t = getType(tax, key);
  return t ? typeLabel(t) : key;
}

export function scaleMax(f: FieldDef): number {
  return f.scaleLabels?.length ?? 4;
}

/** The rating a record carries on a scale, or null where nobody has rated it. The one way
 *  to ask: `Number(value ?? 1)` turns "not rated" into the lowest rating. */
export function ratingOf(r: EntityRecord, f: FieldDef | undefined): number | null {
  const v = f ? r.values[f.key] : null;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function scaleLabel(f: FieldDef, value: number, t?: EntityTypeDef): string {
  const list = trList(keysFor(f, t, "scale"), f.scaleLabels);
  return list?.[value - 1] ?? f.scaleLabels?.[value - 1] ?? String(value);
}

/** Additively bring a stored taxonomy in line with the default one: enum fields whose
 *  vocabulary the default has since grown gain the missing options, and a field the
 *  default has since told where its values come from gains that declaration. Applied on
 *  load and on import, so an existing study picks up a new option (e.g. a further measure
 *  effect class) without the user having to reset the taxonomy and lose their
 *  customisations.
 *
 *  Runs at most once per stored taxonomy, gated on `schemaVersion` - so an option the
 *  user deliberately deleted is not resurrected on every load. Only enum vocabularies
 *  that still overlap the default one are extended; a taxonomy whose options were
 *  replaced wholesale is treated as user-owned and left alone. A stored type likewise gains
 *  the fields its default has since added, each after the nearest field that precedes it
 *  there - without that, a field a release adds never reached anyone who already had the
 *  type stored, and a check that asks for it could never be answered. Nothing else is
 *  touched: no types are added, and no labels, fields or orders are removed or reordered.
 *
 *  `vocabulary` is carried over even where the options were replaced: it says where the
 *  values come from, which is the publisher's business rather than the user's, and a
 *  field that has lost it can no longer be refreshed from the source at all.
 *
 *  Returns the input unchanged when there is nothing to do. */
export function reconcileTaxonomy(tax: Taxonomy): Taxonomy {
  if ((tax.schemaVersion ?? 0) >= TAXONOMY_SCHEMA_VERSION) return tax;
  const entityTypes = tax.entityTypes.map((t) => {
    const def = DEFAULT_TAXONOMY.entityTypes.find((d) => d.key === t.key);
    if (!def) return t;
    let typeChanged = false;
    const fields = t.fields.map((f) => {
      const defF = def.fields.find((d) => d.key === f.key);
      let next = f;
      if (defF?.vocabulary && !f.vocabulary) { next = { ...next, vocabulary: defF.vocabulary }; typeChanged = true; }
      const opts = f.options;
      if ((f.type !== "enum" && f.type !== "multienum") || !opts) return next;
      const defOpts = defF?.type === f.type ? defF.options : undefined;
      // No overlap at all = the user replaced this vocabulary with their own.
      if (!defOpts || !opts.some((o) => defOpts.includes(o))) return next;
      const missing = defOpts.filter((o) => !opts.includes(o));
      if (!missing.length) return next;
      typeChanged = true;
      // Each new option goes where the default puts it - after the nearest option that
      // precedes it there and is present here - not at the end. A vocabulary that IS an
      // order (the ATT&CK tactics are the lanes of the kill chain) must stay one after
      // it has grown; since schema 8, before that the new options were appended.
      const grown = [...opts];
      for (const o of missing) {
        const before = defOpts.slice(0, defOpts.indexOf(o)).filter((x) => grown.includes(x)).pop();
        grown.splice(before === undefined ? grown.length : grown.indexOf(before) + 1, 0, o);
      }
      return { ...next, options: grown };
    });
    // Once, at the version step, like an option: a field removed afterwards stays removed.
    for (const [i, d] of def.fields.entries()) {
      if (fields.some((f) => f.key === d.key)) continue;
      const before = def.fields.slice(0, i).map((x) => x.key).filter((k) => fields.some((f) => f.key === k)).pop();
      fields.splice(before === undefined ? 0 : fields.findIndex((f) => f.key === before) + 1, 0, d);
      typeChanged = true;
    }
    return typeChanged ? { ...t, fields } : t;
  });
  return { ...tax, schemaVersion: TAXONOMY_SCHEMA_VERSION, entityTypes };
}

/** What a record holds in the fields dimWhen.lockedWhile names, as a list of raw values.
 *  Empty means the record is held by nothing. */
function heldBy(d: { lockedWhile?: string[] }, r: EntityRecord): string[] {
  const out: string[] = [];
  for (const key of d.lockedWhile ?? []) {
    const v = r.values[key];
    if (Array.isArray(v)) out.push(...v.map(String).filter(Boolean));
    else if (v != null && v !== "") out.push(String(v));
  }
  return out;
}

/** Is this record present but not in play? Declared by the taxonomy (dimWhen), not decided
 *  here: which states are dormant is a property of the method. Read wherever a record's
 *  presence would otherwise be taken for participation - a measure recorded from a
 *  publisher's library but not adopted must not defend anything, and a register that shows
 *  it must not count it.
 *
 *  A record held by its lockedWhile field is in play whatever the stored value says.
 *  `setBackBlocked` refuses to FLIP the switch while such a field holds something, which is
 *  the same fact - but a refusal only guards the one control that reads it. The relation
 *  can be made from the other end, by an editor that knows nothing about the switch, and
 *  then the record is stored as dormant while acting all the same: excluded from coverage
 *  and from the framework radar, and counted by the chain. One question cannot have two
 *  answers depending on which view asks it, so the fact decides and the stored value is
 *  read only where nothing holds the record. */
/** Which option of a two-state field is in force, for a value that may be unset.
 *
 *  SILENCE IS NOT THE FIRST OPTION. `isSetBack` reads an unset field as not set back, and
 *  so does every count, every report section and the read-only badge. A switch that read it
 *  the other way showed 24 records of the example study as "out of scope" while every
 *  figure counted them in - and its click then sent them the way they already were, so the
 *  dialog that asks what a record takes with it never appeared. One rule, one place. */
export const inForce = (field: FieldDef, value: unknown): 0 | 1 =>
  String(value ?? "") === field.options?.[0] ? 0 : 1;

/** The rule for a type: its dimWhen entry, or - for a taxonomy that says it on the switch
 *  itself - the toggle's first option with the fields that hold the record in play. */
function dormancyOf(tax: Taxonomy, typeKey: string) {
  const d = (tax.dimWhen ?? []).find((x) => x.type === typeKey);
  if (d) return d;
  const t = getType(tax, typeKey);
  const f = t && toggleField(t);
  return f?.options ? { type: typeKey, field: f.key, values: [f.options[0]], lockedWhile: f.lockedWhile } : undefined;
}

export function isSetBack(tax: Taxonomy, r: EntityRecord): boolean {
  const d = dormancyOf(tax, r.type);
  return !!d && d.values.includes(String(r.values[d.field] ?? "")) && !heldBy(d, r).length;
}

/** The same question for a form, which has the type and the values being entered but no
 *  study: what the switch says, and nothing else. */
export function isSetBackIn(t: EntityTypeDef, r: EntityRecord): boolean {
  const f = toggleField(t);
  return !!f?.options && String(r.values[f.key] ?? "") === f.options[0];
}

/** Why this record cannot be set back right now, or null. A record whose named field says
 *  something is in play by that fact, and flipping the switch would leave the study saying
 *  two things at once.
 *
 *  The message NAMES what holds it. A count alone ("(1)") leaves the reader to go and find
 *  which one, which is the work the message was supposed to save. */
export function setBackBlocked(tax: Taxonomy, study: Study, r: EntityRecord): string | null {
  const d = dormancyOf(tax, r.type);
  const t = getType(tax, r.type);
  for (const key of d?.lockedWhile ?? []) {
    const f = t?.fields.find((x) => x.key === key);
    const held = heldBy({ lockedWhile: [key] }, r);
    if (!held.length) continue;
    const named = (f?.type === "ref" || f?.type === "multiref")
      ? held.map((id) => {
        const ref = study.entities.find((e) => e.id === id);
        const rt = ref && getType(tax, ref.type);
        return ref && rt ? recordTitle(rt, ref) : null;
      }).filter((x): x is string => !!x)
      : held;
    const rest = Math.max(0, named.length - 2);
    const what = named.length
      ? `${named.slice(0, 2).join(", ")}${rest > 0 ? ` ${tn("ui.taxonomy.and-n-more", rest, "and {0} more", "and {0} more")}` : ""}`
      : String(held.length);
    return tr("ui.taxonomy.in-use-here", "In use: {0} {1}. Take it off there first.")
      .replace("{0}", (f ? fieldRelation(f, t) : key).toLowerCase()).replace("{1}", what);
  }
  return null;
}

/** The field a taxonomy uses to set records of this type back, if it declares one, with
 *  the value that means "in play" - the SECOND option, as the toggle contract says. */
export function inPlayField(tax: Taxonomy, typeKey: string): { field: FieldDef; on: string } | null {
  const d = (tax.dimWhen ?? []).find((x) => x.type === typeKey);
  if (!d) return null;
  const t = tax.entityTypes.find((x) => x.key === typeKey);
  const field = t?.fields.find((f) => f.key === d.field);
  const on = field?.options?.[1];
  return field && on ? { field, on } : null;
}

/** A record's values without what only a set-back record has to say. */
export function settleScope(t: EntityTypeDef | undefined, values: Record<string, FieldValue>): Record<string, FieldValue> {
  const stale = t?.fields.filter((f) => f.onlySetBack && f.key in values) ?? [];
  if (!t || !stale.length || isSetBackIn(t, { id: "", type: t.key, values, createdAt: "", updatedAt: "" })) return values;
  const out = { ...values };
  for (const f of stale) delete out[f.key];
  return out;
}

/** Several options as one line. */
export const optionLabels = (f: FieldDef, v: FieldValue, t?: EntityTypeDef): string =>
  (Array.isArray(v) ? v : []).map((o) => optionLabel(f, o, t)).join(", ");

/** The two-state field a type is switched by, if it declares one. */
export function toggleField(t: EntityTypeDef): FieldDef | undefined {
  return t.fields.find((f) => f.toggle && f.type === "enum" && f.options?.length === 2);
}

/** A type's switch and the two values it stands on: `off` is the first option, `on` the
 *  second, as the toggle contract says. Null for a type without a switch, so a caller can
 *  spread the result and stay generic. */
export function toggleStates(t: EntityTypeDef): { field: FieldDef; on: string; off: string } | null {
  const f = toggleField(t);
  const [off, on] = f?.options ?? [];
  return f && on && off ? { field: f, on, off } : null;
}
/** What an incoming study needs that this taxonomy does not have.
 *
 *  Measured, because the consequence is silent: a record whose TYPE is unknown here is
 *  stored and never drawn - every register is derived from the taxonomy, so there is no
 *  table for it to appear in. A value in an unknown FIELD is the same. Nothing is lost from
 *  the file, and nothing is visible either, which is the worst of the two.
 *
 *  This is why a data-only export is only safe between installations that share a data
 *  model. Where they might not, the model belongs in the file. */
export function taxonomyGap(tax: Taxonomy, studies: { entities: EntityRecord[] }[]): {
  types: string[];
  fields: { type: string; field: string }[];
  records: number;
} {
  const known = new Map(tax.entityTypes.map((t) => [t.key, new Set(t.fields.map((f) => f.key))]));
  const types = new Set<string>();
  const fields = new Map<string, { type: string; field: string }>();
  let records = 0;
  for (const s of studies ?? []) {
    for (const e of s.entities ?? []) {
      const t = known.get(e.type);
      if (!t) { types.add(e.type); records++; continue; }
      let hit = false;
      for (const k of Object.keys(e.values ?? {})) {
        if (!t.has(k)) { fields.set(`${e.type}.${k}`, { type: e.type, field: k }); hit = true; }
      }
      if (hit) records++;
    }
  }
  return { types: [...types], fields: [...fields.values()], records };
}
