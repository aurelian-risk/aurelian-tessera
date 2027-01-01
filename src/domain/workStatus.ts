// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
import { getLanguage } from "./i18n";
import { getType, isSetBack, ratingOf, scaleMax } from "./taxonomy";
import type { Study, Taxonomy } from "./types";
import { residualPos } from "./treatment";
import { band } from "./viz";

export function workStatus(tax: Taxonomy, study: Study, now = new Date()) {
  if (!getType(tax, "requirement")?.fields.some(f => f.key === "umsetzung")) return null;
  const active = study.entities.filter(e => ["requirement","security_measure","strategic_scenario"].includes(e.type) && !isSetBack(tax,e));
  const req = active.filter(e => e.type === "requirement");
  const done = req.filter(e => e.values.umsetzung === "ja");
  const must = req.filter(e => e.values.modal_verb === "MUSS" && e.values.umsetzung !== "ja");
  const [x,y] = getType(tax,"strategic_scenario")?.fields.filter(f => f.type === "scale") ?? [];
  // Match RiskMatrix: untreated scenarios stay at their starting position.
  // Never count an incomplete assessment as a low risk.
  const treatments = new Map(study.entities.filter(e => e.type === "risk_treatment")
    .map(e => [e.values.strategic_scenario,e]));
  const elevated = (a:number,b:number) => ["poor","bad"].includes(band(1 - (a / scaleMax(x)) * (b / scaleMax(y))));
  let residual = 0, rated = 0;
  const critical = active.filter(e => {
    if (e.type !== "strategic_scenario" || !x || !y) return false;
    const a = ratingOf(e,x), b = ratingOf(e,y);
    if (a === null || b === null) return false;
    rated++;
    const treatment = treatments.get(e.id);
    const pos = treatment ? residualPos(study,tax,e,treatment,x.key,y.key,study.calibration) : {x:a,y:b};
    if (elevated(pos.x,pos.y)) residual++;
    return elevated(a,b);
  });
  const today = [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  const late = active.filter(e => {
    const due = String(e.values.termin ?? "");
    return e.type === "security_measure" && e.values.status !== "Implemented" &&
      /^\d{4}-\d{2}-\d{2}$/.test(due) && due < today && Number.isFinite(Date.parse(due)) &&
      new Date(due).toISOString().slice(0,10) === due;
  });
  const de = getLanguage() === "de";
  return [
    { label:de ? "Anforderungen umgesetzt" : "Requirements implemented", value:done.length+" / "+req.length, items:done },
    { label:de ? "Offene MUSS-Anforderungen" : "Open mandatory requirements", value:String(must.length), items:must },
    { label:de ? "Hohe und kritische Risiken vor und nach Behandlung" : "High and critical risks before and after treatment", value:rated ? critical.length+" → "+residual : "–", items:critical },
    { label:de ? "Überfällige Maßnahmen" : "Overdue measures", value:String(late.length), items:late }
  ];
}
