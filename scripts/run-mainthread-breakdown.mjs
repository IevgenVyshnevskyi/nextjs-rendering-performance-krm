// Разове доповнювальне вимірювання для Таблиці 2.3 (CPU breakdown) - розбиття
// часу головного потоку (Scripting/Rendering/Painting/System) через
// офіційний аудит Lighthouse `mainthread-work-breakdown`, тим самим джерелом
// даних, яким послуговується вкладка Chrome DevTools Performance. N=5,
// warm-up, чергування A/B, медіана - та сама методика, що й в
// run-lighthouse.mjs.
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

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
const N = Number(process.env.LAB_RUNS ?? 5);

const LIGHTHOUSE_CONFIG = {
  extends: "lighthouse:default",
  settings: {
    formFactor: "mobile",
    throttlingMethod: "devtools",
    throttling: {
      rttMs: 40,
      throughputKbps: 4096,
      requestLatencyMs: 150,
      downloadThroughputKbps: 3686.4,
      uploadThroughputKbps: 2764.8,
      cpuSlowdownMultiplier: 4,
    },
    screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625, disabled: false },
  },
};

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function extractBreakdown(lhr) {
  const items = lhr.audits["mainthread-work-breakdown"]?.details?.items ?? [];
  const byGroup = Object.fromEntries(items.map((i) => [i.group ?? i.groupLabel, i.duration]));
  const scripting = byGroup["scriptEvaluation"] ?? byGroup["Script Evaluation"] ?? 0;
  const rendering =
    (byGroup["styleLayout"] ?? byGroup["Style & Layout"] ?? 0) +
    (byGroup["paintCompositeRender"] ?? byGroup["Rendering"] ?? 0);
  const system = byGroup["other"] ?? byGroup["Other"] ?? 0;
  const longTasks = lhr.audits["long-tasks"]?.details?.items ?? [];
  const longestTask = longTasks.length ? Math.max(...longTasks.map((t) => t.duration)) : 0;
  return { scripting, rendering, system, longestTask, raw: byGroup };
}

async function main() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
  const urls = Object.fromEntries(TARGETS.map((t) => [t.key, `${BASE_URL}${t.path}`]));
  const results = Object.fromEntries(TARGETS.map((t) => [t.key, []]));

  for (const t of TARGETS) await fetch(urls[t.key]).catch(() => {});

  for (let i = 1; i <= N; i++) {
    console.log(`--- раунд ${i}/${N} ---`);
    for (const target of TARGETS) {
      const { lhr } = await lighthouse(urls[target.key], { port: chrome.port, output: "json", logLevel: "error" }, LIGHTHOUSE_CONFIG);
      const b = extractBreakdown(lhr);
      console.log(`  ${target.label}:`, JSON.stringify(b));
      results[target.key].push(b);
    }
  }
  await chrome.kill();

  console.log("\n=== МЕДІАНИ ===");
  for (const target of TARGETS) {
    const rows = results[target.key];
    console.log(target.label, {
      scripting: median(rows.map((r) => r.scripting)).toFixed(1),
      rendering: median(rows.map((r) => r.rendering)).toFixed(1),
      system: median(rows.map((r) => r.system)).toFixed(1),
      longestTask: median(rows.map((r) => r.longestTask)).toFixed(1),
    });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
