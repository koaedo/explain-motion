import fs from "fs";
import path from "path";
import puppeteer, { Browser } from "puppeteer";
import { AutoSemanticPlan } from "./auto-region-planner.js";

export class CleanSemanticAnimator {
  /**
   * 1080p MP4 비디오 및 스냅샷 렌더링 (Preview / Debug 모드 지원)
   */
  public async renderVideo(
    plan: AutoSemanticPlan,
    audioPath: string,
    outputVideoPath: string,
    framesOutputDir: string,
    previewMode: boolean = true
  ): Promise<string> {
    const outputDir = path.dirname(outputVideoPath);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(framesOutputDir, { recursive: true });

    const imgBuffer = fs.readFileSync(plan.imagePath);
    const base64Data = `data:image/png;base64,${imgBuffer.toString("base64")}`;

    const modeName = previewMode ? "preview" : "debug";
    const htmlPath = path.join(outputDir, `player_${modeName}.html`);
    const htmlContent = this.generateHTML(base64Data, plan, previewMode);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    await this.renderFramesToMP4(htmlPath, audioPath, outputVideoPath, framesOutputDir, plan.totalDuration, modeName);

    return outputVideoPath;
  }

  /**
   * HTML5 Canvas 템플릿 생성
   */
  private generateHTML(base64Image: string, plan: AutoSemanticPlan, previewMode: boolean): string {
    const planJson = JSON.stringify(plan);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>${previewMode ? "ExplainMotion Clean Preview" : "ExplainMotion Debug View"}</title>
  <link href="https://fonts.googleapis.com/css2?family=Gaegu:wght@700;900&family=Noto+Sans+KR:wght@700;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; font-family: 'Noto Sans KR', sans-serif; }
    #stage { position: relative; width: 1920px; height: 1080px; background: #FDFBF7; }
    
    #base-img { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; display: none; }
    #drawing-canvas { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; }

    /* 마커 펜촉 커서 */
    #marker-tip {
      position: absolute;
      width: 64px;
      height: 64px;
      pointer-events: none;
      z-index: 1000;
      transform: translate(-10px, -45px);
      filter: drop-shadow(0 6px 14px rgba(0,0,0,0.30));
    }

    ${previewMode ? `
    /* Preview 모드: 하단 깔끔한 화이트보드 자막 */
    .subtitle-card {
      position: absolute;
      bottom: 28px;
      left: 200px;
      right: 200px;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(8px);
      border: 3px solid #1E293B;
      border-radius: 18px;
      padding: 14px 40px;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
      z-index: 2000;
      text-align: center;
    }

    .subtitle-text {
      font-size: 28px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1.35;
      word-break: keep-all;
    }
    ` : `
    /* Debug 모드: 개발용 상단 HUD 배지 */
    .debug-badge {
      position: absolute;
      top: 24px;
      left: 60px;
      background: #FFFFFF;
      border: 3px solid #1E293B;
      border-radius: 14px;
      padding: 10px 28px;
      font-size: 20px;
      font-weight: 900;
      color: #1E293B;
      box-shadow: 0 6px 18px rgba(0,0,0,0.1);
      z-index: 2000;
    }
    .debug-accent {
      color: #2563EB;
      margin-right: 8px;
    }
    `}
  </style>
</head>
<body>
  <div id="stage">
    ${previewMode ? `
    <div class="subtitle-card">
      <div id="subtitle-text" class="subtitle-text">${plan.regions[0]?.narrationBeat || ""}</div>
    </div>
    ` : `
    <div class="debug-badge">
      <span id="debug-step" class="debug-accent">AUTO STAGE 1/5</span>
      <span id="debug-label">닫힌 책 시험(암기 한계)</span>
    </div>
    `}

    <img id="base-img" src="${base64Image}" />
    <canvas id="drawing-canvas" width="1920" height="1080"></canvas>

    <svg id="marker-tip" viewBox="0 0 64 64">
      <path d="M 12 52 L 48 16 L 40 8 L 4 44 Z" fill="#2563EB" stroke="#1E293B" stroke-width="2.5" />
      <polygon points="4,44 12,52 0,64" fill="#1E293B" />
      <circle cx="2" cy="62" r="3.5" fill="#EA580C" />
    </svg>
  </div>

  <script>
    const plan = ${planJson};
    const isPreview = ${previewMode};
    const totalDuration = plan.totalDuration;
    const canvas = document.getElementById("drawing-canvas");
    const ctx = canvas.getContext("2d");
    const marker = document.getElementById("marker-tip");
    const subEl = isPreview ? document.getElementById("subtitle-text") : null;
    const debugStepEl = !isPreview ? document.getElementById("debug-step") : null;
    const debugLabelEl = !isPreview ? document.getElementById("debug-label") : null;

    let loadedImg = new Image();
    loadedImg.src = "${base64Image}";

    const timeSlots = [];
    let curTime = 0.15;
    const travelGap = 0.22;

    plan.regions.forEach((reg, idx) => {
      const start = curTime;
      const duration = reg.estimatedDrawDuration;
      const end = start + duration;
      timeSlots.push({
        regionIndex: idx,
        region: reg,
        startTime: start,
        endTime: end,
        travelStartTime: end,
        travelEndTime: end + travelGap
      });
      curTime = end + travelGap;
    });

