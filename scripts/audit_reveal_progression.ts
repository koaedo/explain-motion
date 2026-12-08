import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";

async function captureRevealProgression() {
  const htmlPath = path.resolve("output/samples/rag_hybrid/index_hybrid.html");
  const auditDir = path.resolve("output/samples/rag_hybrid/reveal_audit");
  fs.mkdirSync(auditDir, { recursive: true });

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1920,1080"]
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto("file://" + htmlPath.replace(/\\/g, "/"), { waitUntil: "networkidle0" });
    await page.waitForFunction(() => (window as any).__isReady === true, { timeout: 20000 });

    // Scene 1 duration: ~10 seconds. Draw duration: ~5.5s
    const percentages = [0, 25, 50, 75, 100];
    const drawDuration = 5.5;

    for (const pct of percentages) {
      const t = (pct / 100) * drawDuration;
      await page.evaluate((time) => {
        (window as any).seekToTime(time);
      }, t);

      const shotPath = path.join(auditDir, `reveal_${String(pct).padStart(3, "0")}pct.png`);
      await page.screenshot({ path: shotPath, type: "png" });
      console.log(`Captured reveal at ${pct}% (t=${t.toFixed(2)}s) -> ${shotPath}`);
    }
  } finally {
    await browser.close();
  }
}

captureRevealProgression().catch(console.error);
