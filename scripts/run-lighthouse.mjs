// Реальне вимірювання продуктивності (розділ 2.3 / 4.2.2 КРМ): запускає
// Lighthouse програмно (той самий рушій, що й вкладка Lighthouse у Chrome
// DevTools) проти "optimized" (ISR+RSC) і "unoptimized" (CSR) сторінок
// категорії "mechanisms", по LAB_RUNS прогонів на конфігурацію (за
// замовчуванням 7), mobile, реальне ("devtools") дроселювання ~ Fast 4G +
// 4x CPU slowdown (профіль із розділу 2.3 документа). Результат - медіани
// TTFB/FCP/LCP/TBT/Speed Index/Performance Score, записані в
// scripts/output/lighthouse-summary.json та .md.
//
// Запуск: спершу `npm run build && npm run start:lab2` (next start на
// окремому порту 3200), потім `node scripts/run-lighthouse.mjs`.

import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.LAB_BASE_URL ?? "http://localhost:3200";
const RUNS_PER_CONFIG = Number(process.env.LAB_RUNS ?? 7);
// Шляхи параметризовано змінними середовища (за замовчуванням - сторінка
// каталогу "mechanisms"): OPT_PATH, UNOPT_PATH; ONLY_OPT=1 - вимірювати лише
// "optimized" (сторінка без неоптимізованого аналога, напр. головна).
const OPT_PATH = process.env.OPT_PATH ?? "/ua/mechanisms";
const UNOPT_PATH = process.env.UNOPT_PATH ?? "/ua/unoptimized/mechanisms";
const TARGETS = [
  { key: "optimized", label: "Optimized (ISR + RSC)", path: OPT_PATH },
  { key: "unoptimized", label: "Unoptimized (CSR)", path: UNOPT_PATH },
].filter((t) => !(process.env.ONLY_OPT === "1" && t.key === "unoptimized"));

const METRICS = [
  { auditId: "server-response-time", key: "ttfb" },
  { auditId: "first-contentful-paint", key: "fcp" },
  { auditId: "largest-contentful-paint", key: "lcp" },
  { auditId: "total-blocking-time", key: "tbt" },
  { auditId: "speed-index", key: "speedIndex" },
];

