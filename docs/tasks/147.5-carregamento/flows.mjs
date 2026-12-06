// Conta as chamadas à API na abertura da Visão Geral e em cada funcionalidade aberta depois (rolar até a linha do tempo,
// abrir painéis), e confere que o conteúdo aparece. Usa o Chrome e o puppeteer-core que acompanham o Lighthouse.
// Uso: LIGHTHOUSE_MODULES=<.../node_modules do lighthouse> node docs/tasks/147.5-carregamento/flows.mjs <rótulo>
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const modules = process.env.LIGHTHOUSE_MODULES;
if (!modules) {
  throw new Error("Defina LIGHTHOUSE_MODULES com a pasta node_modules onde estão puppeteer-core e chrome-launcher");
}
const require = createRequire(path.join(modules, "noop.js"));
const puppeteer = require("puppeteer-core");
const chromeLauncher = require("chrome-launcher");

const label = process.argv[2] ?? "flows";
const url = process.env.URL ?? "http://localhost:3001/projetos/demo-proj-05";
const [name, value] = fs.readFileSync("docs/tasks/147.1-lighthouse/.cookie", "utf8").trim().split(/=(.*)/s);

const idle = (page) => page.waitForNetworkIdle({ idleTime: 800, timeout: 30000 }).catch(() => undefined);

/** Clica no botão do widget cujo texto começa com `prefix` e espera o painel lateral abrir com `title`. */
async function openDrawer(page, widget, prefix, title) {
  await page.keyboard.press("Escape");
  await page.evaluate(
    ({ widget, prefix }) => {
      const button = [...document.querySelectorAll(`[data-widget="${widget}"] button`)].find((node) => node.textContent?.trim().startsWith(prefix));
      button?.scrollIntoView({ block: "center" });
      button?.click();
    },
    { widget, prefix },
  );
  await idle(page);
  return page.evaluate((title) => [...document.querySelectorAll("[role=dialog]")].some((node) => node.textContent?.includes(title)), title);
}

/** Passos medidos depois da abertura; cada um devolve se o conteúdo esperado apareceu. */
const STEPS = [
  {
    id: "timeline-visivel",
    label: "Rolar até a Linha do tempo",
    run: async (page) => {
      await page.evaluate(() => {
        const title = [...document.querySelectorAll("h2")].find((node) => node.textContent?.includes("Linha do tempo do projeto"));
        title?.scrollIntoView({ block: "center" });
      });
      await idle(page);
      return page.evaluate(() => !document.querySelector('[aria-label="Carregando a linha do tempo"]'));
    },
  },
  {
    id: "marcos-painel",
    label: "Abrir painel Marcos e Homologações",
    run: (page) => openDrawer(page, "marcos", "Ver todos", "Marcos e Homologações"),
  },
  {
    id: "marcos-homologacao",
    label: "Expandir um marco (homologação)",
    run: async (page) => {
      await page.evaluate(() => {
        const dialog = [...document.querySelectorAll("[role=dialog]")].find((node) => node.textContent?.includes("Marcos e Homologações"));
        dialog?.querySelector('button[aria-label="Ver detalhes"]')?.click();
      });
      await idle(page);
      return page.evaluate(() => {
        const dialog = [...document.querySelectorAll("[role=dialog]")].find((node) => node.textContent?.includes("Marcos e Homologações"));
        return Boolean(dialog?.querySelector('button[aria-expanded="true"]')) && !dialog?.querySelector('[class*="h-[52px]"]');
      });
    },
  },
  {
    id: "resumo-painel",
    label: "Abrir painel do Resumo executivo",
    run: async (page) => {
      const opened = await openDrawer(page, "resumo", "Ver detalhes", "Resumo executivo");
      return opened && page.evaluate(() => Boolean(document.querySelector('[role=dialog] [aria-label="Partes do painel"]')));
    },
  },
  {
    id: "equipe-editar",
    label: "Abrir edição da Equipe (candidatos)",
    run: async (page) => {
      await page.keyboard.press("Escape");
      await idle(page);
      await page.evaluate(() => {
        const button = document.querySelector('[data-widget="equipe"] button[aria-label="Editar: Equipe"]');
        button?.scrollIntoView({ block: "center" });
        button?.click();
      });
      await idle(page);
      return page.evaluate(() => [...document.querySelectorAll("[role=dialog]")].some((node) => node.textContent?.includes("Editar equipe")));
    },
  },
];

const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"] });
const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}`, defaultViewport: { width: 412, height: 823 } });
const result = { label, url, steps: [] };
try {
  const page = await browser.newPage();
  await page.setCookie({ name, value, domain: "localhost", path: "/" });
  let calls = [];
  page.on("request", (request) => {
    if (request.url().startsWith("http://localhost:3000") && request.method() !== "OPTIONS") {
      calls.push(`${request.method()} ${request.url().replace("http://localhost:3000", "")}`);
    }
  });
  await page.goto(url, { waitUntil: "load" });
  await idle(page);
  result.open = { count: calls.length, calls };
  for (const step of STEPS) {
    calls = [];
    const ok = await step.run(page);
    result.steps.push({ id: step.id, label: step.label, ok, count: calls.length, calls });
  }
} finally {
  await browser.disconnect();
  await chrome.kill();
}
const out = path.join("docs/tasks/147.5-carregamento/flows");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, `${label}.json`), JSON.stringify(result, null, 2));
console.log(`abertura: ${result.open.count} chamadas`);
for (const step of result.steps) {
  console.log(`${step.label}: ${step.ok ? "ok" : "FALHOU"} · ${step.count} chamadas`);
}
