// Разове доповнювальне вимірювання для Таблиці 2.3 (CPU/пам'ять), поле
// "Max JS Heap", яке досі було чесно позначене "не вимірювалось". Офіційний
// Lighthouse-аудит mainthread-work-breakdown (яким побудовано решту рядків
// таблиці - run-mainthread-breakdown.mjs) розміру купи не містить, тому тут
// використано пряме підключення puppeteer-core до того самого Chrome, яким
// керує chrome-launcher (та сама інфраструктура, що й в run-lighthouse.mjs),
// і метод CDP Page.metrics() (page.metrics() -> JSHeapUsedSize). N=7,
// warm-up, чергування A/B, медіана - та сама методика.
import * as chromeLauncher from "chrome-launcher";
import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const BASE_URL = "http://localhost:3200";
// Шляхи параметризовано змінними середовища (за замовчуванням - сторінка
// каталогу "mechanisms"): OPT_PATH, UNOPT_PATH; ONLY_OPT=1 - вимірювати лише
// "optimized" (сторінка без неоптимізованого аналога, напр. головна).
const OPT_PATH = process.env.OPT_PATH ?? "/ua/mechanisms";
const UNOPT_PATH = process.env.UNOPT_PATH ?? "/ua/unoptimized/mechanisms";
const TARGETS = [
  { key: "optimized", label: "Optimized (ISR + RSC)", path: OPT_PATH },
  { key: "unoptimized", label: "Unoptimized (CSR)", path: UNOPT_PATH },
].filter((t) => !(process.env.ONLY_OPT === "1" && t.key === "unoptimized"));
const N = Number(process.env.LAB_RUNS ?? 7);

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

async function measureHeapBytes(browser, url) {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: process.env.WAIT_UNTIL ?? "networkidle0", timeout: 30000 });
  // Пауза, щоб гідратація/постзавантажувальні таймери встигли завершитись
  // перед зняттям метрики - інакше купа ловиться "в процесі", не в стані
  // спокою.
  await new Promise((r) => setTimeout(r, Number(process.env.PAUSE_MS ?? 1000)));
  const metrics = await page.metrics();
  await page.close();
  return metrics.JSHeapUsedSize;
}

async function main() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
  const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}` });

  const urls = Object.fromEntries(TARGETS.map((t) => [t.key, `${BASE_URL}${t.path}`]));
  const results = Object.fromEntries(TARGETS.map((t) => [t.key, []]));

  for (const t of TARGETS) await measureHeapBytes(browser, urls[t.key]).catch(() => {});

  for (let i = 1; i <= N; i++) {
    console.log(`--- раунд ${i}/${N} ---`);
    for (const target of TARGETS) {
      const bytes = await measureHeapBytes(browser, urls[target.key]);
      const mb = bytes / (1024 * 1024);
      console.log(`  ${target.label}: ${mb.toFixed(2)} MB`);
      results[target.key].push(mb);
    }
  }

  await browser.disconnect();
  await chrome.kill();

  const medians = {};
  for (const target of TARGETS) {
    medians[target.key] = median(results[target.key]);
  }
  const changePercent =
    ((medians.optimized - medians.unoptimized) / medians.unoptimized) * 100;

  console.log("\n=== МЕДІАНИ (MB) ===");
  for (const target of TARGETS) {
    console.log(target.label, medians[target.key].toFixed(2), "MB");
  }
  console.log("Зміна:", changePercent.toFixed(1) + "%");

  const outDir = path.join(__dirname, "output", process.env.OUT_SUBDIR ?? "");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "memory-breakdown.json"),
    JSON.stringify({ raw: results, medians, changePercent }, null, 2)
  );
  console.log("\nЗбережено: scripts/output/memory-breakdown.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
