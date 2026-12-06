// Lighthouse nas condições da baseline 147.1 (mobile padrão; desktop 1350×940, RTT 40 ms, 10 240 kbps, CPU 1×).
// LIGHTHOUSE_CLI: caminho de lighthouse/cli/index.js, chamado direto pelo node (sem shell) para os argumentos chegarem intactos.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const cookie = fs.readFileSync("docs/tasks/147.1-lighthouse/.cookie", "utf8").trim();

const COMMON = [
  "--only-categories=performance",
  "--chrome-flags=--headless --no-sandbox --disable-gpu",
  `--extra-headers=${JSON.stringify({ Cookie: cookie })}`,
  "--output=json",
  "--quiet",
  "--disable-storage-reset",
  "--max-wait-for-load=90000",
];

const FORM_FLAGS = {
  mobile: ["--form-factor=mobile"],
  desktop: [
    "--form-factor=desktop",
    "--screenEmulation.mobile=false",
    "--screenEmulation.width=1350",
    "--screenEmulation.height=940",
    "--screenEmulation.deviceScaleFactor=1",
    "--throttling.rttMs=40",
    "--throttling.throughputKbps=10240",
    "--throttling.cpuSlowdownMultiplier=1",
  ],
};

export function lighthouse(url, form, file) {
  const cli = process.env.LIGHTHOUSE_CLI;
  if (!cli) {
    throw new Error("Defina LIGHTHOUSE_CLI com o caminho de lighthouse/cli/index.js");
  }
  execFileSync(process.execPath, [cli, url, ...FORM_FLAGS[form], ...COMMON, `--output-path=${file}`], { stdio: "ignore" });
  return file;
}

export function extract(file) {
  const report = JSON.parse(fs.readFileSync(file, "utf8"));
  const audits = report.audits;
  const requests = audits["network-requests"]?.details?.items ?? [];
  const scripts = requests.filter((item) => item.resourceType === "Script" || /\.js(\?|$)/.test(item.url));
  const api = requests.filter((item) => /localhost:3000/.test(item.url)).map((item) => item.url.replace("http://localhost:3000", ""));
  return {
    perf: Math.round((report.categories.performance?.score ?? 0) * 100),
    lcp: Math.round(audits["largest-contentful-paint"]?.numericValue ?? 0),
    fcp: Math.round(audits["first-contentful-paint"]?.numericValue ?? 0),
    tbt: Math.round(audits["total-blocking-time"]?.numericValue ?? 0),
    cls: Number((audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3)),
    mainthreadMs: Math.round(audits["mainthread-work-breakdown"]?.numericValue ?? 0),
    bootupMs: Math.round(audits["bootup-time"]?.numericValue ?? 0),
    longTasks: (audits["long-tasks"]?.details?.items ?? []).length,
    jsKB: Math.round(scripts.reduce((total, item) => total + (item.transferSize ?? 0), 0) / 1024),
    scripts: scripts.length,
    unusedJsKB: Math.round((audits["unused-javascript"]?.details?.overallSavingsBytes ?? 0) / 1024),
    apiCount: api.length,
    api,
  };
}

export const KEYS = ["perf", "lcp", "fcp", "tbt", "cls", "mainthreadMs", "bootupMs", "longTasks", "jsKB", "scripts", "unusedJsKB", "apiCount"];

export function median(values) {
  return [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
}

export function summarize(results) {
  return {
    median: Object.fromEntries(KEYS.map((key) => [key, median(results.map((item) => item[key]))])),
    runs: results.map(({ api, ...rest }) => rest),
    api: results[0]?.api ?? [],
  };
}
