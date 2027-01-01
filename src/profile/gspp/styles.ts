// This product, set as a document.
//
// Tokens carry a palette. They do not carry a different KIND of page, and that is what
// separates this build from its sibling: the engine assembles cards on a tinted ground,
// the BSI's "Leitfaden zur Methodik Grundschutz++" is a printed page - one measure, rules
// instead of frames, tables with real cell borders and a caption underneath, section
// numbers rather than tabs, and no ornament anywhere.
//
// Everything below restates engine rules to that end. It is deliberately small and only
// touches appearance; nothing here changes behaviour, and src/styles/*.css stays identical
// to upstream so the two products keep merging cleanly.
export const STYLES = `
/* ── The page ───────────────────────────────────────────────────────── */
body { font-family: var(--font-display); font-size: 13.5px; line-height: 1.5; }
/* 1180 was a reading width, and this product's pages are registers rather than prose. The
   widest one - Requirements, with the security level, the implementation state, the scope
   and the assets it applies to - measures 1276px, so at 1180 the last two columns sat
   outside the panel at every window size and could only be reached by a scrollbar inside
   it. 1380 fits the widest register with slack; beyond that a line of body text gets long
   enough to lose. 1420, not 1356: between .content and the table body another 44px go to
   the panel and the scrollbar gutter, which is only visible by measuring. */
.content { padding: 34px 40px 60px; max-width: 1420px; }

/* Sidebar: a spine, not a floating panel. Set at reading size - a caption is still text,
   and 11px under a 15px name is a label nobody reads. */
.sidebar { background: var(--bg-1); border-right: 1px solid var(--border-strong); padding: 22px 16px; }
.sidebar .nav-item { border-radius: 0; font-size: 13.5px; padding: 9px 10px; }
.nav-section { font-size: 11.5px; letter-spacing: 0.08em; }
/* The mark sits on the first line of the name, not on the middle of the block. */
.brand { align-items: flex-start; gap: 11px; padding: 2px 6px 16px;
  border-bottom: 1px solid var(--border-strong); margin-bottom: 12px; }
.brand .logo-mark { margin-top: -5px; }
.brand .name { font-size: 16.5px; line-height: 1.25; letter-spacing: 0; }
.brand .tag { font-size: 12.5px; line-height: 1.35; color: var(--fg-muted); margin-top: 2px; }
.sidebar > :last-child { font-size: 11.5px; }

/* Running head: the issuer's line above a rule, as on every page of the guide. */
.topbar { background: none; border-bottom: 2px solid var(--fg); padding-bottom: 10px; }
.topbar .title { font-size: 19px; font-weight: 600; letter-spacing: 0; }

/* The rule under the name and the one under the running head are one line. */
@media (min-width: 951px) {
  .sidebar { padding-top: 0; }
  .brand { min-height: 71px; box-sizing: border-box; padding-block: 14px 10px; margin-bottom: 12px; flex-shrink: 0; }
  .topbar { min-height: 71px; box-sizing: border-box; }
  .studies { padding-top: 0; }
  .studies .page-head { min-height: 71px; box-sizing: border-box; margin-bottom: 24px; }
}

/* ── The first page ─────────────────────────────────────────────────── */
/* What one can do, and beside it the example as a figure with a caption: set like a page
   of the guide, two columns under one rule, no card around it. */
.studies .page-head { align-items: center; padding-bottom: 10px; border-bottom: 2px solid var(--fg); }
.studies .grad-text { -webkit-text-fill-color: currentColor; color: var(--fg); background: none; }
.study-intro { display: grid; grid-template-columns: minmax(0, .93fr) minmax(340px, 1fr);
  gap: clamp(32px, 5vw, 80px); align-items: center; text-align: left; margin: 6vh auto;
  padding: 0; background: none; border: 0; box-shadow: none; max-width: 1120px;
  font-size: 15px; line-height: 1.6; }
.study-intro .study-start h3 { font-size: 25px; margin: 0 0 10px; }
.study-intro .study-start > div { flex-wrap: wrap; }
.sample-path { margin: 0; border-top: 2px solid var(--fg); padding: 14px 0 0; font-size: 13.5px; }
.sample-path figcaption { font-size: 20px; line-height: 1.25; color: var(--fg); }
.sample-path figcaption small { display: block; font: 600 11.5px/1.5 var(--font-sans); color: var(--fg-muted); margin-bottom: 4px; }
.sample-path ol { padding: 0; margin: 0; list-style: none; }
.sample-path li { position: relative; display: grid; grid-template-columns: 50px 1fr; gap: 18px;
  align-items: center; padding: 12px 0; min-height: 92px; line-height: 1.5; }
.sample-path li:not(:last-child)::after { content: ""; position: absolute; top: calc(50% + 25px);
  height: calc(100% - 50px); left: 24px; border-left: 1px dashed var(--border-strong); }
.sample-path li strong { display: block; color: var(--fg); font-size: 15px; }
.sample-path li svg { width: 50px; color: var(--primary); }
.sample-path > button { margin-top: 12px; }
.path-modes { display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 8px 0 6px; border-bottom: 1px solid var(--hairline); }
.path-modes button { font: inherit; font-weight: 600; color: var(--fg-muted); background: transparent;
  cursor: pointer; border: 0; padding: 7px 0; border-bottom: 3px solid transparent; }
.path-modes button[aria-pressed=true] { border-color: var(--primary); color: var(--fg); }
.path-modes button:hover { color: var(--fg); }
@media (max-width: 1050px) { .study-intro { grid-template-columns: minmax(0, 1fr); margin: 28px auto; max-width: 600px; } }

/* ── Sections ───────────────────────────────────────────────────────── */
/* A numbered section list, not a row of tabs. */
.ws-tabs { background: none; border: 0; border-bottom: 1px solid var(--border-strong);
  border-radius: 0; padding: 0; gap: 2px; box-shadow: none; }
.ws-tab { border-radius: 0; background: none; border: 0;
  padding: 9px 13px; font-family: var(--font-display); font-size: 13.5px; box-shadow: none; }
/* The open section is marked once: the engine's bar, squared and laid over the rule, so
   the rule thickens under it rather than a second line standing above it. */
.ws-steps .ws-tab::after { left: 8px; right: 8px; bottom: -1px; height: 3px; border-radius: 0; }
/* A section number, set as a number: no dot, no shadow, no colour fill. */
.ws-tab .num { width: auto; height: auto; border-radius: 0; background: none; box-shadow: none;
  text-shadow: none; display: inline; color: var(--fg-subtle); font-weight: 600; font-size: 12.5px;
  font-variant-numeric: tabular-nums; }
.ws-tab:hover .num, .ws-tab.plain .num, .ws-tab.plain.active .num {
  background: none; box-shadow: none; }
.ws-tab.plain .num { width: 15px; height: 15px; display: grid; }
.ws-steps .ws-tab.active { background: none; color: var(--fg); font-weight: 700; box-shadow: none; }
.ws-views .ws-tab.active { font-weight: 700; }
.ws-tab.active .num, .ws-steps .ws-tab.active .num { color: var(--ws, var(--fg)); background: none; box-shadow: none; text-shadow: none; }
.ws-tab:hover { background: none; transform: none; color: var(--fg); }
.ws-sep { border-left: 1px solid var(--border-strong); margin: 0 8px; }

/* ── Panels: headed sections on the page, not cards ─────────────────── */
.panel { border-radius: 0; border: 0; border-top: 1px solid var(--border-strong);
  background: none; box-shadow: none; backdrop-filter: none; margin-bottom: 26px; }
/* The panel has no ground of its own, so a head that stays in view shows the page's. */
.panel { --panel-ground: transparent; }
.panel-head { padding: 12px 0 8px; border-bottom: 1px solid var(--hairline); }
.panel-head h3 { font-size: 15px; font-weight: 700; letter-spacing: 0; }
.panel-body { padding: 0; }
/* The engine marks a workshop with a coloured bar down the left edge. Here the colour
   belongs to the section rule, which is where a document carries it. */
.ws-accent::before { left: 0; right: 0; bottom: auto; top: -1px; width: auto; height: 2px; }

/* ── Tables, as the guide sets them ─────────────────────────────────── */
.tbl { border: 1px solid var(--border-strong); font-family: var(--font-display); font-size: 12.5px; }
.tbl th { border: 1px solid var(--border-strong); border-bottom-color: var(--fg-subtle); background: var(--bg-hover);
  --th-tint: var(--bg-hover);
  text-transform: none; letter-spacing: 0; font-size: 12px; font-weight: 700;
  font-style: italic; text-align: center; padding: 6px 8px;
  /* The engine keeps a heading on one line and ends it in an ellipsis. That fits a language
     whose words are short: at 1280px four English headings ran out of their column and
     fifteen German ones, and the column is a fixed share of the table, so the room does not
     grow. "Eintrittswahrscheinlichkeit" has no shorter synonym - it read
     "Eintrittswahrscheinl…" - so the line has to break instead. Hyphenation splits a
     compound where the language allows; the page carries lang="de", which is what the
     browser reads to know where that is. */
  white-space: normal; overflow: visible; text-overflow: clip;
  overflow-wrap: break-word; hyphens: auto; vertical-align: bottom; }
.tbl td { border: 1px solid var(--hairline); padding: 6px 8px; }
/* A wide register scrolls inside its own section. The engine clips the panel to round its
   corners; with square corners there is nothing to round, and the clip was what cut the
   last columns off silently - worse than a scrollbar. */
.panel { overflow: visible; }
.panel-body { overflow-x: auto; }
.tbl tbody tr:hover td { background: var(--bg-hover); }
.tbl .name { font-weight: 600; }
/* A chip carries a record's name - arbitrary text, often long - and may break anywhere
   rather than push the column out. A badge carries a VALUE from a fixed vocabulary, and
   "anywhere" lets its word shrink to one character: inside the flex badge that put the
   scale bars beside "hoc h" and "kriti sch". "break-word" keeps the word whole and breaks
   only one that genuinely does not fit. English never showed it - "high" fits. */
/* max-width is what makes the break rule bite. A pill sizes itself to its content, so a
   long word never "does not fit" - the pill simply grows, and at 1500px the German reading
   of the ISB role stood 242px wide in a 138px cell, over the column beside it. Held to the
   cell, the same word wraps. */
.tbl td .chip { white-space: normal; overflow-wrap: anywhere; max-width: 100%; }
/* "break-word" breaks at render but leaves a flex item's min-content width at the whole
   word, so the pill grew instead: the German reading of the ISB role stood 242px wide in a
   138px cell. "anywhere" is the one that lets it shrink - and the rung's name is held whole
   by .scale-lbl, which is why it can be used here now. */
.tbl td .badge { white-space: normal; overflow-wrap: anywhere; hyphens: auto; max-width: 100%; }

/* ── Notes and labels ───────────────────────────────────────────────── */
/* A note is set as a marginal remark with a rule, not as a tinted box. */
.guide { background: none; border: 0; border-left: 3px solid var(--border-strong);
  border-radius: 0; padding: 6px 0 6px 14px; }
.guide.warn { border-left-color: var(--color-state-warning); }
/* Round, and stated in pixels rather than through --radius-pill, which this theme squares
   off to 2px along with everything else. Squared, a value in a column reads as a button, and
   every one being a different width then reads as a fault; round it reads as a value, and
   the difference in width stops being the thing you see. The rest of the product stays
   squared - this is the one place where the shape carries meaning. */
.badge, .chip, .lint-pill, .cal-grade, .ap-chip, .di-preset {
  border-radius: 999px; font-family: var(--font-sans); font-size: 11px; }
.btn, .btn.sm { border-radius: 2px; font-family: var(--font-display); box-shadow: none; }
.btn.primary { box-shadow: none; }

/* The Flow's open card stands on a tint, where the primary blue is 4.46:1. */
:root.light .ff-card { --primary: oklch(0.47 0.14 240); }

/* Figures keep the sans: a chart is a drawing, and the serif costs legibility there. */
svg text, .tbl .badge, .hm-cell, .kc-tile, .flow-node, .ap-node, .qb-row, .ft-card,
.cal-table, .dial-v, .mono { font-family: var(--font-sans); }
/* Tessera's registers use the same blue rules as the printed concept. */
body, .tbl, .btn, .btn.sm, .ws-tab, .tbl-tools, .tbl-tools :is(input, select, button) { font-family: var(--font-sans); }
body { font-size:14px; }
h1,h2,.brand .name,.study-start h3,.panel-head h3,.group-toolbar .guide strong,.topbar .title { font-family:var(--font-display); }
:root.light .sidebar { background:#edf2f6; }
.sidebar .nav-item { font-size:14px; padding:11px 10px; border-radius:3px; }
.sidebar .nav-item.active { background:var(--bg-panel); color:var(--primary); box-shadow:inset 3px 0 var(--primary); }
.sidebar .nav-item.active::before { display:none; }
.brand { align-items:center; }
.brand .logo-mark { margin-top:0; }
.brand .name { font-size:18px; }
.brand .tag { font:11.5px/1.3 var(--font-sans); }
.studies .grad-text { font-size:clamp(28px,3vw,38px); letter-spacing:-.02em; }
.study-start h3 { font-size:clamp(29px,3vw,42px); line-height:1.13; }
.study-start { color:var(--fg-muted); }
.study-start h3 { color:var(--fg); }
.sample-path { border-top:3px double var(--primary); padding-top:16px; }
.sample-path figcaption small { color:var(--primary); }
.topbar, .studies .page-head { border-bottom:1px solid var(--border-strong); }
.topbar .title { font-size:20px; }
.content { padding:24px clamp(18px,2.1vw,36px) 60px; }
.ws-tabs { margin:0 clamp(14px,2vw,32px); align-items:center; gap:4px 10px; }
.ws-steps { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(103px,100%),1fr)); flex:1 1 660px; gap:2px; }
.ws-steps .ws-tab { padding:10px 4px; justify-content:center; gap:5px; }
.ws-steps .ws-tab .num { display:grid; place-items:center; flex:none; width:19px; height:19px;
  font:600 12px var(--font-sans); color:var(--fg-muted); border:1px solid var(--border-strong); border-radius:2px; }
.ws-steps .ws-tab.active .num { background:color-mix(in srgb,var(--ws) 13%,var(--bg-panel)); color:var(--fg); border-color:var(--ws); }
.ws-steps .ws-tab::after { left:0; right:0; bottom:0; height:2px; }
.ws-steps .ws-tab:hover, .ws-views .ws-tab:hover { background:var(--bg-hover); }
.ws-views { margin:0 auto; padding:4px 0; }
.ws-views .ws-tab { font:600 12px var(--font-sans); padding:6px; gap:4px; }
.group-toolbar .guide { font:14px/1.55 var(--font-sans); }
.group-toolbar .guide strong { font-size:clamp(23px,2.2vw,32px); line-height:1.2; margin-bottom:6px; letter-spacing:-.01em; }
.panel-head h3 { font-size:19px; line-height:1.25; }
.panel-head .badge { font:600 12px var(--font-sans); font-variant-numeric:tabular-nums; }
.panel-head { padding:11px 0; }
.tbl { font:13.5px/1.45 var(--font-sans); font-variant-numeric:tabular-nums; }
.tbl th { font:600 12.5px/1.35 var(--font-sans); text-align:left; background:var(--bg-hover); color:var(--fg); padding:9px 8px; }
.tbl td { padding:9px 8px; vertical-align:middle; }
.tbl .desc, .tbl .rich-clamp, .detail .d-desc { font:14px/1.5 var(--font-sans); color:var(--fg-muted); }
.tbl .name { font-size:14px; line-height:1.4; }
.tbl .badge, .tbl .chip { font-size:12px; }
.tbl .row-clickable:hover td, .tbl .row-clickable:focus-within td { background:color-mix(in srgb,var(--primary) 6%,var(--bg-panel)); }
.tbl .row-clickable:is(:hover,:focus-within,.expanded) td:first-child { box-shadow:inset 3px 0 var(--primary); }
.row-open { flex:none; width:20px; height:24px; padding:0; align-items:center; justify-content:center;
  border:0; color:var(--primary); cursor:pointer; background:none; border-radius:2px; }
.row-open:focus-visible { outline:2px solid var(--primary); }
.req-summary { display:none; }
.ff-columns { grid-template-columns:repeat(var(--steps),minmax(160px,1fr)); gap:12px; }
.ff-column { min-width:0; }
.ff-column h3 { font-size:14px; overflow-wrap:anywhere; }
.ff-column .ff-entry { font:13px/1.4 var(--font-sans); }
@container (max-width:1040px) {
  .ff-jump:not([hidden]) { display:flex; gap:6px; margin-bottom:10px; }
  .ff-jump button { flex:1; padding:7px; color:var(--fg); background:var(--bg-panel); border:1px solid var(--border); cursor:pointer; }
  .ff-jump button[aria-pressed=true] { border-color:var(--primary); color:var(--primary); }
  .ff-columns { grid-template-columns:repeat(var(--steps),minmax(198px,1fr)); }
}
@media (max-width:1360px) {
  .ws-steps { flex-basis:100%; }
  .ws-views { margin-right:4px; }
}
@media (max-width:950px) {
  .sidebar { padding:0 14px; }
  .brand { min-height:48px; margin:0; padding:6px 0; align-items:center; border:0; }
  .nav-body.open { padding-bottom:12px; }
  .topbar { padding:8px 14px; }
}
@media (max-width:720px) {
  .content { padding:16px 12px 48px; }
  .ws-steps { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .ws-steps .ws-tab { padding:6px 1px; gap:4px; justify-content:flex-start; }
  .ws-steps .ws-tab .t-short { font-size:11.5px; }
  .ws-steps .ws-tab .num { width:16px; height:17px; font-size:11px; }
  .ws-tabs { margin:0 9px; gap:1px; }
  .ws-views .ws-tab { padding:6px 5px; }
  .ws-views .ws-tab .num { display:none; }
  .topbar .title { font-size:16px; }
  .topbar > div:has(.title) { flex:1 1 58%; }
  .topbar .sub { display:none; }
  .topbar .btn { font-size:12px; padding:6px; }
  .req-summary { display:flex; flex-wrap:wrap; gap:4px 10px; font-size:12px; margin:4px 0 2px 25px; color:var(--primary); }
  .group-toolbar .guide strong { font-size:22px; }
  .panel-head h3 { font-size:17px; }
  .panel-head { padding:7px 0; }
}

.register-pages { display:inline-flex; gap:4px; align-items:center; }
.register-pages .btn { font:18px/1 var(--font-sans); padding:4px 8px; }
.register-pages select { font:13px var(--font-sans); width:auto; padding:5px 7px; font-variant-numeric:tabular-nums; }
.ff-column h3 span { gap:4px; letter-spacing:.03em; }
.ff-column h3 small { white-space:nowrap; }
.ff-column h3 { padding:12px 9px; }
@media (min-width:721px) {
  .ws-steps { grid-template-columns:repeat(6, minmax(0,1fr)); }
  .ws-steps .ws-tab { padding-inline:1px; gap:4px; }
  .ws-steps .ws-tab .t-short { font-size:12px; }
}
@media (min-width:1361px) and (max-width:1650px) {
  .ws-steps { flex-basis:620px; grid-template-columns:1fr 1.35fr .85fr 1.05fr 1.05fr 1.3fr; }
}
@media (max-width:720px) {
  .register-pages { order:3; }
  .tbl-tools .tbl-search { flex-basis:100%; }
  .panel-head .spacer { flex:1 1 4px; }
}

@media (min-width:951px) {
  .sidebar .brand, .study-head .topbar, .studies .page-head { min-height:76px; padding-block:8px; }
  .sidebar .brand { gap:8px; padding-inline:0; }
}
.sidebar .nav-section { font-size:11px; letter-spacing:.075em; font-weight:650; }
.sidebar .nav-item + .nav-section { margin-top:20px; border-top:1px solid var(--border); padding-top:18px; }
.tl-stats { flex-wrap:wrap; gap:8px 18px; }
.tl-filters { display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:12px 0;
  background:var(--page-ground); position:sticky; top:0; z-index:2; border-block:1px solid var(--border); }
.tl-filters input { flex:2 1 245px; min-width:0; }
.tl-filters select { flex:1 1 138px; min-width:0; }
.tl-filters span { font-size:13px; font-variant-numeric:tabular-nums; }
.tl-item .tl-body { min-width:0; overflow-wrap:anywhere; }
.tl-day-h { font:600 13px var(--font-sans); letter-spacing:0; text-transform:none; color:var(--fg-muted); }
.ff-set h4 .ff-toggle { display:grid; grid-template-columns:14px minmax(0,1fr); align-items:center;
  text-align:left; font:600 12px/1.38 var(--font-sans); gap:3px; padding:7px 4px; }
.ff-toggle span { grid-column:1/-1; grid-row:2; hyphens:auto; overflow-wrap:anywhere; }
.ff-set .ff-toggle small { grid-column:2; grid-row:1; margin-left:0; }
.ff-set h4 { align-items:start; }
.ff-set h4 .ff-add { margin:2px 3px 0 0; }
.ff-column h3, .ff-set, .ff-set h4 { border-radius:3px; }
.ff-set .ff-row { hyphens:auto; }
/* Keep labels readable at narrow widths. Prefer natural word boundaries and
   language-specific hyphenation, with a fallback for long identifiers. */
:is(.panel-head h3, .study-head h1, .modal-lg h2, .ff-card h2, .ff-column h3, .study-start h3) {
  min-width:0; text-wrap:balance; overflow-wrap:anywhere; hyphens:auto;
}
:is(.tbl .name, .tbl .desc, .d-desc, .ff-entry, .tl-what, .guide, .study-intro p) {
  min-width:0; word-break:normal; overflow-wrap:anywhere; hyphens:auto; text-wrap:pretty;
}
.tbl .name > button { flex:none; }
.tbl .badge:has(.scale), .modal-lg-foot, .modal-acts, .graph-legend .gl-focus { flex-wrap:wrap; }
.tbl .badge .scale-lbl, .kcc-mit .multi .chip .chip-lbl, .graph-legend .gl-focus b,
.graph-legend .gl-hint, .seg-wide .seg-btn, .tx-name, .tx-rec, .panel-head .btn, .modal-lg .btn {
  white-space:normal; overflow-wrap:anywhere; overflow:visible; line-height:1.4; hyphens:auto;
}
.panel-head .btn, .modal-lg .btn { max-width:100%; height:auto; }
.tbl .desc .rich-clamp { max-height:4.5em; }
.tbl .desc .rich-clamp.open { max-height:none; }
.tbl .desc .rich-clamp.over { mask-image:none; }
.tbl .desc .rich-more { font-size:12px; line-height:1.5; }
.detail .d-desc { max-width:78ch; }
.detail .d-desc p + p { margin-top:.65em; }
.work-overview { margin:4px 0 24px; border-block:1px solid var(--border); padding-top:12px; }
.work-overview > strong { color:var(--fg-muted); font:600 12px var(--font-sans); }
.work-strip { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); margin-top:7px; }
.work-strip button,.work-list button,.fw-name,.coverage-scroll button {
  font:inherit; border:0; background:none; color:var(--fg); cursor:pointer; text-align:left; overflow-wrap:anywhere; hyphens:auto;
}
.work-strip button { padding:9px 14px 14px; border-inline-start:1px solid var(--hairline); font-size:13px; align-self:stretch; display:flex; flex-direction:column; gap:5px; }
.work-strip button:first-child { border:0; }
.work-strip b { white-space:nowrap; font:600 23px/1.1 var(--font-display); color:var(--primary); font-variant-numeric:tabular-nums; }
.work-strip button[aria-expanded=true], .reg-options [aria-pressed=true], .facet-btn[aria-expanded=true] {
  background:color-mix(in srgb,var(--primary) 10%,var(--bg-panel)); color:var(--primary); box-shadow:inset 0 -2px var(--primary);
}
.work-strip button:hover,.work-list button:hover { background:var(--bg-hover); }
.work-list { max-height:320px; overflow:auto; padding:6px; border-top:1px solid var(--hairline); }
.work-list button { width:100%; display:flex; align-items:center; padding:9px; gap:14px; font-size:13px; }
.work-list small { flex:0 0 24%; color:var(--fg-muted); font-size:12px; }
.work-list span { flex:1; }
.reg-options { display:flex; gap:4px; }
[data-density=compact] .row-clickable > td { padding-block:6px; vertical-align:middle; }
[data-density=compact] .row-clickable .desc { display:none; }
.tbl .row-clickable [data-done=ja] .badge { background:color-mix(in srgb,#1fa47a 20%,var(--bg-panel)); border-color:#369874; }
.tbl .row-clickable [data-done=nein] .badge { background:color-mix(in srgb,#ebaa32 18%,var(--bg-panel)); border-color:#bc8b394d; }
.record-side { position:fixed; z-index:49; inset:0 0 0 auto; width:min(480px,95vw); background:var(--bg-panel);
  border-left:1px solid var(--border); overflow:auto; overscroll-behavior:contain; box-shadow:-12px 0 40px #102f491c; }
.record-side header { position:sticky; top:0; z-index:1; background:var(--bg-panel); display:flex; justify-content:space-between;
  align-items:center; padding:18px; gap:12px; font:18px var(--font-display); border-bottom:2px solid var(--primary); overflow-wrap:anywhere; }
.record-side .detail { border:0; padding:18px; overflow-wrap:anywhere; }
.record-side .detail-grid { grid-template-columns:minmax(0,1fr); }
.coverage-panel .tbl-count { display:none; }
.coverage-grid { margin:12px 0; font-size:13px; }
.coverage-grid p { margin:10px 0; color:var(--fg-muted); }
.coverage-scroll { overflow:auto; max-height:45vh; margin-bottom:10px; }
.coverage-scroll table { width:100%; border-spacing:3px; font-size:12px; }
.coverage-scroll th { text-align:left; background:var(--bg-panel); padding:7px; min-width:106px; max-width:175px; overflow-wrap:anywhere; hyphens:auto; position:sticky; }
.coverage-scroll tr > th:first-child { left:0; width:clamp(100px,25vw,220px); z-index:1; }
.coverage-scroll thead th { top:0; vertical-align:bottom; z-index:2; }
.coverage-scroll thead tr th:first-child { z-index:3; }
.coverage-scroll td { text-align:center; color:var(--fg-subtle); }
.coverage-scroll button { width:100%; padding:10px 4px; text-align:center; font-variant-numeric:tabular-nums; border-radius:3px; }
.coverage-scroll button:hover,.coverage-scroll button[aria-pressed=true] { outline:2px solid var(--primary); outline-offset:-2px; }
.coverage-scroll button[aria-pressed=true] { font-weight:bold; text-decoration:underline; }
.fw-name { padding:0; }
.graph-main .graph-wrap { background-image:radial-gradient(color-mix(in srgb,var(--fg) 9%,transparent) .8px,transparent 1px); background-size:20px 20px; }
.focus-drawing line { transition:stroke-opacity .15s,stroke-width .15s; }
@media (prefers-reduced-motion:no-preference) {
  .focus-drawing, .record-side { animation:tessera-enter .19s ease-out; }
  @keyframes tessera-enter { from { opacity:.25; transform:translateY(4px); } }
}
@media (max-width:820px) {
  .work-strip { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .work-strip button { padding:10px; border:0; }
  .work-strip button:last-child { grid-column:1/-1; flex-direction:row-reverse; justify-content:space-between; align-items:center; }
  .reg-options { order:4; }
  .coverage-scroll tr > th:first-child { max-width:105px; }
}
/* Journey geometry stays anchored to the two circles, including after resize. */
.rm-journey .rm-vector, .rm-journey [data-selected=true] .rm-vector {
  fill:none; stroke:var(--fg); stroke-width:1; stroke-opacity:.43; stroke-linecap:round;
  filter:drop-shadow(0 1px 1px rgb(255 255 255 / .45));
}
.rm-journey [data-selected=true] .rm-vector { stroke-opacity:.75; }
.rm-journey .rm-arrow { stroke-width:1.6; }
.rm-journey .rm-origin { fill-opacity:.23; stroke-opacity:.68; }
.rm-journey .rm-destination { filter:drop-shadow(0 2px 3px #102f492e); }
@media (prefers-reduced-motion:no-preference) {
  .ff-map .ff-wires > path:not([data-kind=control]) {
    stroke-dasharray:1; animation:trace-dependency 280ms ease-out backwards;
  }
  .ff-map .ff-wires > path[data-side=left]:not([data-kind=control]) { animation-name:trace-source; }
  @keyframes trace-dependency { from {stroke-dashoffset:1;} to {stroke-dashoffset:0;} }
  @keyframes trace-source { from {stroke-dashoffset:-1;} to {stroke-dashoffset:0;} }
}
.ff-map .ff-wires > path[data-traced=true] { stroke:var(--primary); stroke-width:2.6; opacity:1; }
.dark .hm-cell.pending { background-image:repeating-linear-gradient(135deg,#fff1 0 1px,transparent 1px 7px); }
.coverage-scroll button[aria-pressed=true] { background:var(--bg-hover); }
.coverage-scale { display:flex; flex-wrap:wrap; gap:5px 16px; color:var(--fg-muted); font-size:12px; }
.coverage-scale span { display:inline-flex; align-items:center; gap:6px; }
.coverage-scale i { width:13px; height:10px; border-radius:2px; }
.coverage-scroll button { position:relative; }
.coverage-scroll button::after { content:""; position:absolute; inset:auto 0 0; height:3px; width:var(--coverage); background:#20866e; }
.dark .coverage-scroll button::after { background:#52c9a8; }
.dark .coverage-scroll td { color:var(--fg-muted); }
.dark .work-strip button:focus-visible, .dark .coverage-scroll button:focus-visible { outline:2px solid #90caff; }
.ff-group:hover,.ff-group:focus-within { box-shadow:0 0 0 1px var(--primary); }
.filter-presets { display:flex; flex-wrap:wrap; gap:5px; }
.form-dialog .modal-lg-head { border-top:3px solid var(--primary); }
.form-dialog .modal-lg-head > div { min-width:0; }
.form-dialog .field { min-width:0; gap:6px; }
.form-dialog .field > label { cursor:pointer; font:600 13px/1.45 var(--font-sans); color:var(--fg); }
.form-dialog :is(input:not([type=checkbox]),textarea,select) { max-width:100%; min-width:0; min-height:38px; border-radius:4px;
  padding:8px 10px; font:14px/1.45 var(--font-sans); color:var(--fg); background-color:var(--bg-panel); border:1px solid var(--border-strong); }
.form-dialog select { padding-right:28px; }
.form-dialog textarea { min-height:100px; resize:vertical; }
.form-dialog :is(input,textarea,select):focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.form-dialog .hint,.required-note { color:var(--fg-muted); line-height:1.5; font-size:12px; overflow-wrap:anywhere; }
.required-note { margin:0 0 14px; }
.form-dialog .field[data-invalid=true] :is(input,textarea,select) { border-color:var(--color-state-error); }
.field-error,.form-missing button { color:var(--color-state-error); font:600 13px/1.4 var(--font-sans); }
.form-missing { flex:1 1 32%; min-width:0; }
.form-missing button { cursor:pointer; background:none; border:none; text-align:left; overflow-wrap:anywhere; }
.form-missing button:hover { text-decoration:underline; }
.form-dialog .modal-lg-body { overscroll-behavior:contain; }
.dark .form-dialog :is(input,textarea,select),.dark .facet-menu .facet-btn { background-color:var(--bg-0); border-color:var(--border-strong); }
.dark .work-strip b,.dark .work-strip button[aria-expanded=true],.dark .reg-options [aria-pressed=true] { color:#91ceff; }
.dark .rm-journey .rm-arrow { fill:#edf8ff; stroke:#173448; }
.dark .rm-journey .rm-vector { stroke:#eff8ff; stroke-opacity:.65; filter:none; }
.dark .coverage-scroll button { color:#edf5ff; }
@media (max-width:640px) {
  .form-dialog.modal-lg { width:100%; height:100%; max-height:100dvh; }
  .form-dialog .form-grid,.form-dialog .audit-row { display:grid; grid-template-columns:minmax(0,1fr); gap:14px; }
  .form-dialog .field.span2 { grid-column:1/-1; }
  .form-dialog :is(.modal-lg-head,.modal-lg-body,.modal-lg-foot) { padding:12px; }
  .form-dialog .modal-lg-head { max-height:26vh; overflow:auto; }
  .form-dialog .modal-lg-foot { flex-wrap:wrap; gap:6px; }
  .form-missing { flex-basis:100%; }
}
.graph-index-toggle { display:none; }
@media (max-width:760px) {
  .graph-index-toggle { display:inline-flex; flex:none; margin:4px; }
  .graph-focus-layout { grid-template-rows:210px 520px auto; }
  .graph-focus-layout[data-index-folded=true] { grid-template-rows:auto 520px auto; }
  .graph-focus-layout[data-index-folded=true] .graph-index > :not(.graph-index-toggle) { display:none; }
}

`;

