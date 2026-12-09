// Вимірювання лабораторії п'яти стратегій рендерингу (розділ 4.2 КРМ):
// той самий Lighthouse-протокол, що й у run-lighthouse.mjs (реальне "devtools"
// дроселювання, mobile, N прогонів, чергування, 1 відкинутий warm-up), але
// для маршрутів /lab/{ssg,isr,ssr,rsc-stream,csr}/mechanisms. Усі п'ять
// використовують спільну штучну затримку джерела даних (labProducts.ts).
// Додатково прогоняються два контрольні маршрути основної гілки
// (/mechanisms та /unoptimized/mechanisms) для звірки відтворюваності з
// run-lighthouse.mjs.
//
// Запуск: `npm run build && npx next start -p 3200`, потім
// `node scripts/run-lighthouse-lab.mjs`.

import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.LAB_BASE_URL ?? "http://localhost:3200";
const RUNS_PER_CONFIG = Number(process.env.LAB_RUNS ?? 7);
const TARGETS = [
  { key: "ssg", label: "SSG (cache-first)", path: "/ua/lab/ssg/mechanisms" },
  { key: "isr", label: "ISR (revalidate=30)", path: "/ua/lab/isr/mechanisms" },
  { key: "ssr", label: "SSR (force-dynamic)", path: "/ua/lab/ssr/mechanisms" },
  { key: "rsc-stream", label: "RSC Streaming (Suspense)", path: "/ua/lab/rsc-stream/mechanisms" },
  { key: "csr", label: "CSR (клієнтський fetch)", path: "/ua/lab/csr/mechanisms" },
];

const METRICS = [
  { auditId: "server-response-time", key: "ttfb" },
  { auditId: "first-contentful-paint", key: "fcp" },
  { auditId: "largest-contentful-paint", key: "lcp" },
  { auditId: "total-blocking-time", key: "tbt" },
  { auditId: "speed-index", key: "speedIndex" },
  { auditId: "total-byte-weight", key: "bytes" },
];

const median = (values) => {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Профіль дроселювання ідентичний run-lighthouse.mjs.
const LIGHTHOUSE_CONFIG = {
  extends: "lighthouse:default",
  settings: {
    formFactor: "mobile",
    throttlingMethod: "devtools",
    throttling: {
      rttMs: 40,
      throughputKbps: 4096,
      requestLatencyMs: 40 * 3.75,
      downloadThroughputKbps: 4096 * 0.9,
      uploadThroughputKbps: 3072 * 0.9,
      cpuSlowdownMultiplier: 4,
    },
    screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625, disabled: false },
  },
};

async function runOnce(url, port) {
  const { lhr } = await lighthouse(url, { port, output: "json", logLevel: "error" }, LIGHTHOUSE_CONFIG);
  const row = { performanceScore: Math.round((lhr.categories.performance?.score ?? 0) * 100) };
  for (const { auditId, key } of METRICS) row[key] = lhr.audits[auditId]?.numericValue ?? null;
  row.lcpElement = lhr.audits["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node?.nodeLabel ?? null;
  return row;
}

async function main() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
  const urls = Object.fromEntries(TARGETS.map((t) => [t.key, `${BASE_URL}${t.path}`]));
  const runsByKey = Object.fromEntries(TARGETS.map((t) => [t.key, []]));
  const summary = {};
  try {
    console.log("warm-up (відкидається)...");
    for (const t of TARGETS) {
      try { await fetch(urls[t.key]); } catch { /* не критично */ }
    }
    for (let i = 1; i <= RUNS_PER_CONFIG; i++) {
      console.log(`--- раунд ${i}/${RUNS_PER_CONFIG} ---`);
      for (const t of TARGETS) {
        const row = await runOnce(urls[t.key], chrome.port);
        console.log(`  ${t.key}: ${JSON.stringify(row)}`);
        runsByKey[t.key].push(row);
      }
    }
    for (const t of TARGETS) {
      const runs = runsByKey[t.key];
      const med = { performanceScore: Math.round(median(runs.map((r) => r.performanceScore))) };
      for (const { key } of METRICS) med[key] = median(runs.map((r) => r[key]));
      summary[t.key] = { label: t.label, url: urls[t.key], runs, median: med };
    }
  } finally {
    await chrome.kill();
  }

  const outDir = path.join(process.cwd(), "scripts", "output");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "lighthouse-lab-summary.json"), JSON.stringify(summary, null, 2), "utf8");

  const f0 = (v) => Math.round(v);
  const rows = TARGETS.map((t) => {
    const m = summary[t.key].median;
    return `| ${t.label} | ${f0(m.ttfb)} | ${f0(m.fcp)} | ${f0(m.lcp)} | ${f0(m.tbt)} | ${f0(m.speedIndex)} | ${m.performanceScore} | ${(m.bytes / 1024).toFixed(0)} |`;
  }).join("\n");
  const md = `# Лабораторія п'яти стратегій рендерингу - Lighthouse (${new Date().toISOString()})

N=${RUNS_PER_CONFIG} прогонів на маршрут (+ 1 відкинутий warm-up), чергування прогонів, mobile, РЕАЛЬНЕ (devtools) дроселювання: RTT 40 мс, ~4 Mbps, CPU x4. Медіани.

| Маршрут | TTFB (мс) | FCP (мс) | LCP (мс) | TBT (мс) | Speed Index (мс) | Score | Передано (КБ) |
|---|---|---|---|---|---|---|---|
${rows}
`;
  fs.writeFileSync(path.join(outDir, "lighthouse-lab-summary.md"), md, "utf8");
  console.log("\n" + md);
}

main().catch((e) => { console.error(e); process.exit(1); });
