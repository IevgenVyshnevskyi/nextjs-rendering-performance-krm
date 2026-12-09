import * as chromeLauncher from "chrome-launcher";
import puppeteer from "puppeteer-core";
const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] });
const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
const out = {};
for (const [k, u] of [["opt", "/ua/mechanisms"], ["csr", "/ua/unoptimized/mechanisms"]]) {
  const raw = await (await fetch("http://localhost:3200" + u)).text();
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 1, isMobile: true });
  await page.goto("http://localhost:3200" + u, { waitUntil: "networkidle0", timeout: 90000 });
  await new Promise((r) => setTimeout(r, 2000));
  const info = await page.evaluate(() => ({
    text: document.body.innerText.replace(/\s+/g, " ").trim(),
    imgs: [...document.querySelectorAll("main img, img")].length,
    links: [...document.querySelectorAll("a[href*='/product'], a[href*='mechanism']")].length,
    h: document.documentElement.scrollHeight,
  }));
  out[k] = { rawProductImgs: (raw.match(/<img/g) || []).length, rawHasFooterText: raw.includes("присвячений"), rawLen: raw.length, ...info };
  await page.screenshot({ path: `C:/Users/User/AppData/Local/Temp/claude/s/043345754810/scratchpad/${k}.png`, fullPage: false });
  await page.close();
}
console.log(JSON.stringify({ opt: { ...out.opt, text: out.opt.text.length }, csr: { ...out.csr, text: out.csr.text.length }, sameText: out.opt.text === out.csr.text }, null, 1));
const a = out.opt.text.split(" "), b = out.csr.text.split(" ");
const sb = new Set(b), sa = new Set(a);
console.log("only in opt:", a.filter((w) => !sb.has(w)).slice(0, 40).join(" "));
console.log("only in csr:", b.filter((w) => !sa.has(w)).slice(0, 40).join(" "));
await browser.disconnect(); await chrome.kill();
