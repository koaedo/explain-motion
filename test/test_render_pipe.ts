import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";

async function testRender() {
  console.log("Testing Puppeteer JPEG pipe to FFmpeg...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--window-size=1920,1080"]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const htmlPath = path.resolve("output/samples/rag_explainer/index.html");
  await page.goto("file://" + htmlPath.replace(/\\/g, "/"), { waitUntil: "networkidle0" });

  const ffmpeg = spawn("ffmpeg", [
    "-y", "-f", "image2pipe", "-vcodec", "mjpeg", "-r", "30", "-i", "pipe:0",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "ultrafast", "temp/test_pipe.mp4"
  ]);

  for (let f = 0; f < 300; f++) {
    await page.evaluate((t) => (window as any).seekToTime(t), f / 30);
    const buf = await page.screenshot({ type: "jpeg", quality: 92 });
    const ok = ffmpeg.stdin.write(buf);
    if (!ok) {
      await new Promise(r => ffmpeg.stdin.once("drain", r));
    }
  }

  ffmpeg.stdin.end();
  await new Promise(r => ffmpeg.on("close", r));
  await browser.close();
  console.log("Test render successful! File size:", fs.statSync("temp/test_pipe.mp4").size);
}

testRender().catch(console.error);
