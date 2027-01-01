// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Global change timeline: every entity's hash-chained history, aggregated across
// the active study and shown newest-first, grouped by day. A left-nav view.
import { useMemo, useState } from "react";
import { getLanguage, t as tr } from "../domain/i18n";
import { Sentence } from "./Sentence";
import { useActiveStudy, useStore } from "../domain/store";
import { getType, recordTitle, typeLabel } from "../domain/taxonomy";
import { STUDY_SCOPE, verifyLog } from "../domain/audit";
import { ChangeHistoryModal, IntegrityBadge, changeActionText } from "./ChangeHistoryModal";
import { SealPanel } from "./SealPanel";
import type { ChangeEntry, EntityRecord } from "../domain/types";

interface Row { entity?: EntityRecord; entry: ChangeEntry; color: string; typeLabel: string; entLabel: string; gone: boolean; scope: boolean }

export function TimelineView() {
  const study = useActiveStudy();
  const tax = useStore((s) => s.taxonomy);
  const [openRec, setOpenRec] = useState<EntityRecord | null>(null);

  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState("");
  const [action, setAction] = useState("");
  const [limit, setLimit] = useState(100);
  const language = getLanguage();
  const verdict = useMemo(() => verifyLog(study?.log, study?.entities ?? []), [study]);

  const rows = useMemo<Row[]>(() => {
    if (!study) return [];
    const groupColor = (gk?: string) => tax.groups.find((g) => g.key === gk)?.color ?? "var(--fg-subtle)";
    const byId = new Map(study.entities.map((e) => [e.id, e]));
    // Newest first BY TIMESTAMP, not by append order: adopting a colleague's entries on
    // import inserts older changes at the end of the chain, and the day grouping below
    // relies on the rows being ordered.
    return [...(study.log ?? [])]
      .sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : b.seq - a.seq))
      .map((entry) => {
        const e = byId.get(entry.entity);
        const scope = entry.entity === STUDY_SCOPE;
        const t = scope ? undefined : getType(tax, e?.type ?? entry.entityType);
        return {
          entity: e, entry, color: scope ? "var(--fg-subtle)" : groupColor(t?.group),
          typeLabel: scope ? tr("ui.timeline.study", "Study") : t ? typeLabel(t) : entry.entityType,
          entLabel: e && t ? recordTitle(t, e) : entry.title, gone: !scope && !e, scope,
        };
      });
  }, [study, tax, language]);

  if (!study) return <div className="empty" style={{ padding: "60px 24px" }}>{tr('ui.timeline.no-active-study-open', 'No active study. Open a study to see its change timeline.')}</div>;

  const editors = new Set(rows.map((r) => r.entry.editor));
  const entities = new Set(rows.map((r) => r.entry.entity).filter((id) => id !== STUDY_SCOPE));

  const kinds: Record<string, string> = {
    seal: tr("ui.timeline.sealed", "sealed"),
    create: tr("ui.timeline.created", "created"), update: tr("ui.timeline.updated", "updated"),
    delete: tr("ui.timeline.deleted", "deleted"), import: tr("ui.timeline.imported", "imported"),
  };
  const term = query.trim().toLowerCase();
  const matches = rows.filter(r => (!editor || editor === r.entry.editor) && (!action || action === r.entry.kind)
    && (!term || [r.entLabel, r.typeLabel, r.entry.title, r.entry.comment, r.entry.ts, r.entry.editor]
      .some(text => text?.toLowerCase().includes(term))));
  const search = tr("ui.timeline.find", "Find a record or comment");
  // Only the visible list is filtered. Totals and integrity cover the complete log.
  const days: { key: string; label: string; rows: Row[] }[] = [];
  for (const r of matches.slice(0, limit)) {
    const d = new Date(r.entry.ts);
    const key = d.toISOString().slice(0, 10);
    const last = days[days.length - 1];
    if (last && last.key === key) last.rows.push(r);
    else days.push({ key, label: d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" }), rows: [r] });
  }

  return (
    <div className="content tl-wrap">
      <div className="page-head">
        <div>
          <h2 style={{ margin: 0 }}>{tr('ui.timeline.change-timeline', 'Change timeline')}</h2>
          <p className="hint" style={{ margin: "4px 0 0" }}><Sentence k="ui.timeline.every-change-across"
            en="Every change across “{0}”, newest first - hash-chained for tamper-evidence."
            parts={[study.name]} /></p>
        </div>
      </div>

      <SealPanel />

      {rows.length === 0 ? (
        <div className="empty" style={{ padding: "48px 24px" }}>{tr('ui.timeline.no-changes-recorded-yet', 'No changes recorded yet. Edit any entity (with an editor name and optional note) and it appears here.')}</div>
      ) : (
        <>
          <div className="tl-stats">
            <span><strong>{rows.length}</strong> {tr("ui.timeline.changes", "changes")}</span>
            <span><strong>{entities.size}</strong> {tr("ui.timeline.records", "records")}</span>
            <span><strong>{editors.size}</strong> {tr("ui.timeline.editors", "editors")}</span>
            <IntegrityBadge study={study} />
          </div>
          {!verdict.ok && (
            <div className="guide warn tl-warn">
              {verdict.chainBroken
                ? <>The log itself does not check out from entry {verdict.brokenAt} onwards - an entry was altered, removed or reordered outside the application.</>
                : <>
                    {verdict.drifted.length > 0 && <>{verdict.drifted.length} record{verdict.drifted.length === 1 ? " no longer matches" : "s no longer match"} what the log last recorded. </>}
                    {verdict.untracked.length > 0 && <>{verdict.untracked.length} record{verdict.untracked.length === 1 ? " is" : "s are"} not in the log at all. </>}
                    The file was edited outside the application. Import it again and confirm the changes to put the chain back on a defensible footing.
                  </>}
            </div>
          )}
          <div className="tl-filters">
            <input type="search" aria-label={search} placeholder={search} value={query}
              onChange={e => { setQuery(e.target.value); setLimit(100); }} />
            <select aria-label={tr("ui.timeline.editors", "editors")} value={editor}
              onChange={e => { setEditor(e.target.value); setLimit(100); }}>
              <option value="">{tr("ui.timeline.all-editors", "All editors")}</option>
              {Array.from(editors).filter(Boolean).map(name => <option key={name}>{name}</option>)}
            </select>
            <select aria-label={tr("ui.timeline.changes", "changes")} value={action}
              onChange={e => { setAction(e.target.value); setLimit(100); }}>
              <option value="">{tr("ui.timeline.all-actions", "All changes")}</option>
              {Object.entries(kinds).map(([k,v]) => <option value={k} key={k}>{v}</option>)}
            </select>
            <span aria-live="polite">{Math.min(matches.length, limit)} / {matches.length}</span>
            {(query || editor || action) && <button className="btn sm" onClick={() => {
              setQuery(""); setEditor(""); setAction(""); setLimit(100);
            }}>{tr("ui.search.clear-filters", "Clear filters")}</button>}
          </div>
          {!matches.length && <p>{tr("ui.entitysection.nothing-matches", "Nothing matches.")}</p>}
          {days.map((day) => (
            <div className="tl-day" key={day.key}>
              <div className="tl-day-h">{day.label}</div>
              <ul className="tl-list">
                {day.rows.map((r) => (
                  <li className={"tl-item" + (r.gone ? " tl-gone" : "") + (r.scope ? " tl-scope" : "")} key={r.entry.seq}
                    role={r.entity ? "button" : undefined} tabIndex={r.entity ? 0 : undefined}
                    title={r.entity ? tr("ui.timeline.open-this-record-s", "Open this record's change history")
                      : tr("ui.timeline.this-record-no-longer", "This record no longer exists")}
                    onClick={() => r.entity && setOpenRec(r.entity)}
                    onKeyDown={(e) => { if (r.entity && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setOpenRec(r.entity); } }}>
                    <span className="tl-time mono">{new Date(r.entry.ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
                    <span className="tl-dot" style={{ background: r.color }} />
                    <span className="tl-body">
                      <span className="tl-line1">
                        <span className="tl-ent">{r.entLabel}</span>
                        <span className="tl-type" style={{ color: r.color, borderColor: `color-mix(in oklch, ${r.color} 45%, transparent)` }}>{r.typeLabel}</span>
                        {r.entry.kind === "delete" && <span className="tl-kind del">{kinds.delete}</span>}
                        {r.entry.kind === "import" && <span className="tl-kind imp">{kinds.import}</span>}
                      </span>
                      <span className="tl-line2">
                        <span className="tl-who">{r.entry.editor}</span>
                        <span className="tl-what">{changeActionText(tax, study, r.entity, r.entry)}</span>
                        {r.entry.comment && <span className="tl-note">“{r.entry.comment}”</span>}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {matches.length > limit && <button className="btn" onClick={() => setLimit(n => n + 100)}>
            {tr("ui.timeline.more", "Show older changes")} · {matches.length - limit}
          </button>}
        </>
      )}
      {openRec && <ChangeHistoryModal tax={tax} study={study} record={openRec} onClose={() => setOpenRec(null)} />}
    </div>
  );
}