/** The generated document, set the way the BSI sets its own: a serif on white, numbered
 *  sections, ruled tables with a caption line, and a footer naming the issuer on every
 *  printed page. The report is read beside the guide it works to; it should not look like
 *  a different trade to the paper it cites. */
export const REPORT_STYLES = `
/* The voice of this product's papers. Two typefaces and nothing fetched: the application
   must render without a network, so every family here is one the machine already has.

   The pairing is the point. Prose is set in a serif, because a security concept is read in
   sentences; everything that carries DATA - the tables, the meta block, the figures, the
   counts - is set in the sans, because a column of values is scanned, not read. A reader
   can tell at a glance which of the two they are looking at, and that is what makes a
   document of many registers legible rather than uniform. */
:root {
  --doc-ink: #16181c;
  --doc-quiet: #5b6472;
  --doc-rule: #c8cfd9;
  --doc-hair: #dfe4ea;
  --doc-accent: #1f4f8f;
  --doc-serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;
  --doc-sans: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
}
body { background: #f2f3f5; }
.report { font-family: var(--doc-serif); color: var(--doc-ink);
  max-width: 210mm; border-radius: 0; box-shadow: 0 2px 14px -6px rgba(20,30,50,0.35);
  padding: 30mm 24mm; font-size: 15px; line-height: 1.58; }
.report p { margin: 9px 0; hyphens: auto; text-wrap: pretty; orphans: 3; widows: 3; }
.report :is(h1,h2,h3,h4) { text-wrap: balance; overflow-wrap: anywhere; hyphens: auto; }
.report :is(td,li,p) { overflow-wrap: anywhere; word-break: normal; }

/* ── The title block ───────────────────────────────────────────────────────
   The name of the document, then what it is about. The subtitle is the first
   paragraph after h1, set in the sans so the two do not read as one sentence. */
.report h1 { font-family: var(--doc-serif); font-size: 32px; font-weight: 600; line-height: 1.15;
  letter-spacing: -0.01em; margin: 0 0 4px; padding: 0; border: 0; }
.report h1 + h2, .report h1 + p {
  font-family: var(--doc-sans); font-size: 15px; font-weight: 400; color: var(--doc-quiet);
  letter-spacing: 0.01em; margin: 0 0 4px; padding: 0; border: 0; }
.report h1 + h2::before { content: none; }
.report h1 + h2 + p, .report h1 + p + p {
  border-top: 2px solid var(--doc-ink); padding-top: 14px; margin-top: 14px; }

/* ── Sections ──────────────────────────────────────────────────────────────
   A rule above rather than under: it opens the section instead of underlining
   its name, and the eye finds the start of a part on a long page. */
.report h2 { font-size: 21px; font-weight: 600; letter-spacing: -0.005em;
  margin: 34px 0 4px; padding-top: 12px; border: 0; border-top: 1px solid var(--doc-rule); }
.report h3 { font-family: var(--doc-sans); font-size: 12px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.09em; color: var(--doc-quiet);
  margin: 24px 0 6px; }
.report h4 { font-size: 15px; font-weight: 700; margin: 16px 0 4px; }
.report hr { border: 0; border-top: 1px solid var(--doc-hair); margin: 26px 0 0; }
/* A section opens with a rule of its own, so a separator before it would draw two. */
.report hr + h2 { border-top: 0; padding-top: 0; margin-top: 20px; }

/* Only a document whose sections have no numbers of their own gets counted. */
.report.numbered { counter-reset: sec fig; }
.report.numbered h2 { counter-increment: sec; counter-reset: sub; }
.report.numbered h2::before { content: counter(sec) "  "; color: var(--doc-quiet);
  font-variant-numeric: tabular-nums; }
.report.numbered h3 { counter-increment: sub; }
.report.numbered h3::before { content: counter(sec) "." counter(sub) "  ";
  font-variant-numeric: tabular-nums; }

/* ── The lede ──────────────────────────────────────────────────────────────
   The sentence under a section heading says what the part is for. It is not body
   text and should not read as the first paragraph of it. */
.report h2 + p em, .report h2 + p > em:only-child {
  display: block; font-family: var(--doc-sans); font-style: normal; font-size: 13.5px;
  line-height: 1.5; color: var(--doc-quiet); border-left: 2px solid var(--doc-accent);
  padding: 2px 0 2px 12px; margin: 10px 0 16px; }

/* ── Tables ────────────────────────────────────────────────────────────────
   Data, so the sans, and hairlines rather than a grid: the rows should carry the
   eye across without every cell being boxed. Figures line up in columns. */
.report table { font-family: var(--doc-sans); border-collapse: collapse; width: 100%;
  margin: 10px 0 20px; font-size: 12.5px; font-variant-numeric: tabular-nums; }
/* Not set in capitals: a German compound in capitals with letterspacing is half again as
   wide as the values under it, and it broke mid-word - "ZIELOBJEKTKATEGORI / EN". Small,
   bold and quiet says "this is the head of a column" just as clearly, in half the room. */
.report th { border: 0; border-bottom: 1.5px solid var(--doc-ink); background: transparent;
  font-style: normal; font-weight: 700; font-size: 11px; letter-spacing: 0.01em;
  color: var(--doc-quiet); text-align: left; padding: 4px 10px 5px;
  overflow-wrap: anywhere; hyphens: auto; }
.report td { border: 0; border-bottom: 1px solid var(--doc-hair); padding: 5px 10px;
  vertical-align: top; }
.report tbody tr:nth-child(even) td { background: transparent; }
.report tbody tr:last-child td { border-bottom: 1px solid var(--doc-rule); }
/* The dense register keeps the engine's size; only the voice is this product's. */
.report table.dense th { text-align: left; font-style: normal; text-transform: none;
  letter-spacing: 0.01em; }
.report table.dense td { hyphens: auto; }

/* The meta block at the head of a document: two columns, the label quiet and small. A share
   of the sheet put 400px of nothing between a one-word label and its value; the label column
   is only as wide as the longest label needs. */
.report h1 ~ table:first-of-type:not(:has(thead)) td:first-child {
  font-family: var(--doc-sans); font-size: 11px; text-transform: uppercase;
  letter-spacing: 0.07em; color: var(--doc-quiet); width: min(15em, 38%); white-space: normal;
  padding-top: 7px; }

/* ── Lists ─────────────────────────────────────────────────────────────────
   The contents of a set is a list of its parts, not prose. */
.report ul, .report ol { margin: 8px 0 16px; padding-left: 20px; }
.report li { margin: 3px 0; }
.report ul > li > strong:first-child { font-family: var(--doc-sans); font-weight: 600; }

/* ── Figures ───────────────────────────────────────────────────────────────
   Drawings are data: they keep the sans, centred with room around them. */
.report svg { font-family: var(--doc-sans); max-width: 100%; height: auto; }
.report div[align="center"] { margin: 20px 0 26px; }

.report code, .report pre { font-family: ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace;
  font-size: 0.88em; }
.report a { color: var(--doc-accent); }

/* ── On screen ─────────────────────────────────────────────────────────────
   The engine's contents column and figures strip, in this document's ink. */
@media screen {
  body:not(:has(> nav)) .report { margin-inline: auto; }
  nav { color: var(--doc-ink); font-family: var(--doc-sans); }
  nav a { color: var(--doc-quiet); }
  nav a:hover, nav a:focus-visible { background: #e4e9f0; color: var(--doc-accent); }
  nav li::marker { color: var(--doc-quiet); }
  .report { border-top: 3px solid var(--doc-ink); }
  .report h1, .report h2, .report h2:target { color: var(--doc-ink); }
  .report h1 + p + p { background: none; color: var(--doc-ink); padding: 14px 0 0; }
  .report th { background: transparent; color: var(--doc-quiet); }
  .report table { font-size: 12.5px; }
  .report tbody tr:hover td { background: #f4f6f9; }
  .report .ent { border-left-color: var(--doc-rule); }
  .report .ent li.fld { background: #f6f7f9; }
  .report .ent li.fld .ek, .report .kc-h, .report .kc-tac { color: var(--doc-quiet); }
  .report div[align="center"] svg { max-width: 100%; }
  .to-index { background: var(--doc-ink); }
}
@media screen and (max-width: 900px) { .report { padding: 28px 18px 72px; } }

.summary-strip { margin:20px 0; padding:16px 0; border-block:1px solid var(--doc-rule);
  font:13px/1.45 var(--doc-sans); break-inside:avoid; }
.report.numbered .summary-strip h3 { margin:0 0 8px; counter-increment:none; text-transform:none;
  font:600 21px/1.3 var(--doc-serif); color:var(--doc-ink); letter-spacing:0; }
.report.numbered .summary-strip h3::before { content:none; }
.report .summary-strip p { max-width:76ch; font:15px/1.55 var(--doc-serif); margin:0 0 18px; }
.summary-strip dl { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:14px 0 0; }
.summary-strip dl div { display:flex; flex-direction:column-reverse; justify-content:flex-end; gap:4px; }
.summary-strip dt { hyphens:manual; text-wrap:pretty; overflow-wrap:anywhere; }
.summary-strip dd { margin:0; font:600 22px/1.2 var(--doc-serif); color:var(--doc-accent); }
@media screen and (max-width:740px) { .summary-strip dl { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media print {
  .report:has(.summary-strip) h1 { margin-top:24mm; border-top:3px double var(--doc-accent); padding-top:12mm; }
  .report:has(.summary-strip) h2:first-of-type { break-before:page; }
}
@media print {
  @page { size: A4; margin: 20mm 18mm 18mm; }
  body { background: #fff; }
  .report { box-shadow: none; padding: 0; max-width: none; font-size: 10.5pt; }
  .report h1 { font-size: 22pt; }
  .report h2 { font-size: 14pt; }
  .report h2, .report h3, .report h4 { break-after: avoid; }
  .report div[align="center"] { break-inside: avoid; }
  .report a { color: inherit; text-decoration: none; }
}
`;
