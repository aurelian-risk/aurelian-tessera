// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
// Bundles engine modules against the EBIOS RM profile instead of this product's.
//
// Parts of the shared engine have nothing to read here: the quantification, the ecosystem
// map and the scenarios derived from it need entity types this taxonomy does not declare.
// The code is in the build all the same, so it is tested - on the taxonomy it is for.
//
//   node scripts/parent-bundle.mjs <outdir> <entry>...
import { build } from "esbuild";
import { rmSync } from "node:fs";
import { resolve } from "node:path";

const [outdir, ...entryPoints] = process.argv.slice(2);
if (!entryPoints.length) { console.error("usage: parent-bundle.mjs <outdir> <entry>..."); process.exit(2); }
rmSync(outdir, { recursive: true, force: true });
await build({
  entryPoints, outdir, bundle: true, splitting: true, format: "esm", platform: "node", logLevel: "error",
  outExtension: { ".js": ".mjs" }, outbase: ".", define: { "import.meta.env": "{}" },
  banner: { js: "import{createRequire as __cr}from'node:module';const require=__cr(import.meta.url);" },
  plugins: [{ name: "parent-profile", setup: (b) => b.onResolve({ filter: /(^|\/)profile(\/index(\.ts)?)?$/ }, () => ({ path: resolve("src/profile/ebios/index.ts") })) }],
});
