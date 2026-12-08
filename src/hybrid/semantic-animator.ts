import fs from "fs";
import path from "path";
import puppeteer, { Browser } from "puppeteer";
import { SemanticPlanData, RegionWithStrokes } from "./semantic-region-engine.js";

export class SemanticRegionAnimator {
  /**
   * Semantic Region 기반의 1080p MP4 비디오 및 스냅샷 렌더링
   */
  public async renderSemanticVideo(
    planData: SemanticPlanData,
    audioPath: string,
    outputVideoPath: string,
    framesOutputDir: string
  ): Promise<string> {
    const outputDir = path.dirname(outputVideoPath);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(framesOutputDir, { recursive: true });

    const imgBuffer = fs.readFileSync(planData.imagePath);
    const base64Data = `data:image/png;base64,${imgBuffer.toString("base64")}`;

    // 1. Semantic Drawing HTML5 템플릿 생성
    const htmlPath = path.join(outputDir, "test_semantic_skeleton.html");
    const htmlContent = this.generateSemanticHTML(base64Data, planData);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    // 2. Puppeteer 프레임 캡처 & FFmpeg 렌더링
    await this.renderHTMLToVideo(htmlPath, audioPath, outputVideoPath, framesOutputDir, planData.totalDuration);

    return outputVideoPath;
  }

  /**
   * HTML5 Canvas Semantic Tracing 템플릿 생성
   */
  private generateSemanticHTML(base64Image: string, planData: SemanticPlanData): string {
    const planJson = JSON.stringify(planData);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>ExplainMotion Semantic Region Skeleton Drawing</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&display=swap" rel="stylesheet">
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
      transition: transform 0.1s ease-out;
    }

    /* 상단 배지 (설명 단계 표시) */
    .step-badge {
      position: absolute;
      top: 28px;
      left: 60px;
      background: #FFFFFF;
      border: 3px solid #1E293B;
      border-radius: 16px;
      padding: 10px 28px;
      font-size: 22px;
      font-weight: 900;
      color: #1E293B;
      box-shadow: 0 6px 18px rgba(0,0,0,0.08);
      z-index: 2000;
    }

    .step-indicator {
      color: #2563EB;
      margin-right: 8px;
    }
  </style>
</head>
<body>
  <div id="stage">
    <div class="step-badge">
      <span id="active-step-num" class="step-indicator">STAGE 1/5</span>
      <span id="active-step-label">사용자 캐릭터 스케치</span>
    </div>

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
    const totalDuration = plan.totalDuration;
    const canvas = document.getElementById("drawing-canvas");
    const ctx = canvas.getContext("2d");
    const marker = document.getElementById("marker-tip");
    const stepNumEl = document.getElementById("active-step-num");
    const stepLabelEl = document.getElementById("active-step-label");

    let loadedImg = new Image();
    loadedImg.src = "${base64Image}";

    // 타임라인 구간 계산 (각 Region의 시작/종료 시간 및 Pen-up 전환 시간)
    const timeSlots = [];
    let curTime = 0.15; // 초기 펜 안착 시간
    const travelGap = 0.22; // Region 간 펜 이동 시간 (초)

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

    // 렌더링 함수 (시간 t초에서의 프레임 생성)
    window.seekToTime = function(t) {
      ctx.clearRect(0, 0, 1920, 1080);

      // 마스크 캔버스 생성
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 42;
      ctx.strokeStyle = "#FFFFFF";

      let markerPos = { x: 480, y: 520 };
      let activeRegionIdx = 0;

      // 1. 이미 완료된 이전 Region들의 모든 스트로크 마스크 렌더링
      for (let i = 0; i < timeSlots.length; i++) {
        const slot = timeSlots[i];
        if (t >= slot.endTime) {
          // 완전 렌더링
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

      // 2. 현재 활성 Region 또는 Pen-up 이동 처리
      let foundActive = false;

      for (let i = 0; i < timeSlots.length; i++) {
        const slot = timeSlots[i];

        if (t >= slot.startTime && t < slot.endTime) {
          // Region 내부 드로잉 진행 중
          activeRegionIdx = i;
          foundActive = true;
          const regProgress = (t - slot.startTime) / (slot.endTime - slot.startTime);
          const strokes = slot.region.strokes;
          const totalStrokes = strokes.length;
          const currentStrokeIdx = Math.floor(regProgress * totalStrokes);

          // 이전 스트로크 완성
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

          // 현재 스트로크 진행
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
          // Region i -> Region i+1 부드러운 Pen-Up 이동 구간
          activeRegionIdx = i;
          foundActive = true;
          const travelProg = (t - slot.travelStartTime) / (slot.travelEndTime - slot.travelStartTime);

          const fromReg = slot.region;
          const toReg = (i + 1 < timeSlots.length) ? timeSlots[i + 1].region : slot.region;

          const fromPt = fromReg.strokes.length > 0 
            ? fromReg.strokes[fromReg.strokes.length - 1].points[fromReg.strokes[fromReg.strokes.length - 1].points.length - 1]
            : { x: fromReg.bounds.x + fromReg.bounds.width / 2, y: fromReg.bounds.y + fromReg.bounds.height / 2 };

          const toPt = toReg.strokes.length > 0
            ? toReg.strokes[0].points[0]
            : { x: toReg.bounds.x + toReg.bounds.width / 2, y: toReg.bounds.y + toReg.bounds.height / 2 };

          // 부드러운 이징(Ease In-Out) 베지에 이동
          const easeProg = 0.5 - 0.5 * Math.cos(travelProg * Math.PI);
          markerPos = {
            x: fromPt.x + (toPt.x - fromPt.x) * easeProg,
            y: fromPt.y + (toPt.y - fromPt.y) * easeProg - Math.sin(travelProg * Math.PI) * 45 // 펜 들림 아치 효과
          };
          break;
        }
      }

      // 최종 완성 상태 (t > 모든 슬롯 종료)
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

      // 마커 위치 및 배지 업데이트
      marker.style.left = markerPos.x + "px";
      marker.style.top = markerPos.y + "px";

      const currentReg = plan.regions[activeRegionIdx];
      if (currentReg) {
        stepNumEl.innerText = "STAGE " + currentReg.sequence + "/5";
        stepLabelEl.innerText = currentReg.label;
        stepNumEl.style.color = currentReg.colorAccent;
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
   * Puppeteer 프레임 캡처 및 FFmpeg MP4 인코딩
   */
  private async renderHTMLToVideo(
    htmlPath: string,
    audioPath: string,
    outputPath: string,
    framesOutputDir: string,
    duration: number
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

        if (snapshotFrames[f] !== undefined) {
          const pct = snapshotFrames[f];
          const shotPath = path.join(framesOutputDir, `frame_semantic_${String(pct).padStart(3, "0")}pct.png`);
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
