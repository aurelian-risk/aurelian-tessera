// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { requireFreshBuild } from "./built.mjs";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: "de-DE", reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(requireFreshBuild(process.cwd())).href);
  await page.getByText("Beispielstudie laden").click();
  const tabs = page.locator(".ws-tab");
  const check = async (group, title) => {
    const row = page.locator("tr.row-revealed.expanded");
    await row.waitFor();
    assert.equal(await tabs.nth(group).getAttribute("aria-selected"), "true");
    const name = await row.locator(".name").innerText();
    assert.ok(name.includes(title), `${title} in step ${group}, found ${name}`);
    assert.ok(await row.evaluate(el => el === document.activeElement));
    const r = await row.boundingBox();
    assert.ok(r.y > 0 && r.y < page.viewportSize().height, title);
  };
  const back = page.locator(".flow-return");
  await tabs.nth(6).click();
  await page.setViewportSize({ width:1024, height:760 });
  const board = page.locator(".ff-board");
  const pos = () => board.evaluate(el => [el.scrollLeft, el.scrollTop, el.closest(".main").scrollTop]);
  await page.locator(".ff-toggle").first().click();
  await board.evaluate(el => el.scrollTo(el.scrollWidth, 120));
  const pick = page.locator(".ff-columns > section").nth(4).locator(".ff-go").nth(4);
  await pick.focus();
  const before = await pos();
  assert.ok(before[0] > 0 && before[1] > 0);
  await page.keyboard.press("Enter");
  await page.locator("tr.row-revealed").waitFor();
  await back.click();
  assert.deepEqual(await pos(), before);
  assert.equal(await page.locator(".ff-toggle").first().getAttribute("aria-expanded"), "false");
  assert.ok(await pick.evaluate(el => document.activeElement === el));
  await page.locator(".ff-toggle").first().click();
  await page.setViewportSize({ width:1440, height:900 });
  for (const i of [0,1,2,3,4,5]) {
    await tabs.nth(6).click();
    const card = page.locator(".ff-columns .ff-column").nth(i).locator(".ff-row").first();
    const title = await card.locator(".ff-entry").innerText();
    await card.hover();
    await card.locator(".ff-go").click();
    await check(i, title);
  }
  await tabs.nth(6).click();
  await page.locator(".ff-search").fill("Übergang ins Leitsystem");
  await page.locator(".ff-entry").click();
  await page.locator(".ff-right [data-kind=step] button").filter({ hasText: "Verschlüsselung der Leitstellenserver" }).click();
  await page.locator(".ff-card footer button").first().click();
  await page.locator(".ff-show").click();
  await check(2, "Verschlüsselung der Leitstellenserver");
  await back.click();
  assert.match(await page.locator(".ff-card h2").innerText(), /Verschlüsselung der Leitstellenserver/);
  assert.ok(await page.locator(".ff-details").isVisible());
  await page.locator(".ff-back").click();
  assert.match(await page.locator(".ff-card h2").innerText(), /Übergang ins Leitsystem/);
  await page.getByRole("button", { name: "Im Workshop anzeigen", exact:true }).click();
  await check(2, "Übergang ins Leitsystem");
  await back.click();
  await page.locator(".ff-back").click();
  assert.equal(await page.locator(".ff-search").inputValue(), "Übergang ins Leitsystem");
  await tabs.first().click();
  await tabs.nth(2).click();
  assert.equal(await page.locator("tr.row-revealed").count(), 0);
  await page.setViewportSize({ width:390, height:844 });
  await tabs.nth(6).click();
  await page.locator(".ff-jump button").last().click();
  const mobile = page.locator(".ff-columns .ff-column:visible .ff-row").first();
  const title = await mobile.locator(".ff-entry").innerText();
  await mobile.locator(".ff-go").focus();
  await page.keyboard.press("Enter");
  await check(5, title);
  await back.click();
  assert.equal(await page.locator(".ff-jump button").last().getAttribute("aria-pressed"), "true");
  console.log("Flow return with history, filters, folds and scroll passed. Direct jumps to workshops 1-6, focus card, manual revisit and mobile keyboard passed.");
} finally {
  await browser.close();
}
