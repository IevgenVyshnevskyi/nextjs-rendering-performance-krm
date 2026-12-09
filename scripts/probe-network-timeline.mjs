import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import fs from "fs";
const CONFIG = { extends: "lighthouse:default", settings: { formFactor: "mobile", throttlingMethod: "devtools",
  throttling: { rttMs: 40, throughputKbps: 4096, requestLatencyMs: 150, downloadThroughputKbps: 3686.4, uploadThroughputKbps: 2764.8, cpuSlowdownMultiplier: 4 },
  screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625, disabled: false } } };
const T = { optimized: "http://localhost:3200/ua/mechanisms", unoptimized: "http://localhost:3200/ua/unoptimized/mechanisms" };
const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
const out = {};
for (const [k, u] of Object.entries(T)) {
  await fetch(u).catch(() => {});
  const { lhr } = await lighthouse(u, { port: chrome.port, output: "json", logLevel: "error" }, CONFIG);
  const a = lhr.audits;
  const net = a["network-requests"].details.items;
  out[k] = {
    env: lhr.environment.hostUserAgent,
    ttfb: a["server-response-time"].numericValue, fcp: a["first-contentful-paint"].numericValue, lcp: a["largest-contentful-paint"].numericValue,
    tbt: a["total-blocking-time"].numericValue,
    lcpAudits: Object.fromEntries(Object.entries(a).filter(([id]) => /lcp|largest/.test(id)).map(([id, v]) => [id, { num: v.numericValue, items: JSON.stringify(v.details?.items ?? v.details ?? null).slice(0, 700) }])),
    doc: net[0], requests: net.length, firstFew: net.slice(0, 6).map((r) => ({ url: r.url.slice(-60), start: r.networkRequestTime, end: r.networkEndTime, size: r.transferSize, type: r.resourceType })),
    imgs: net.filter((r) => r.resourceType === "Image").map((r) => ({ url: r.url.slice(-50), start: Math.round(r.networkRequestTime), end: Math.round(r.networkEndTime), size: r.transferSize })).slice(0, 8),
    byteWeight: a["total-byte-weight"].numericValue,
  };
}
await chrome.kill();
fs.writeFileSync("scripts/output/tmp-diag.json", JSON.stringify(out, null, 2));
