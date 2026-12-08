import fs from "fs";
import path from "path";
import puppeteer, { Browser } from "puppeteer";
import { InkEngine, InkMapData } from "./ink-engine.js";

export type DrawMethod = "wipe" | "grid_ink" | "skeleton_ink";

export class PilotAnimator {
  private inkEngine: InkEngine;

  constructor() {
    this.inkEngine = new InkEngine();
  }

  /**
   * 지정된 드로잉 방식(Wipe, Grid-Ink, Skeleton-Ink)으로 1080p MP4 테스트 비디오 렌더링 및 프레임 스냅샷 캡처
   */
  public async renderMethodVideo(
    imagePngPath: string,
    audioPath: string,
    outputVideoPath: string,
    framesOutputDir: string,
    method: DrawMethod,
    durationSeconds: number = 10.3
  ): Promise<string> {
    const outputDir = path.dirname(outputVideoPath);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(framesOutputDir, { recursive: true });

    // 1. 잉크 맵 데이터 추출
    const inkData = this.inkEngine.analyzeInk(imagePngPath);

    // 2. Base64 이미지 변환
    const imgBuffer = fs.readFileSync(imagePngPath);
    const base64Data = `data:image/png;base64,${imgBuffer.toString("base64")}`;

    // 3. 드로잉 방식별 HTML5 템플릿 생성
    const htmlPath = path.join(outputDir, `test_${method}.html`);
    const htmlContent = this.generateTestHTML(base64Data, inkData, method, durationSeconds);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    // 4. Puppeteer 프레임 캡처 및 FFmpeg 렌더링 (스냅샷 동시 캡처)
    await this.renderHTMLToVideoAndSnapshots(htmlPath, audioPath, outputVideoPath, framesOutputDir, method, durationSeconds);

    return outputVideoPath;
  }

  /**
   * HTML 템플릿 생성
   */
  private generateTestHTML(
    base64Image: string,
    inkData: InkMapData,
    method: DrawMethod,
    duration: number
  ): string {
    const inkJson = JSON.stringify(inkData);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>ExplainMotion Pilot: ${method}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; font-family: sans-serif; }
    #stage { position: relative; width: 1920px; height: 1080px; background: #FDFBF7; }
    
    /* 캔버스 & 이미지 레이어 */
    #base-img {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      object-fit: contain;
      ${method === "wipe" ? "clip-path: inset(0 100% 0 0);" : ""}
    }

    #drawing-canvas {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      display: ${method === "wipe" ? "none" : "block"};
    }

    /* 손그림 마커 */
    #marker-tip {
      position: absolute;
      width: 64px;
      height: 64px;
      pointer-events: none;
      z-index: 1000;
      transform: translate(-10px, -45px);
      filter: drop-shadow(0 6px 12px rgba(0,0,0,0.25));
    }

    /* 상단 배지 */
    .method-badge {
      position: absolute;
      top: 30px;
      left: 60px;
      background: #FFFFFF;
      border: 3px solid #1E293B;
      border-radius: 14px;
      padding: 10px 24px;
      font-size: 26px;
      font-weight: 900;
      color: #1E293B;
      z-index: 2000;
    }
  </style>
</head>
<body>
  <div id="stage">
    <div class="method-badge">Draw Engine: ${method.toUpperCase()}</div>
    
    <!-- 원본 완성 이미지 -->
    <img id="base-img" src="${base64Image}" />

    <!-- 잉크 패스 리빌용 캔버스 (Grid / Skeleton 모드용) -->
    <canvas id="drawing-canvas" width="1920" height="1080"></canvas>

    <!-- 마커 펜촉 -->
    <svg id="marker-tip" viewBox="0 0 64 64">
      <path d="M 12 52 L 48 16 L 40 8 L 4 44 Z" fill="#2563EB" stroke="#1E293B" stroke-width="2.5" />
      <polygon points="4,44 12,52 0,64" fill="#1E293B" />
      <circle cx="2" cy="62" r="3.5" fill="#EA580C" />
    </svg>
  </div>

  <script>
    const method = "${method}";
    const totalDuration = ${duration};
    const drawDuration = ${duration * 0.85};
    const inkData = ${inkJson};
    
    const baseImg = document.getElementById("base-img");
    const canvas = document.getElementById("drawing-canvas");
    const ctx = canvas.getContext("2d");
    const marker = document.getElementById("marker-tip");

    let loadedImg = new Image();
    loadedImg.src = "${base64Image}";

    window.seekToTime = function(t) {
      const progress = Math.min(Math.max(t / drawDuration, 0), 1);

      if (method === "wipe") {
        // Method 1: Horizontal Rectangular Wipe
        const clipPercent = (1 - progress) * 100;
        baseImg.style.clipPath = "inset(0 " + clipPercent + "% 0 0)";
        marker.style.left = (140 + progress * 1620) + "px";
        marker.style.top = (360 + progress * 280) + "px";
        marker.style.opacity = progress >= 1 ? "0" : "1";
      } else if (method === "grid_ink") {
        // Method 2: Grid-Based Ink Cell Sweep
        ctx.clearRect(0, 0, 1920, 1080);
        baseImg.style.display = "none";

        const totalCells = inkData.gridCells.length;
        const currentCount = Math.floor(progress * totalCells);

        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        for (let i = 0; i < currentCount; i++) {
          const pt = inkData.gridCells[i];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(loadedImg, 0, 0, 1920, 1080);
        ctx.restore();

        if (currentCount > 0 && currentCount < totalCells) {
          const curPt = inkData.gridCells[currentCount];
          marker.style.left = curPt.x + "px";
          marker.style.top = curPt.y + "px";
          marker.style.opacity = "1";
        } else if (progress >= 1) {
          marker.style.opacity = "0";
          ctx.drawImage(loadedImg, 0, 0, 1920, 1080);
        }
      } else if (method === "skeleton_ink") {
        // Method 3: Skeleton / Contour Ink Path Tracing (진정한 잉크 드로잉)
        ctx.clearRect(0, 0, 1920, 1080);
        baseImg.style.display = "none";

        const strokes = inkData.contourStrokes;
        const totalStrokes = strokes.length;
        const currentStrokeIdx = Math.floor(progress * totalStrokes);

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = 42; // 부드러운 스케치 리빌 브러시 폭
        ctx.strokeStyle = "#FFFFFF";

        let lastPt = { x: 480, y: 520 };

        for (let s = 0; s < currentStrokeIdx; s++) {
          const pts = strokes[s].points;
          if (pts.length > 1) {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let p = 1; p < pts.length; p++) {
              ctx.lineTo(pts[p].x, pts[p].y);
            }
            ctx.stroke();
            lastPt = pts[pts.length - 1];
          }
        }

        if (currentStrokeIdx < totalStrokes) {
          const activeStroke = strokes[currentStrokeIdx];
          const pts = activeStroke.points;
          const strokeFraction = (progress * totalStrokes) - currentStrokeIdx;
          const targetPtCount = Math.floor(strokeFraction * pts.length);

          if (targetPtCount > 1) {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let p = 1; p < targetPtCount; p++) {
              ctx.lineTo(pts[p].x, pts[p].y);
            }
            ctx.stroke();
            lastPt = pts[targetPtCount - 1];
          }
        }

        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(loadedImg, 0, 0, 1920, 1080);
        ctx.restore();

        marker.style.left = lastPt.x + "px";
        marker.style.top = lastPt.y + "px";
        marker.style.opacity = progress >= 1 ? "0" : "1";

        if (progress >= 1) {
          ctx.drawImage(loadedImg, 0, 0, 1920, 1080);
        }
      }
    };

    if (loadedImg.complete && loadedImg.naturalWidth > 0) {
      window.__isReady = true;
    } else {
      loadedImg.onload = function() {
        window.__isReady = true;
      };
      loadedImg.onerror = function() {
        window.__initError = "Failed to load base64 image";
      };
    }
  </script>
