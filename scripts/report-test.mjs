// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// The documents a study is made into: whatever a record says, they show it and do nothing.
// Run: npm run test:report
import { pathToFileURL } from "node:url";

const at = (k) => import(pathToFileURL(process.env[k]).href);
const { reportMarkdown, reportHtml } = await at("MOD_R");
const { DEFAULT_TAXONOMY } = await at("MOD_P");
const { makeSampleStudy } = await at("MOD_S");
const { referenceDocuments, referenceDocumentsHtml } = await at("MOD_D");

let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  cond ? pass++ : fail++;
  console.log(`${cond ? "✓" : "✗"} ${name}${detail && !cond ? `  (${detail})` : ""}`);
};
const tax = DEFAULT_TAXONOMY, study = makeSampleStudy();

// ── text from a study is text ───────────────────────────────────────────────
// A study arrives as a file from somebody else, and its texts go into a document opened in
// the application's own origin. Whatever is written in any field, the report shows it.
{
  const X = `<img src=x onerror=alert(1)>`;
  const hostile = [X, "# Not a heading", "---", "", "| a | b |", "|---|---|", "| c | d |", "", "```", "code", "```",
    "[link](javascript:alert(1))", "", "- **Label:** no chip (3/4)", "- plain", "", "Kept **bold** and asset_id"].join("\n");
  const title = `${X}\n# T |*_\`[a](javascript:b)" onload="z`;
  const bad = JSON.parse(JSON.stringify(study)), badTax = JSON.parse(JSON.stringify(tax));
  const taint = (v) => (typeof v === "string" ? v : "") + title;
  Object.assign(bad, { name: taint("Study"), organization: taint("Org"), scope: hostile, sector: taint("Sector") });
  for (const e of bad.entities) {
    const t = badTax.entityTypes.find((x) => x.key === e.type);
    e.source = title;
    for (const f of t.fields) {
      if (f.type === "textarea") e.values[f.key] = hostile;
      else if (f.type === "text") e.values[f.key] = taint(e.values[f.key]);
      else if (f.type === "enum" && !f.toggle && f.key === "category") e.values[f.key] = title;
    }
  }
  bad.log = [{ seq: 1, ts: title, editor: title, kind: "update", entity: "x", entityType: "x", title, comment: title, prevHash: "", hash: "" }];
  for (const t of badTax.entityTypes) { t.labelPlural = taint(t.labelPlural); for (const f of t.fields) { f.label = taint(f.label); if (f.scaleLabels) f.scaleLabels = f.scaleLabels.map(taint); } }
  for (const g of badTax.groups) { g.label = taint(g.label); g.description = taint(g.description); }

  // Every tag of the document, against the tags of the same report without the hostile text.
  const tags = (h) => h.slice(h.indexOf("<body>")).match(/<[a-z][^>]*>/gi) ?? [];
  const known = new Set(tags(reportHtml(tax, study)).map((x) => /^<([a-z0-9]+)/i.exec(x)[1]));
  for (const [what, t] of [["records", tax], ["records and a taxonomy", badTax]]) {
    const short = reportHtml(t, bad, true);
    ok(`the summary holds against hostile ${what}`, !tags(short).some((x) => /^<(img|script)|\son\w+=/i.test(x)) && !/href="(?!https:|#section-\d+"|#contents")/.test(short)
      && !reportMarkdown(t, bad, true).split("\n").some((l) => /^\s*<img|^# Not|^```/.test(l)));
    const html = reportHtml(t, bad), all = tags(html);
    ok(`no element comes out of hostile ${what}`, !all.some((x) => !known.has(/^<([a-z0-9]+)/i.exec(x)[1]) && !/^<(br|ol|em)\b/.test(x)), [...new Set(all.map((x) => x.slice(0, 40)))].filter((x) => /img|script/.test(x)).join(" "));
    ok("...nor an attribute", !all.some((x) => /\son\w+=/i.test(x)));
    ok("...nor a link", all.filter((x) => /^<a /.test(x)).length === tags(reportHtml(tax, study)).filter((x) => /^<a /.test(x)).length && !/href="(?!https:|#section-\d+"|#contents")/.test(html));
    ok("...and nothing the report uses inside itself is left over", !/[\u0000-\u0008\u000b-\u001f]/.test(html + reportMarkdown(t, bad)));
  }
  const html = reportHtml(tax, bad);
  const count = (h, re) => (h.match(re) ?? []).length;
  const clean = reportHtml(tax, { ...study, log: bad.log });
  for (const [what, re] of [["headings", /<h[1-4][ >]/g], ["tables", /<table/g], ["cards", /<div class="ent">/g], ["code blocks", /<pre/g], ["rules", /<hr>/g], ["level bars", /class="lvl/g]])
    ok(`the document keeps its ${what}`, count(html, re) === count(clean, re), `${count(html, re)} against ${count(clean, re)}`);
  ok("the text is shown as written", html.includes("&lt;img src=x onerror=alert(1)&gt;<br># Not a heading<br>---"));
  ok("...with its own formatting", html.includes("<li><strong>Label:</strong> no chip (3/4)</li><li>plain</li>") && html.includes("Kept <strong>bold</strong> and asset_id"));
  ok("the report runs no scripts, whatever is in it", /Content-Security-Policy" content="default-src 'none'/.test(html));

  // The reference documents take the same way out.
  {
    const set = referenceDocumentsHtml(tax, bad).text, all = tags(set);
    ok("the reference documents hold the same line", !all.some((x) => /^<(img|script)|\son\w+=/i.test(x)) && !/href="(?!https:)/.test(set));
    ok("...keep their tables and headings", count(set, /<table/g) === count(referenceDocumentsHtml(tax, study).text, /<table/g) && count(set, /<h[1-4]>/g) === count(referenceDocumentsHtml(tax, study).text, /<h[1-4]>/g));
    ok("...and show a long text formatted", set.includes("<li><strong>Label:</strong> no chip (3/4)</li>"));
    ok("...in Markdown too", !referenceDocuments(tax, bad).text.split("\n").some((l) => /^\s*<img|^\s*# Not|^```/.test(l)));
  }

  const m = reportMarkdown(tax, bad).split("\n");
  ok("in Markdown no line of a record opens HTML, a heading or a table",
    !m.some((l) => /^\s*<img|^# Not|^\|? ?a \| b|^```/.test(l)), m.find((l) => /^\s*<img|^# Not|^```/.test(l)));
  ok("...and the lines are still there", m.some((l) => l.startsWith("\\# Not a heading")) && m.some((l) => l.startsWith("\\<img src=x")));
  ok("a name of one word with underscores is not escaped", reportMarkdown(tax, { ...study, organization: "team_blue_7" }).includes(":** team_blue_7"));
}

// ── the summary, and finding one's way ──────────────────────────────────────
{
  const md = reportMarkdown(tax, study), html = reportHtml(tax, study), short = reportMarkdown(tax, study, true);
  ok("the summary keeps the register and the decisions, in plain Markdown", short.includes("## Risk register") && short.includes("## Risk treatment") && !/<svg|<table/.test(short));
  ok("...and is a fraction of the report", short.length < md.length / 10, `${short.length} of ${md.length}`);
  ok("the Markdown report writes its tables and chains as Markdown", !/<table|kc-wrap/.test(md) && md.includes("**Kill Chain**"));
  for (const [label, report] of [["HTML", html], ["Markdown", md]]) {
    const ids = [...report.matchAll(/#(section-\d+)/g)].map((m) => m[1]);
    ok(label + " contents link to unique chapters", ids.length > 5 && new Set(ids).size === ids.length && ids.every((id) => report.includes('id="' + id + '"')));
  }
  ok("the reference documents carry no contents of their own", !referenceDocumentsHtml(tax, study).text.includes('id="contents"'));
  ok("an identifier stays on one line", /<td class="nw">/.test(html));
}

// ── what defends a chain, and what is out of scope ──────────────────────────
{
  const part = (md) => { const i = md.indexOf("## Chain defence"); return md.slice(i, md.indexOf("\n---", i)); };
  const s = JSON.parse(JSON.stringify(study));
  const step = s.entities.find((e) => e.type === "kill_chain_step" && Number(e.values.step_order) === 4);
  ok("a step only recovery answers to is not called defended", /nothing prevents or detects here/.test(part(reportMarkdown(tax, s)).split("\n").find((l) => l.startsWith(`- ${step.values.name}`)) ?? ""));
  step.values.scope = "out of scope";
  ok("a step out of scope leaves the section", !part(reportMarkdown(tax, s)).includes(`- ${step.values.name}`));
}

// ── one attack, several damages ─────────────────────────────────────────────
{
  const s = JSON.parse(JSON.stringify(study));
  const op = s.entities.find((e) => e.type === "operational_scenario"), strat = s.entities.find((e) => e.id === op.values.strategic_scenario);
  const other = s.entities.find((e) => e.type === "feared_event" && e.id !== strat.values.feared_event);
  s.entities.find((e) => e.type === "kill_chain_step" && e.values.operational_scenario === op.id).values.leads_to = [other.id];
  const paths = (x) => { const md = reportMarkdown(tax, x), i = md.indexOf("## Attack paths"); return md.slice(i, md.indexOf("</svg>", i)); };
  const lines = (x) => (paths(x).match(/<path/g) ?? []).length;
  ok("the attack-path drawing leads one scenario to both damages", lines(s) === lines(study) + 1, `${lines(s)} against ${lines(study)}`);
}

console.log(`\n${pass}/${pass + fail} report assertions passed · ${fail} failed`);
process.exit(fail ? 1 : 0);
