// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Run against the portable build with node scripts/tessera-agenda-test.mjs.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { requireFreshBuild } from "./built.mjs";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: "de-DE", reducedMotion: "reduce", viewport: { width: 1440, height: 940 } });
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(requireFreshBuild(process.cwd())).href);
  assert.match(await page.locator(".sample-path figcaption").innerText(), /Stadtwerke Falkenried$/);
  await page.getByText("Beispielstudie laden").click();
  const tab = i => page.locator(".ws-tab").nth(i).click();
  assert.equal(await page.locator(".ws-tabs select").count(),0);
  const out=process.env.PREVIEW_DIR;
  const shot=async n=>{ if(out) await page.screenshot({path:out+"/"+n+".png"}) };
  await page.getByRole("button",{name:"Bericht",exact:true}).click();
  await page.getByText("Kurzbericht",{exact:true}).click();
  const [report]=await Promise.all([page.waitForEvent("popup"),page.getByText("Im Browser öffnen (HTML)").click()]);
  await report.waitForLoadState();
  assert.match(await report.locator(".summary-strip").innerText(),/Zusammenfassung für die Leitung/i);
  if (out) await report.pdf({path:out+"/short.pdf",format:"A4",printBackground:true,margin:{top:"14mm",bottom:"14mm",left:"10mm",right:"10mm"}});
  await report.close();
  await page.locator(".panel-head .btn.primary").first().click();
  const modal=page.locator(".form-dialog");
  await modal.locator(".modal-lg-foot .primary").click();
  const input=modal.locator(".field input").first();
  assert(await input.evaluate(el=>document.activeElement===el));
  assert(await modal.locator(".field-error").first().isVisible());
  await shot("form");
  await page.setViewportSize({width:390,height:844});
  assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await shot("formsmall");
  await input.fill("Testeintrag");
  await input.press("Control+Enter");
  await modal.waitFor({state:"detached"});
  await page.setViewportSize({width:1440,height:940});
  await tab(1);
  const reg=page.locator(".panel").filter({has:page.locator("h3",{hasText:/^Anforderungen$/})});
  const search=reg.locator(".tbl-search input");
  await reg.getByText("Kompakt",{exact:true}).click();
  await search.fill("Governance");
  await reg.getByText("Filter merken",{exact:true}).click();
  await tab(0);
  await tab(1);
  assert.equal(await search.inputValue(),"");
  assert.equal(await reg.getByText("Kompakt",{exact:true}).getAttribute("aria-pressed"),"true");
  await reg.getByText("Filter laden",{exact:true}).click();
  assert.equal(await search.inputValue(),"Governance");
  await reg.getByText("Gespeicherten Filter löschen",{exact:true}).click();
  await tab(2);
  await page.getByRole("button",{name:"Vorher / Nachher"}).click();
  await page.locator(".rm-journey circle").first().waitFor();
  await shot("compare");
  await page.getByText("Dunkles Thema").click();
  await page.waitForTimeout(450);
  await shot("night");
  await tab(6);
  await page.locator(".ff-entry").first().click();
  await page.locator(".ff-group button").first().hover();
  await page.locator(".ff-wires path[data-traced=true]").waitFor();
  await shot("flowdetail");
  console.log("Summary, modal validation, keyboard save, mobile, presets and Flow highlighting passed.");
} finally {
  await browser.close();
}
