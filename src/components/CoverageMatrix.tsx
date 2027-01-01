// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Coverage / traceability - maps EXISTING requirements to the security measures
// that fulfil them. A compact table of frameworks with a coverage status in the
// quick view; expand a framework to assign measures per requirement (writes their
// `fulfills`). Requirements themselves are added in the Requirements table above.
import { Fragment, useState } from "react";
import { getLanguage, t as tr } from "../domain/i18n";
import type { EntityRecord, EntityTypeDef, Study, Taxonomy } from "../domain/types";
import { getType, isSetBack, recordTitle } from "../domain/taxonomy";
import { useStore } from "../domain/store";
import { EntityModal } from "./EntityModal";
import { MultiSelect, Icon } from "./ui";
import { TableTools, useNameOf, useTableFilter } from "./TableTools";
import { goodColor } from "../domain/viz";

export function CoverageMatrix({ tax, study, reqType, color }: { tax: Taxonomy; study: Study; reqType: EntityTypeDef; color: string }) {
  const updateEntity = useStore((s) => s.updateEntity);
  const [rec, setRec] = useState<EntityRecord | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (k: string) => setOpen((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const measureType = tax.entityTypes.find((t) => t.fields.some((f) => f.type === "multiref" && f.refType === reqType.key));
  const fulfillsF = measureType?.fields.find((f) => f.type === "multiref" && f.refType === reqType.key);

  // EVERY hook runs before the guard below, and that ordering is the whole point of the
  // next three lines being here rather than after it.
  //
  // The guard used to sit above them, so a render that took it counted three hooks and the
  // next one counted six. React counts hooks per render and throws when the number changes,
  // and the page goes WHITE: no message, no view, nothing to go back to. It was reported as
  // "switching tabs sometimes blanks the page, especially on Implementation", which is
  // where this matrix lives.
  //
  // Measured against the artefact carrying the old order: it blanks after 7 steps with
  // React error #310. Navigation alone never does it - the table tools have to be used
  // first, which is why every check that visits a view once and in order missed it.
  //
  // What decides whether a taxonomy can reach it: StudyView mounts this matrix for the
  // first type in the ACTIVE group carrying a `framework` field. Where two groups each hold
  // one and only one of them has a type pointing back at it, the guard takes one workshop
  // and not the other, at the same position in the tree - and that is the render whose hook
  // count differs. A taxonomy with a single such type, in a single group, never gets there:
  // this one is that case, which is why it does not blank here.
  const reqs = study.entities.filter((e) => e.type === reqType.key);
  const nameOf = useNameOf(tax, study);
  const f = useTableFilter(reqType, reqs, { nameOf });
  const [gapsOnly, setGapsOnly] = useState(false);

  const [cell, pick] = useState<{practice:string; asset:string} | null>(null);
  const [limits, setLimits] = useState<Record<string,number>>({});
  const [scoped, setScoped] = useState(false);
  const [heat, showHeat] = useState(false);
  const de = getLanguage() === "de";
  if (!measureType || !fulfillsF) return null;

  const measures = study.entities.filter((e) => e.type === measureType.key && !isSetBack(tax, e));
  const measureOpts = measures.map((m) => ({ id: m.id, label: recordTitle(measureType, m) }));

  const fulfils = (m: EntityRecord, rid: string) => Array.isArray(m.values[fulfillsF.key]) && (m.values[fulfillsF.key] as string[]).includes(rid);
  const fulfilling = (rid: string) => measures.filter((m) => fulfils(m, rid)).map((m) => m.id);
  const assign = (rid: string, ids: string[]) => {
    for (const m of measures) {
      const cur = Array.isArray(m.values[fulfillsF.key]) ? (m.values[fulfillsF.key] as string[]) : [];
      const has = cur.includes(rid), should = ids.includes(m.id);
      if (should && !has) updateEntity(m.id, { ...m.values, [fulfillsF.key]: [...cur, rid] });
      else if (!should && has) updateEntity(m.id, { ...m.values, [fulfillsF.key]: cur.filter((x) => x !== rid) });
    }
  };

  // The filter every long table has - declared above with the other hooks. A package of a
  // thousand requirements is not readable as a matrix without one, and "show me only what
  // nothing fulfils" is the question this view exists to answer.
  const linked = new Set(measures.flatMap(m => {
    const ids = m.values[fulfillsF.key];
    return Array.isArray(ids) ? ids.map(String) : [];
  }));
  const pool = f.shown.filter(r => (!scoped || r.values.scope === "in scope") && (!gapsOnly || !linked.has(r.id)));
  const practice = (r:EntityRecord) => String(r.values.praktik || "");
  const assets = (r:EntityRecord) => Array.isArray(r.values.applies_to_asset)
    ? r.values.applies_to_asset.map(String) : [];
  // A requirement may contribute to several assets. Each intersection is a set,
  // while the register below always lists an individual requirement just once.
  const matrix = new Map<string,Map<string,EntityRecord[]>>();
  const columns = new Set<string>();
  if (heat) for (const r of pool) {
    const key = practice(r);
    const row = matrix.get(key) ?? new Map<string,EntityRecord[]>();
    const ids = assets(r);
    for (const id of new Set(ids.length ? ids : [""])) {
      columns.add(id);
      const bucket = row.get(id) ?? [];
      bucket.push(r);
      row.set(id,bucket);
    }
    matrix.set(key,row);
  }
  const visible = cell ? matrix.get(cell.practice)?.get(cell.asset) ?? [] : pool;
  const assetLabel = (id:string) => id ? nameOf(id) || id : de ? "Ohne Zielobjekt" : "No asset";
  const practiceLabel = (key:string) => key || (de ? "Ohne Praktik" : "No practice");
  const framework = (r:EntityRecord) => String(r.values.framework || (de ? "Sonstige" : "Other"));
  const reset = () => { pick(null); setOpen(new Set()); };
  const byFw = new Map<string, EntityRecord[]>();
  for (const r of visible) { const k = framework(r); const a = byFw.get(k) ?? []; a.push(r); byFw.set(k, a); }

  return (
    <div className="panel ws-accent coverage-panel" style={{ ["--ws-color" as string]: color, marginBottom: 20 }}>
      <div className="panel-head">
        <h3>{tr('ui.coveragematrix.coverage-traceability', 'Coverage & traceability')}</h3>
        <span className="badge">{visible.length === reqs.length ? reqs.length : `${visible.length} / ${reqs.length}`}</span>
        <span className="spacer" />
        {reqType.fields.some(f=>f.key==="applies_to_asset") && <button className="facet-btn" aria-expanded={heat}
          onClick={()=>{showHeat(!heat);reset()}}>{de?"Praktiken × Zielobjekte":"Practices × assets"}</button>}
        {reqType.key==="requirement" && <button className={"facet-btn"+(scoped?" on":"")} aria-pressed={scoped}
          onClick={()=>setScoped(!scoped)}>{de?"Nur im Geltungsbereich":"In scope only"}</button>}
        <button aria-pressed={gapsOnly} className={"facet-btn" + (gapsOnly ? " on" : "")} onClick={() => setGapsOnly((g) => !g)}
          title={tr('ui.coveragematrix.only-the-requirements-no', 'Only the requirements no measure fulfils')}>{tr('ui.coveragematrix.gaps-only', 'Gaps only')}</button>
      </div>
      <TableTools type={reqType} f={f} groupable={false} />
      {heat && <div className="coverage-grid">
        <p>{de ? "Jede Zelle zeigt, wie viele Anforderungen mit aktiven Maßnahmen verknüpft sind. Eine Anforderung kann für mehrere Zielobjekte gelten." : "Each cell counts requirements linked to active measures. A requirement can apply to multiple assets."}</p>
        {cell && <button className="btn sm" onClick={reset}>{practiceLabel(cell.practice)} · {assetLabel(cell.asset)} · {de?"Auswahl aufheben":"Clear selection"} ×</button>}
        <div className="coverage-scale">
          <span><i style={{background:"#d5964577"}}/>{de?"Ohne Maßnahme":"No measures"}</span>
          <span><i style={{background:"#299b8777"}}/>{de?"Mit Maßnahmen · Balken zeigt Anteil":"Linked · bar shows share"}</span>
          <span>– {de?"Keine Anforderung":"No requirement"}</span>
        </div>
        <div className="coverage-scroll">
        <table><thead><tr><th scope="col">{de?"Praktik":"Practice"}</th>
          {[...columns].map(id=><th key={id} scope="col">{assetLabel(id)}</th>)}</tr></thead>
          <tbody>{[...matrix].map(([key,row])=><tr key={key}>
            <th scope="row">{practiceLabel(key)}</th>
            {[...columns].map(id=>{
              const list=row.get(id);
              if (!list) return <td key={id}>–</td>;
              const count=list.filter(r=>linked.has(r.id)).length;
              const selected=cell?.asset===id && cell.practice===key;
              return <td key={id}><button aria-pressed={selected}
                aria-label={practiceLabel(key)+" · "+assetLabel(id)+" · "+count+"/"+list.length}
                style={{["--coverage" as string]:(100*count/list.length)+"%", backgroundColor: count ? "color-mix(in srgb, #299b87 "+(12+28*count/list.length)+"%, var(--bg-panel))" : "color-mix(in srgb,#d59645 14%,var(--bg-panel))"}}
                onClick={()=>{
                  if (selected) return reset();
                  pick({practice:key,asset:id});
                  setOpen(new Set(list.map(framework)));
                }}>{count} / {list.length}</button></td>;
            })}</tr>)}</tbody>
        </table></div>

      </div>}
      <div className="panel-body">
        {!visible.length && !!reqs.length && <div className="empty">{de?"Keine Treffer für diese Auswahl":"No matches for this selection"}</div>}
        {reqs.length === 0
          ? <div className="empty" style={{ padding: "24px 16px" }}>{tr('ui.coveragematrix.no-requirements-yet-add', 'No requirements yet - add them in the Requirements table above (e.g. “+ From framework…”).')}</div>
          : (
            <table className="tbl">
              <colgroup><col style={{ width: "min(260px, 42%)" }} /><col /></colgroup>
              <thead><tr><th>{tr('ui.coveragematrix.framework', 'Framework')}</th><th>{tr('ui.coveragematrix.coverage', 'Coverage')}</th></tr></thead>
              <tbody>
                {[...byFw.entries()].map(([fw, list]) => {
                  const covered = list.filter(r=>linked.has(r.id)).length;
                  const limit = limits[fw] ?? 50;
                  const gaps = list.length - covered;
                  const isOpen = open.has(fw);
                  // Was green-or-amber: one gap in a hundred and ninety-nine in a
                  // hundred read the same. It is a share like any other, so it is
                  // banded like any other.
                  const sc = goodColor(list.length ? covered / list.length : 1);
                  return (
                    <Fragment key={fw}>
                      <tr className={"row-clickable" + (isOpen ? " expanded" : "")} onClick={() => toggle(fw)}>
                        <td><button type="button" className="name fw-name" aria-expanded={isOpen}><span className={"caret" + (isOpen ? " open" : "")}><Icon.chevron /></span>{fw}</button></td>
                        <td>
                          <span className="badge" style={{ background: `color-mix(in oklch, ${sc} 20%, transparent)`, color: "var(--fg)" }}>{covered}/{list.length} {de?"abgedeckt":"covered"}</span>
                          {gaps > 0 && <span className="hint" style={{ marginLeft: 8 }}>{gaps} {de ? gaps===1?"Lücke":"Lücken" : gaps===1?"gap":"gaps"}</span>}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="detail-row">
                          <td colSpan={2}>
                            {list.slice(0, limit).map((r) => {
                              const gap = !linked.has(r.id);
                              return (
                                <div key={r.id} className={"kcm-step" + (gap ? " gap" : "")}>
                                  <span className="kcm-idx" style={{ width: "auto", padding: "0 6px" }}>{String(r.values.ref_id ?? "")}</span>
                                  <span className="kcm-main">
                                    <button className="chip link" onClick={() => setRec(r)}>{recordTitle(reqType, r)}</button>
                                    {r.values.category ? <span className="kcm-meta hint">{String(r.values.category)}</span> : null}
                                  </span>
                                  <span className="kcm-measures">
                                    {gap && <span className="badge" style={{ color: "var(--color-state-warning)", background: "color-mix(in oklch, var(--color-state-warning) 16%, transparent)" }}>{de?"Lücke":"gap"}</span>}
                                    <MultiSelect options={measureOpts} selected={fulfilling(r.id)} onChange={(ids) => assign(r.id, ids)} placeholder={de?"+ Maßnahme":"+ measure"} emptyHint={de?"Noch keine Maßnahmen":"no security measures yet"}
                                      onClickChip={(id) => { const m = measures.find((x) => x.id === id); if (m) setRec(m); }} />
                                  </span>
                                </div>
                              );
                            })}
                            {list.length>limit && <button className="btn sm" onClick={()=>setLimits(prev=>({...prev,[fw]:limit+50}))}>
                              {de?"Weitere anzeigen":"Show more"} · {limit} / {list.length}</button>}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
      </div>
      {rec && <EntityModal type={getType(tax, rec.type)!} tax={tax} study={study} record={rec} onClose={() => setRec(null)} />}
    </div>
  );
}
