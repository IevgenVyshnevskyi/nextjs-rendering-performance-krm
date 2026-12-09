// Піксельне порівняння "optimized" і "unoptimized" сторінок після повного
// завантаження (перевірка паритету вигляду перед вимірюваннями, розділ 2.3 КРМ).
import * as chromeLauncher from "chrome-launcher";
import puppeteer from "puppeteer-core";
import fs from "fs";
const dir = process.argv[2];
const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
const shot = async (u, name) => {
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 1, isMobile: true });
  await page.goto("http://localhost:3200" + u, { waitUntil: "networkidle0", timeout: 90000 });
  await new Promise((r) => setTimeout(r, 2000));
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").trim());
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
  await page.close();
  return text;
};
const out = {};
for (const [k, [a, b]] of Object.entries({
  category: ["/ua/mechanisms", "/ua/unoptimized/mechanisms"],
  product: ["/ua/mechanisms/1", "/ua/unoptimized/mechanisms/1"],
  categoryEn: ["/en/mechanisms", "/en/unoptimized/mechanisms"],
})) {
  const ta = await shot(a, k + "_opt"), tb = await shot(b, k + "_csr");
  out[k] = { sameText: ta === tb, lenA: ta.length, lenB: tb.length };
  if (ta !== tb) { out[k].a = ta.slice(0, 300); out[k].b = tb.slice(0, 300); }
}
console.log(JSON.stringify(out, null, 1));
await browser.disconnect(); await chrome.kill();
