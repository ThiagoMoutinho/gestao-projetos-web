// A/B intercalado na mesma porta (:3001, única origem liberada no CORS da API além da própria API):
// a cada rodada, cada variante sobe com o seu build, mede 1× mobile + 1× desktop e é derrubada. Assim todas as variantes
// passam pelas mesmas condições da máquina, em vez de comparar medições feitas em momentos diferentes.
// Uso: LIGHTHOUSE_CLI=... node docs/tasks/147.5-carregamento/ab.mjs <rótulo> <nome>=<pasta-do-build> [<nome>=<pasta>...]
// Cada <pasta> é uma cópia de `.next`; ela é renomeada para `.next` durante a vez da variante e devolvida depois.
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { extract, lighthouse, summarize } from "./lib.mjs";

const [label, ...pairs] = process.argv.slice(2);
const variants = pairs.map((pair) => {
  const [name, dir] = pair.split("=");
  return { name, dir };
});
const rounds = Number(process.env.RUNS ?? 3);
const url = process.env.URL ?? "http://localhost:3001/projetos/demo-proj-05";
const out = path.join("docs/tasks/147.5-carregamento/lighthouse", label);
fs.mkdirSync(out, { recursive: true });

function freePort() {
  const lines = execSync("netstat -ano").toString().split(/\r?\n/).filter((line) => line.includes(":3001 ") && line.includes("LISTENING"));
  for (const pid of new Set(lines.map((line) => line.trim().split(/\s+/).pop()))) {
    try {
      execSync(`taskkill /PID ${pid} /F /T`, { stdio: "ignore" });
    } catch {
      // já encerrado
    }
  }
}

async function waitReady() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { Cookie: fs.readFileSync("docs/tasks/147.1-lighthouse/.cookie", "utf8").trim() } });
      if (response.ok) {
        await response.text();
        return;
      }
    } catch {
      // ainda subindo
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("next start não respondeu");
}

const results = Object.fromEntries(variants.map((variant) => [variant.name, { mobile: [], desktop: [] }]));
freePort();
for (let round = 1; round <= rounds; round += 1) {
  for (const variant of variants) {
    fs.renameSync(variant.dir, ".next");
    const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3001"], { stdio: "ignore" });
    try {
      await waitReady();
      for (const form of ["mobile", "desktop"]) {
        const file = path.join(out, `${variant.name}-${form}-r${round}.json`);
        results[variant.name][form].push(extract(lighthouse(url, form, file)));
      }
    } finally {
      server.kill();
      freePort();
      await new Promise((resolve) => setTimeout(resolve, 1500));
      fs.renameSync(".next", variant.dir);
    }
    console.log(`rodada ${round} · ${variant.name} ok`);
  }
}

const summary = Object.fromEntries(
  variants.map((variant) => [variant.name, { mobile: summarize(results[variant.name].mobile), desktop: summarize(results[variant.name].desktop) }]),
);
fs.writeFileSync(path.join(out, "summary.json"), JSON.stringify({ label, url, summary }, null, 2));
for (const variant of variants) {
  console.log(variant.name, "mobile", JSON.stringify(summary[variant.name].mobile.median));
  console.log(variant.name, "desktop", JSON.stringify(summary[variant.name].desktop.median));
}