function mean(values) {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// ВАЖЛИВО (методологічне уточнення, виявлене під час самого експерименту,
// розділ 2.3): Lighthouse за замовчуванням використовує throttlingMethod
// "simulate" (модель Lantern) - вона оцінює час НЕ шляхом реального
// уповільнення мережі/CPU, а математичною моделлю на основі графу залежностей
// ресурсів з НЕуповільненого трасування. Штучна серверна затримка
// (setTimeout у ProductService) погано вкладається в цю модель (вона
// побудована навколо байтів/мережевого RTT, а не довільного часу очікування
// сервера) - перші прогони з "simulate" показували практично однакові
// FCP/LCP для обох конфігурацій, що суперечило теорії. Перехід на РЕАЛЬНЕ
// ("devtools") дроселювання, де затримка справді минає в реальному часі,
// усунув це спотворення.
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

async function runOnce(url, chromePort) {
  const result = await lighthouse(
    url,
    { port: chromePort, output: "json", logLevel: "error" },
    LIGHTHOUSE_CONFIG
  );
  const { lhr } = result;
  const row = { performanceScore: Math.round((lhr.categories.performance?.score ?? 0) * 100) };
  for (const { auditId, key } of METRICS) {
    row[key] = lhr.audits[auditId]?.numericValue ?? null;
  }
  return row;
}

async function warmUp(url) {
  // Один "розігрівальний" запит, результат якого відкидається: перший запит
  // після `next start` платить за компіляцію маршруту/заповнення
  // unstable_cache (холодний старт), що спотворює перший вимірюваний прогін
  // (на практиці видно як аномальний викид Speed Index на порядок вищий за
  // решту прогонів). Стандартна практика Lighthouse-тестування.
  try {
    await fetch(url);
  } catch {
    // Якщо сервер ще не готовий прийняти запит - не критично, перший
    // реальний прогін Lighthouse однаково його розігріє.
  }
}

async function main() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
  console.log(`Chrome launched on port ${chrome.port}`);

  const urls = Object.fromEntries(TARGETS.map((t) => [t.key, `${BASE_URL}${t.path}`]));
  const runsByKey = Object.fromEntries(TARGETS.map((t) => [t.key, []]));
  const summary = {};

  try {
    console.log("\nwarm-up обох конфігурацій (відкидається)...");
    for (const t of TARGETS) await warmUp(urls[t.key]);

    // Чергування A/B/A/B... замість "усі N для A, потім усі N для B": це
    // розподіляє будь-який час-корельований системний шум (напр. періодичні
    // фонові процеси ОС) порівну між обома конфігураціями, а не випадково
    // зміщує лише один з двох блоків прогонів - саме така асиметрія і
    // спотворила попередню послідовну серію вимірювань (розділ 2.3).
    for (let i = 1; i <= RUNS_PER_CONFIG; i++) {
      console.log(`\n--- раунд ${i}/${RUNS_PER_CONFIG} ---`);
      for (const target of TARGETS) {
        const row = await runOnce(urls[target.key], chrome.port);
        console.log(`  ${target.label}: ${JSON.stringify(row)}`);
        runsByKey[target.key].push(row);
      }
    }

    for (const target of TARGETS) {
      const runs = runsByKey[target.key];
      summary[target.key] = {
        label: target.label,
        url: urls[target.key],
        runs,
        average: {
          performanceScore: Math.round(mean(runs.map((r) => r.performanceScore))),
          ttfb: mean(runs.map((r) => r.ttfb)),
          fcp: mean(runs.map((r) => r.fcp)),
          lcp: mean(runs.map((r) => r.lcp)),
          tbt: mean(runs.map((r) => r.tbt)),
          speedIndex: mean(runs.map((r) => r.speedIndex)),
        },
        median: {
          performanceScore: Math.round(median(runs.map((r) => r.performanceScore))),
          ttfb: median(runs.map((r) => r.ttfb)),
          fcp: median(runs.map((r) => r.fcp)),
          lcp: median(runs.map((r) => r.lcp)),
          tbt: median(runs.map((r) => r.tbt)),
          speedIndex: median(runs.map((r) => r.speedIndex)),
        },
      };
    }
  } finally {
    await chrome.kill();
  }

  const outDir = path.join(process.cwd(), "scripts", "output", process.env.OUT_SUBDIR ?? "");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "lighthouse-summary.json"),
    JSON.stringify(summary, null, 2),
    "utf8"
  );

  // Медіана, а не середнє - стійкіша до поодиноких викидів (реальне
  // дроселювання вносить природну варіативність між прогонами).
  if (!summary.unoptimized) {
    console.log("single-target run, medians:", JSON.stringify(summary.optimized.median));
    return;
  }
  const opt = summary.optimized.median;
  const unopt = summary.unoptimized.median;
  // Додатне значення = "optimized" НИЖЧЕ (краще) за "unoptimized" на N%;
  // від'ємне - "optimized" гірше. Без прихованого подвійного знака.
  const improvementPct = (base, optVal) => {
    if (base === 0 && optVal === 0) return "0";
    if (base === 0) return "NA";
    return (((base - optVal) / base) * 100).toFixed(0);
  };
  const fmt = (p) =>
    p === "NA" ? "н/д" : Number(p) === 0 ? "без змін" : Number(p) > 0 ? `покращення на ${p}%` : `гірше на ${Math.abs(Number(p))}%`;

  const md = `# Реальні результати Lighthouse (${new Date().toISOString()})

N=${RUNS_PER_CONFIG} прогонів на конфігурацію (+ 1 відкинутий warm-up), mobile, РЕАЛЬНЕ (devtools) дроселювання: RTT 40мс, ~4 Mbps, CPU ×4 (наближено до Fast 4G).

| Метрика | Unoptimized | Optimized | Зміна (optimized відносно unoptimized) |
|---|---|---|---|
| TTFB (мс) | ${unopt.ttfb.toFixed(0)} | ${opt.ttfb.toFixed(0)} | ${fmt(improvementPct(unopt.ttfb, opt.ttfb))} |
| FCP (мс) | ${unopt.fcp.toFixed(0)} | ${opt.fcp.toFixed(0)} | ${fmt(improvementPct(unopt.fcp, opt.fcp))} |
| LCP (мс) | ${unopt.lcp.toFixed(0)} | ${opt.lcp.toFixed(0)} | ${fmt(improvementPct(unopt.lcp, opt.lcp))} |
| TBT (мс) | ${unopt.tbt.toFixed(0)} | ${opt.tbt.toFixed(0)} | ${fmt(improvementPct(unopt.tbt, opt.tbt))} |
| Speed Index (мс) | ${unopt.speedIndex.toFixed(0)} | ${opt.speedIndex.toFixed(0)} | ${fmt(improvementPct(unopt.speedIndex, opt.speedIndex))} |
| Performance Score | ${unopt.performanceScore} / 100 | ${opt.performanceScore} / 100 | ${opt.performanceScore - unopt.performanceScore >= 0 ? "+" : ""}${opt.performanceScore - unopt.performanceScore} балів |
`;
  fs.writeFileSync(path.join(outDir, "lighthouse-summary.md"), md, "utf8");

  console.log("\n" + md);
  console.log(`Збережено: ${outDir}/lighthouse-summary.json, lighthouse-summary.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
