// Одноразовий прогін для ілюстративного скріншота Lighthouse-звіту (приклад
// одного прогону - розділ 2.2 КРМ). Та сама throttling-конфігурація, що й у
// run-lighthouse.mjs, але тут зберігається HTML-звіт, а не просто
// метрики - саме його потім відкриваємо в браузері й фотографуємо.
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import fs from "fs";

const URL = "http://localhost:3200/ua/mechanisms";

const CONFIG = {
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

async function main() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
  await fetch(URL).catch(() => {});
  const { report } = await lighthouse(URL, { port: chrome.port, output: "html", logLevel: "info" }, CONFIG);
  await chrome.kill();
  fs.writeFileSync("scripts/output/lighthouse-report-example.html", report);
  console.log("Збережено: scripts/output/lighthouse-report-example.html");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
