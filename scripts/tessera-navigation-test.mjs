// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Run against the portable build with node scripts/tessera-navigation-test.mjs.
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
  await tab(1);
  await scrollToPanel(/^Anforderungen$/);
  const register = page.locator(".panel").filter({has: page.locator("h3", {hasText:/^Anforderungen$/})});
  const rows = register.locator(".row-open");
  const pager = register.locator(".register-pages select");
  assert.equal(await rows.count(), 50);
  const expand = register.locator(".desc .rich-more").first();
  await expand.click();
  const full = register.locator(".desc .rich-clamp.open").first();
  assert(await full.evaluate(e => e.scrollHeight <= e.clientHeight + 1));
  await expand.click();
  await pager.selectOption("20");
  assert.equal(await rows.count(), 15);
  const last = await rows.last().getAttribute("aria-label");
  await pager.selectOption("0");
  await rows.first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  assert.equal(await rows.nth(1).getAttribute("aria-expanded"), "true");
  const position = () => page.locator(".main").evaluate(e => e.scrollTop);
  const y = await position();
  await scrollToPanel("Aus dem Katalog");
  assert(await position() > y);
  await page.locator(".main").evaluate((el,top)=>el.scrollTop=top,y);
  assert.equal(await position(), y);
  assert.equal(await rows.nth(1).getAttribute("aria-expanded"), "true");
  const input = register.locator(".tbl-search input");
  await input.fill(last);
  await rows.last().waitFor();
  assert.equal(await rows.last().getAttribute("aria-label"), last);
  await input.fill("");
  await pager.selectOption("-1");
  assert.equal(await rows.count(), 1015);
  await pager.selectOption("0");
  await page.locator(".gs-open").click();
  await page.locator(".gs-input").fill(last);
  await page.locator(".gs-row").filter({hasText:last}).first().click();
  await page.locator(".gs-go").first().click();
  await register.locator(".row-revealed").waitFor();
  assert.equal(await pager.inputValue(), "20");
  await tab(6);
  const top = await page.locator(".ff-columns > section").evaluateAll(cols => cols.map(c => c.offsetTop));
  assert.equal(top.length, 6);
  assert.equal(new Set(top).size, 1);
  await page.setViewportSize({ width:390, height:844 });
  await tab(7);
  await page.locator(".gi-e").first().click();
  const toggle = page.locator(".graph-index-toggle");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await toggle.click();
  assert(await page.locator(".graph-search").isVisible());
  for (const label of ["Kurzbericht", "Vollbericht"]) {
    await page.getByRole("button", {name:"Bericht", exact:true}).click();
    await page.getByText(label, {exact:true}).click();
    const [report] = await Promise.all([page.waitForEvent("popup"), page.getByText("Im Browser öffnen (HTML)").click()]);
    await report.waitForLoadState();
    await report.setViewportSize({width:390,height:844});
    assert.equal(await report.evaluate(()=>document.documentElement.scrollWidth), 390);
    await report.close();
  }
  await page.setViewportSize({ width:1440, height:940 });
  await page.getByRole("button", {name:"Historie", exact:true}).click();
  const filter = page.locator(".tl-filters input");
  await filter.waitFor();
  assert.equal(await page.locator(".tl-item").count(), 100);
  await filter.fill("Betrieb der Netzleitstelle");
  assert(await page.locator(".tl-item").count() > 0);
  await filter.fill("xyz-000-nonexistent");
  assert.equal(await page.locator(".tl-item").count(), 0);
  await filter.fill("");
  await page.getByText(/Ältere Änderungen anzeigen/).click();
  assert.equal(await page.locator(".tl-item").count(), 200);
  console.log("Register paging, keyboard, section return, search, six steps, mobile graph, reports and history passed.");
} finally {
  await browser.close();
}
