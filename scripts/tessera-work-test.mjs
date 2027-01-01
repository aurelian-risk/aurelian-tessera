// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Run against the portable build with node scripts/tessera-work-test.mjs.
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
  const scrollToPanel = async title => {
    const heading = page.locator(".hs-group .panel-head h3").filter({hasText:title}).first();
    await heading.evaluate(el=>{
      const root=el.closest(".main");
      root.scrollTop += el.closest(".panel").getBoundingClientRect().top - root.querySelector(".study-head").getBoundingClientRect().bottom - 10;
    });
  };
  const shot = async name => {
    if (!process.env.PREVIEW_DIR) return;
    await page.mouse.move(0,0);
    await page.waitForTimeout(200);
    await page.screenshot({path:process.env.PREVIEW_DIR+"/"+name+".png"});
  };
  const strip = page.locator(".work-strip");
  await strip.waitFor();

  await shot("overview");
  const values = (await strip.locator("b").allTextContents()).slice(0,4);
  assert.deepEqual(values.slice(0,3),["2 / 396","83","1 → 0"]);
  for (const label of ["Kurzbericht","Vollbericht"]) {
    await page.getByRole("button",{name:"Bericht",exact:true}).click();
    await page.getByText(label,{exact:true}).click();
    const [report] = await Promise.all([page.waitForEvent("popup"),page.getByText("Im Browser öffnen (HTML)").click()]);
    await report.waitForLoadState();
    assert.deepEqual(await report.locator(".summary-strip dd").allTextContents(),values);
    if (process.env.PREVIEW_DIR) await report.screenshot({path:process.env.PREVIEW_DIR+"/"+label+".png"});
    await report.close();
    await page.getByRole("button",{name:"Bericht",exact:true}).click();
    const [download] = await Promise.all([page.waitForEvent("download"),page.locator(".menu-item").filter({hasText:"Markdown"}).click()]);
    const {readFile} = await import("node:fs/promises");
    const md = await readFile(await download.path(),"utf8");
    assert(md.includes("Stand im Geltungsbereich"));
    for (const val of values) assert(md.includes("| "+val+" |"));
  }
  await strip.locator("button").nth(1).click();
  const first = page.locator(".work-list button").first();
  const ref = await first.locator("small").innerText();
  await first.click();
  const reg = page.locator(".panel").filter({has:page.locator("h3",{hasText:/^Anforderungen$/})});
  await reg.locator(".row-revealed").waitFor();
  assert((await reg.locator(".row-revealed").innerText()).includes(ref));
  await scrollToPanel(/^Anforderungen$/);
  await reg.getByText("Kompakt",{exact:true}).click();
  assert.equal(await reg.locator(".row-clickable .desc:visible").count(),0);
  await reg.getByText("Seitenansicht",{exact:true}).click();
  const side=page.locator(".record-side");
  await side.waitFor();
  assert((await side.locator("header").innerText()).includes(ref));
  assert(!(await side.innerText()).includes("In scope:"));
  await shot("side");
  await page.keyboard.press("Escape");
  await side.waitFor({state:"detached"});
  await shot("compact");
  await scrollToPanel(/Nachvollziehbarkeit/);
  await page.getByText("Praktiken × Zielobjekte").click();
  await scrollToPanel(/Nachvollziehbarkeit/);
  const grid=page.locator(".coverage-scroll");
  await grid.waitFor();

  const scope=page.getByText("Nur im Geltungsbereich",{exact:true}).last();
  await scope.click();
  assert((await grid.locator("button").count()) > 0);
  await shot("coverage");
  await scope.click();
  const button=grid.locator("button").first();
  const total=Number((await button.innerText()).split("/")[1]);
  await button.click();
  assert.equal(await page.locator(".kcm-step").count(),Math.min(total,50));
  await page.getByText(/Auswahl aufheben ×/).click();
  assert.equal(await page.locator(".kcm-step").count(),0);
  await page.locator(".fw-name").first().click();
  await page.getByText(/Weitere anzeigen · 50/).click();
  assert.equal(await page.locator(".kcm-step").count(),100);
  await page.setViewportSize({width:390,height:844});
  await scrollToPanel(/Nachvollziehbarkeit/);
  await shot("coverage-mobile");
  await tab(0);
  assert.equal(await page.locator(".main").evaluate(el=>el.scrollTop),0);
  await shot("overview-mobile");
  await page.setViewportSize({width:1440,height:940});
  await tab(7);
  await page.locator(".focus-drawing").waitFor();
  await shot("network");
  console.log("Overview, register, side panel, coverage filters and paging passed.");
} finally {
  await browser.close();
}
