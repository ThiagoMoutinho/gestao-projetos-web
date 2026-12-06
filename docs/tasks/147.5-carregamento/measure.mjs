// Mede uma URL 3× mobile + 3× desktop no servidor que já estiver em :3001 e grava a mediana.
// Uso: LIGHTHOUSE_CLI=<.../lighthouse/cli/index.js> node docs/tasks/147.5-carregamento/measure.mjs <rótulo> [url]
// Requer build de produção em :3001 e cookie em docs/tasks/147.1-lighthouse/.cookie (não versionado).
import fs from "node:fs";
import path from "node:path";

import { extract, lighthouse, summarize } from "./lib.mjs";

const label = process.argv[2] ?? "run";
const url = process.argv[3] ?? "http://localhost:3001/projetos/demo-proj-05";
const runs = Number(process.env.RUNS ?? 3);
const out = path.join("docs/tasks/147.5-carregamento/lighthouse", label);
fs.mkdirSync(out, { recursive: true });

const summary = { label, url };
for (const form of ["mobile", "desktop"]) {
  const results = [];
  for (let index = 1; index <= runs; index += 1) {
    results.push(extract(lighthouse(url, form, path.join(out, `${form}-r${index}.json`))));
  }
  summary[form] = summarize(results);
}
fs.writeFileSync(path.join(out, "summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ label, mobile: summary.mobile.median, desktop: summary.desktop.median, api: summary.mobile.api }, null, 2));
