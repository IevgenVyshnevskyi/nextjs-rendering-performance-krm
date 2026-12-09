import * as chromeLauncher from "chrome-launcher";
import puppeteer from "puppeteer-core";
const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
for (const u of (process.env.PROBE_PATHS ?? "/ua/mechanisms,/ua/unoptimized/mechanisms").split(",")) {
  for (let i = 0; i < 3; i++) {
    const page = await browser.newPage();
    await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const s = await page.createCDPSession();
    await s.send("Network.enable");
    await s.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: Math.floor(3686.4 * 1024 / 8), uploadThroughput: Math.floor(2764.8 * 1024 / 8) });
    await s.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.evaluateOnNewDocument(() => {
      window.__lcp = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp.push({ t: Math.round(e.startTime), tag: e.element?.tagName, cls: (e.element?.className || "").toString().slice(0, 50), url: (e.url || "").slice(-45), size: e.size, text: (e.element?.textContent || "").trim().slice(0, 30) }); }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto("http://localhost:3200" + u, { waitUntil: "load", timeout: 60000 });
    await new Promise((r) => setTimeout(r, 5000));
    console.log(u, i, JSON.stringify(await page.evaluate(() => window.__lcp)));
    await page.close();
  }
}
await browser.disconnect(); await chrome.kill();