</body>
</html>
    `.trim();
  }

  /**
   * Puppeteer로 프레임 단위 캡처, FFmpeg 인코딩 및 0/25/50/75/100% 스냅샷 동시 저장
   */
  private async renderHTMLToVideoAndSnapshots(
    htmlPath: string,
    audioPath: string,
    outputPath: string,
    framesOutputDir: string,
    method: DrawMethod,
    duration: number
  ): Promise<void> {
    const fps = 30;
    const totalFrames = Math.ceil(duration * fps);
    const drawDuration = duration * 0.85;

    // 0%, 25%, 50%, 75%, 100% 스냅샷 저장 대상 프레임 인덱스
    const snapshotFrames: { [frameIdx: number]: number } = {
      0: 0,
      [Math.floor(0.25 * drawDuration * fps)]: 25,
      [Math.floor(0.50 * drawDuration * fps)]: 50,
      [Math.floor(0.75 * drawDuration * fps)]: 75,
      [Math.floor(drawDuration * fps)]: 100
    };

    const browser: Browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", "--window-size=1920,1080"]
    });

    try {
      const page = await browser.newPage();
      page.on("pageerror", (err: any) => console.error("[Browser Error]", err?.message || err));
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      const fileUrl = "file://" + path.resolve(htmlPath).replace(/\\/g, "/");
      await page.goto(fileUrl, { waitUntil: "load" });
      await page.waitForFunction(() => (window as any).__isReady === true, { timeout: 20000 });

      const ffmpegArgs = [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-r", String(fps),
        "-i", "pipe:0",
        "-i", audioPath,
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", "veryfast",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        outputPath
      ];

      const { spawn } = await import("child_process");
      const ffmpeg = spawn("ffmpeg", ffmpegArgs);
      let ffmpegErr = "";
      ffmpeg.stderr.on("data", chunk => {
        ffmpegErr += chunk.toString();
      });
      ffmpeg.stdin.on("error", () => {});

      const ffmpegPromise = new Promise<void>((resolve, reject) => {
        ffmpeg.on("close", code => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg exited with code ${code}: ${ffmpegErr}`));
        });
        ffmpeg.on("error", reject);
      });

      for (let f = 0; f < totalFrames; f++) {
        const currentTime = f / fps;
        await page.evaluate((t) => {
          (window as any).seekToTime(t);
        }, currentTime);

        const buffer = await page.screenshot({ type: "jpeg", quality: 92 });

        // 지정된 퍼센티지 프레임인 경우 PNG 스냅샷으로 디스크에 동시 저장
        if (snapshotFrames[f] !== undefined) {
          const pct = snapshotFrames[f];
          const shotPath = path.join(framesOutputDir, `frame_${method}_${String(pct).padStart(3, "0")}pct.png`);
          fs.writeFileSync(shotPath, buffer);
        }

        if (!ffmpeg.stdin.destroyed && ffmpeg.stdin.writable) {
          try {
            const canWrite = ffmpeg.stdin.write(buffer);
            if (!canWrite) {
              await Promise.race([
                new Promise(resolve => ffmpeg.stdin.once("drain", resolve)),
                new Promise(resolve => setTimeout(resolve, 100))
              ]);
            }
          } catch {
            break;
          }
        } else {
          break;
        }
      }

      if (!ffmpeg.stdin.destroyed) {
        ffmpeg.stdin.end();
      }

      await ffmpegPromise;
    } finally {
      await browser.close();
    }
  }
}