    window.seekToTime = function(t) {
      ctx.clearRect(0, 0, 1920, 1080);

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 44;
      ctx.strokeStyle = "#FFFFFF";

      let markerPos = { x: 380, y: 560 };
      let activeRegionIdx = 0;

      // 1. 이미 완료된 이전 Region들의 모든 스트로크 마스크 렌더링
      for (let i = 0; i < timeSlots.length; i++) {
        const slot = timeSlots[i];
        if (t >= slot.endTime) {
          slot.region.strokes.forEach(st => {
            if (st.points.length > 1) {
              ctx.beginPath();
              ctx.moveTo(st.points[0].x, st.points[0].y);
              for (let p = 1; p < st.points.length; p++) {
                ctx.lineTo(st.points[p].x, st.points[p].y);
              }
              ctx.stroke();
            }
          });
        }
      }

      // 2. 현재 활성 Region 또는 Pen-Up 이동
      for (let i = 0; i < timeSlots.length; i++) {
        const slot = timeSlots[i];

        if (t >= slot.startTime && t < slot.endTime) {
          activeRegionIdx = i;
          const regProgress = (t - slot.startTime) / (slot.endTime - slot.startTime);
          const strokes = slot.region.strokes;
          const totalStrokes = strokes.length;
          const currentStrokeIdx = Math.floor(regProgress * totalStrokes);

          for (let s = 0; s < currentStrokeIdx; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) {
                ctx.lineTo(pts[p].x, pts[p].y);
              }
              ctx.stroke();
              markerPos = pts[pts.length - 1];
            }
          }

          if (currentStrokeIdx < totalStrokes) {
            const activeStroke = strokes[currentStrokeIdx];
            const pts = activeStroke.points;
            const strokeFraction = (regProgress * totalStrokes) - currentStrokeIdx;
            const targetPtCount = Math.max(1, Math.floor(strokeFraction * pts.length));

            if (targetPtCount > 1) {
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < targetPtCount; p++) {
                ctx.lineTo(pts[p].x, pts[p].y);
              }
              ctx.stroke();
              markerPos = pts[targetPtCount - 1];
            } else if (pts.length > 0) {
              markerPos = pts[0];
            }
          }
          break;
        } else if (t >= slot.travelStartTime && t < slot.travelEndTime) {
          activeRegionIdx = i;
          const travelProg = (t - slot.travelStartTime) / (slot.travelEndTime - slot.travelStartTime);

          const fromReg = slot.region;
          const toReg = (i + 1 < timeSlots.length) ? timeSlots[i + 1].region : slot.region;

          const fromPt = fromReg.strokes.length > 0 
            ? fromReg.strokes[fromReg.strokes.length - 1].points[fromReg.strokes[fromReg.strokes.length - 1].points.length - 1]
            : { x: fromReg.bounds.x + fromReg.bounds.width / 2, y: fromReg.bounds.y + fromReg.bounds.height / 2 };

          const toPt = toReg.strokes.length > 0
            ? toReg.strokes[0].points[0]
            : { x: toReg.bounds.x + toReg.bounds.width / 2, y: toReg.bounds.y + toReg.bounds.height / 2 };

          const easeProg = 0.5 - 0.5 * Math.cos(travelProg * Math.PI);
          markerPos = {
            x: fromPt.x + (toPt.x - fromPt.x) * easeProg,
            y: fromPt.y + (toPt.y - fromPt.y) * easeProg - Math.sin(travelProg * Math.PI) * 45
          };
          break;
        }
      }

      if (t >= timeSlots[timeSlots.length - 1].endTime) {
        activeRegionIdx = timeSlots.length - 1;
        marker.style.opacity = "0";
        ctx.drawImage(loadedImg, 0, 0, 1920, 1080);
      } else {
        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(loadedImg, 0, 0, 1920, 1080);
        marker.style.opacity = "1";
      }

      ctx.restore();

      marker.style.left = markerPos.x + "px";
      marker.style.top = markerPos.y + "px";

      const currentReg = plan.regions[activeRegionIdx];
      if (currentReg) {
        if (isPreview && subEl) {
          subEl.innerText = currentReg.narrationBeat;
        } else if (!isPreview && debugStepEl && debugLabelEl) {
          debugStepEl.innerText = "AUTO STAGE " + currentReg.sequence + "/5";
          debugLabelEl.innerText = currentReg.label;
          debugStepEl.style.color = currentReg.colorAccent;
        }
      }
    };

    if (loadedImg.complete && loadedImg.naturalWidth > 0) {
      window.__isReady = true;
    } else {
      loadedImg.onload = function() { window.__isReady = true; };
      loadedImg.onerror = function() { window.__initError = "Image load failed"; };
    }
  </script>
</body>
</html>
    `.trim();
  }

  /**
   * Puppeteer & FFmpeg 렌더링
   */
  private async renderFramesToMP4(
    htmlPath: string,
    audioPath: string,
    outputPath: string,
    framesOutputDir: string,
    duration: number,
    prefix: string
  ): Promise<void> {
    const fps = 30;
    const totalFrames = Math.ceil(duration * fps);
    const drawDuration = duration * 0.85;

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
          else reject(new Error(`FFmpeg error: ${ffmpegErr}`));
        });
        ffmpeg.on("error", reject);
      });

      for (let f = 0; f < totalFrames; f++) {
        const currentTime = f / fps;
        await page.evaluate((t) => {
          (window as any).seekToTime(t);
        }, currentTime);

        const buffer = await page.screenshot({ type: "jpeg", quality: 92 });

        if (snapshotFrames[f] !== undefined) {
          const pct = snapshotFrames[f];
          const shotPath = path.join(framesOutputDir, `frame_${prefix}_${String(pct).padStart(3, "0")}pct.png`);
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
