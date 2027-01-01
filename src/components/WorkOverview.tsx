// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
import { useMemo, useState } from "react";
import { getLanguage } from "../domain/i18n";
import { getType, recordTitle, typeLabel } from "../domain/taxonomy";
import type { Study, Taxonomy } from "../domain/types";
import { workStatus } from "../domain/workStatus";

export function WorkOverview({study,tax,visit}:{study:Study;tax:Taxonomy;visit:(group:string,id:string)=>void}) {
  const [selected, select] = useState(-1);
  const [limit, setLimit] = useState(8);
  const de = getLanguage() === "de";
  const stats = useMemo(()=>workStatus(tax,study),[tax,study,de]);
  const edits = useMemo(()=>{
  const recent = [...new Set([...(study.log ?? [])].sort((a,b)=>b.ts.localeCompare(a.ts)||b.seq-a.seq).map(l=>l.entity))];
  const byId = new Map(study.entities.map(e=>[e.id,e]));
  return recent.flatMap(id=>byId.get(id) ?? []).slice(0,8);
  },[study]);
  if (!stats) return null;
  const all = [...stats,{label:de?"Zuletzt bearbeitet":"Recent changes",value:"↗",items:edits}];
  const active = all[selected];
  return <section className="work-overview">
    <strong>{de?"Stand im Geltungsbereich":"In-scope progress"}</strong>
    <div className="work-strip">{all.map(({label,value},i)=>
      <button key={i} aria-expanded={selected===i} onClick={()=>{select(i===selected?-1:i);setLimit(8)}}>
        <b>{value}</b>{label}</button>)}</div>
    {active && <div className="work-list">
      {selected===2 && <p>{de?"Ausgangsrisiken der Stufen hoch und kritisch":"Initially high and critical risks"}</p>}
      {!active.items.length && <span>{de?"Keine passenden Einträge":"No matching records"}</span>}
      {active.items.slice(0,limit).map(e=>{
        const type=getType(tax,e.type);
        if (!type) return null;
        return <button key={e.id} onClick={()=>visit(type.group,e.id)}>
          <small>{String(e.values.ref_id || e.values.termin || typeLabel(type))}</small>
          <span>{recordTitle(type,e)}</span> →</button>
      })}
      {active.items.length>limit && <button onClick={()=>setLimit(limit+25)}>{de?"Weitere anzeigen":"Show more"}</button>}
    </div>}
  </section>
}
