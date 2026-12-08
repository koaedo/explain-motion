import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { InkEngine } from "../src/hybrid/ink-engine.js";
import puppeteer from "puppeteer";

async function runInkEngineTests() {
  console.log("🧪 [Unit Test] InkEngine Dynamic Asset Dimension Regression Test 시작...");

  const tempDir = path.resolve("scratch/test_ink_dims");
  fs.mkdirSync(tempDir, { recursive: true });

  const inkEngine = new InkEngine();
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"]
  });

  const testCases = [
    {
      name: "300x300 Golden Anchor (Small Icon Asset)",
      width: 300,
      height: 300,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="100" fill="none" stroke="#1E293B" stroke-width="6" />
        <line x1="80" y1="150" x2="220" y2="150" stroke="#F59E0B" stroke-width="6" />
        <line x1="150" y1="80" x2="150" y2="220" stroke="#F59E0B" stroke-width="6" />
      </svg>`,
      minExpectedStrokes: 10
    },
    {
      name: "360x300 Document Tray (Medium Card Asset)",
      width: 360,
      height: 300,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="300" viewBox="0 0 360 300">
        <rect x="30" y="30" width="300" height="240" rx="16" fill="none" stroke="#1E293B" stroke-width="6" />
        <line x1="60" y1="80" x2="260" y2="80" stroke="#2563EB" stroke-width="4" />
        <line x1="60" y1="130" x2="300" y2="130" stroke="#2563EB" stroke-width="4" />
        <line x1="60" y1="180" x2="200" y2="180" stroke="#2563EB" stroke-width="4" />
      </svg>`,
      minExpectedStrokes: 15
    },
    {
      name: "580x480 Knowledge Library (Large Complex Asset)",
      width: 580,
      height: 480,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="580" height="480" viewBox="0 0 580 480">
        <rect x="20" y="20" width="540" height="440" rx="16" fill="none" stroke="#1E293B" stroke-width="6" />
        <line x1="20" y1="160" x2="560" y2="160" stroke="#1E293B" stroke-width="5" />
        <line x1="20" y1="300" x2="560" y2="300" stroke="#1E293B" stroke-width="5" />
      </svg>`,
      minExpectedStrokes: 20
    },
    {
      name: "1920x1080 Full Canvas Scene Illustration",
      width: 1920,
      height: 1080,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
        <circle cx="960" cy="540" r="400" fill="none" stroke="#1E293B" stroke-width="8" />
        <line x1="100" y1="800" x2="1820" y2="800" stroke="#1E293B" stroke-width="4" />
      </svg>`,
      minExpectedStrokes: 30
    }
  ];

  let allPassed = true;

  for (const tc of testCases) {
    const pngPath = path.join(tempDir, `test_${tc.width}x${tc.height}.png`);
    const page = await browser.newPage();
    await page.setViewport({ width: tc.width, height: tc.height });
    await page.setContent(`<!DOCTYPE html><html><head><style>* { margin: 0; padding: 0; } body, html { width: ${tc.width}px; height: ${tc.height}px; background: transparent; }</style></head><body>${tc.svg}</body></html>`);
    await page.screenshot({ path: pngPath, omitBackground: true });
    await page.close();

    const inkData = inkEngine.analyzeInk(pngPath);
    const strokeCount = inkData.contourStrokes.length;
    const passed = strokeCount >= tc.minExpectedStrokes;

    console.log(`  [${passed ? "PASS 🟢" : "FAIL 🔴"}] ${tc.name}:`);
    console.log(`     - Dimension: ${tc.width}x${tc.height}`);
    console.log(`     - Detected Strokes: ${strokeCount} (기대 최소: ${tc.minExpectedStrokes})`);
    console.log(`     - Total Ink Pixels: ${inkData.totalInkPixels}`);

    if (!passed) allPassed = false;

    if (fs.existsSync(pngPath)) fs.unlinkSync(pngPath);
  }

  await browser.close();

  if (allPassed) {
    console.log("\n✨ [성공] InkEngine 임의 해상도 스트로크 추출 회귀 테스트 통과!");
  } else {
    console.error("\n❌ [실패] InkEngine 임의 해상도 테스트 실패!");
    process.exit(1);
  }
}

runInkEngineTests().catch(err => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
