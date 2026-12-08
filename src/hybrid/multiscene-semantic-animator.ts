import fs from "fs";
import path from "path";
import puppeteer, { Browser } from "puppeteer";
import { AutoSemanticPlan } from "./auto-region-planner.js";

export interface FullRAGSceneTimeline {
  sceneId: string;
  sceneTitle: string;
  plan: AutoSemanticPlan;
  audioPath: string;
  duration: number;
  globalStartTime: number;
  globalEndTime: number;
}

export class MultiSceneSemanticAnimator {
  /**
   * 전체 4개 씬 연속 1080p MP4 렌더링
   */
  public async renderFullVideo(
    scenes: FullRAGSceneTimeline[],
    masterAudioPath: string,
    outputVideoPath: string,
    framesOutputDir: string,
    previewMode: boolean = true
  ): Promise<string> {
    const outputDir = path.dirname(outputVideoPath);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(framesOutputDir, { recursive: true });

    // 각 씬의 base64 이미지 준비
    const scenePayloads = scenes.map(s => {
      const imgBuffer = fs.readFileSync(s.plan.imagePath);
      return {
        sceneId: s.sceneId,
        sceneTitle: s.sceneTitle,
        duration: s.duration,
        globalStartTime: s.globalStartTime,
        globalEndTime: s.globalEndTime,
        base64: `data:image/png;base64,${imgBuffer.toString("base64")}`,
        plan: s.plan
      };
    });

    const totalDuration = scenes[scenes.length - 1].globalEndTime;
    const modeName = previewMode ? "preview" : "debug";
    const htmlPath = path.join(outputDir, `player_multiscene_${modeName}.html`);
    const htmlContent = this.generateMultiSceneHTML(scenePayloads, totalDuration, previewMode);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    await this.renderFramesToMasterMP4(
      htmlPath,
      masterAudioPath,
      outputVideoPath,
      framesOutputDir,
      totalDuration,
      scenes
    );

    return outputVideoPath;
  }

  /**
   * 멀티 씬 연속 HTML5 Canvas 플레이어 템플릿
   */
  private generateMultiSceneHTML(
    scenes: any[],
    totalDuration: number,
    previewMode: boolean
  ): string {
    const scenesJson = JSON.stringify(scenes);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>${previewMode ? "ExplainMotion V2 Continuous Full RAG" : "ExplainMotion V2 MultiScene Debug"}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; font-family: 'Noto Sans KR', sans-serif; }
    #stage { position: relative; width: 1920px; height: 1080px; background: #FDFBF7; }
    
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

    /* 자막 바 (고대비 깔끔한 디자인) */
    .subtitle-card {
      position: absolute;
      bottom: 28px;
      left: 180px;
      right: 180px;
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
  </style>
</head>
<body>
  <div id="stage">
    <div class="subtitle-card">
      <div id="subtitle-text" class="subtitle-text"></div>
    </div>

    <canvas id="drawing-canvas" width="1920" height="1080"></canvas>

    <svg id="marker-tip" viewBox="0 0 64 64">
      <path d="M 12 52 L 48 16 L 40 8 L 4 44 Z" fill="#2563EB" stroke="#1E293B" stroke-width="2.5" />
      <polygon points="4,44 12,52 0,64" fill="#1E293B" />
      <circle cx="2" cy="62" r="3.5" fill="#EA580C" />
    </svg>
  </div>

  <script>
    const scenes = ${scenesJson};
    const canvas = document.getElementById("drawing-canvas");
    const ctx = canvas.getContext("2d");
    const marker = document.getElementById("marker-tip");
    const subEl = document.getElementById("subtitle-text");

    const loadedImages = {};
    let loadedCount = 0;
    const totalScenes = scenes.length;

    scenes.forEach(s => {
      const img = new Image();
      img.src = s.base64;
      img.onload = () => {
        loadedCount++;
        if (loadedCount === totalScenes) {
          window.__isReady = true;
        }
      };
      img.onerror = () => {
        window.__initError = "Failed to load scene image: " + s.sceneId;
      };
      loadedImages[s.sceneId] = img;

      // 씬 내부의 region time slot 사전 계산
      s.timeSlots = [];
      let curLocal = 0.12;
      const travelGap = 0.18;
      s.plan.regions.forEach((reg, idx) => {
        const start = curLocal;
        const dur = reg.estimatedDrawDuration;
        const end = start + dur;
        s.timeSlots.push({
          regionIndex: idx,
          region: reg,
          startTime: start,
          endTime: end,
          travelStartTime: end,
          travelEndTime: end + travelGap
        });
        curLocal = end + travelGap;
      });
    });

    window.seekToGlobalTime = function(tGlobal) {
      ctx.clearRect(0, 0, 1920, 1080);

      // 현재 활성 씬 찾기
      let activeSceneIdx = 0;
      for (let i = 0; i < scenes.length; i++) {
        if (tGlobal >= scenes[i].globalStartTime && tGlobal < scenes[i].globalEndTime) {
          activeSceneIdx = i;
          break;
        }
        if (tGlobal >= scenes[scenes.length - 1].globalEndTime) {
          activeSceneIdx = scenes.length - 1;
        }
      }

      const activeScene = scenes[activeSceneIdx];
      const localTime = Math.max(0, tGlobal - activeScene.globalStartTime);
      const img = loadedImages[activeScene.sceneId];

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 44;
      ctx.strokeStyle = "#FFFFFF";

      let markerPos = { x: 960, y: 540 };
      let currentSubtitle = activeScene.plan.regions[0]?.narrationBeat || "";

      // 1. 이미 완료된 이전 Region들의 마스크 스트로크 누적
      for (let i = 0; i < activeScene.timeSlots.length; i++) {
        const slot = activeScene.timeSlots[i];
        if (localTime >= slot.endTime) {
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
      for (let i = 0; i < activeScene.timeSlots.length; i++) {
        const slot = activeScene.timeSlots[i];
        if (localTime >= slot.startTime && localTime < slot.endTime) {
          currentSubtitle = slot.region.narrationBeat;
          const regProgress = (localTime - slot.startTime) / (slot.endTime - slot.startTime);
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
        } else if (localTime >= slot.travelStartTime && localTime < slot.travelEndTime) {
          currentSubtitle = slot.region.narrationBeat;
          const travelProg = (localTime - slot.travelStartTime) / (slot.travelEndTime - slot.travelStartTime);
          const fromReg = slot.region;
          const toReg = (i + 1 < activeScene.timeSlots.length) ? activeScene.timeSlots[i + 1].region : slot.region;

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

      // 씬의 마지막 슬롯 종료 후에는 전체 이미지 완전 유지
      const lastSlot = activeScene.timeSlots[activeScene.timeSlots.length - 1];
      if (localTime >= lastSlot.endTime) {
        marker.style.opacity = "0";
        ctx.drawImage(img, 0, 0, 1920, 1080);
      } else {
        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(img, 0, 0, 1920, 1080);
        marker.style.opacity = "1";
      }

      ctx.restore();

      marker.style.left = markerPos.x + "px";
      marker.style.top = markerPos.y + "px";
      subEl.innerText = currentSubtitle;
    };
  </script>
</body>
</html>
    `.trim();
  }

  /**
   * Puppeteer 프레임 캡처 및 마스터 MP4 생성
   */
  private async renderFramesToMasterMP4(
    htmlPath: string,
    masterAudioPath: string,
    outputVideoPath: string,
    framesOutputDir: string,
    totalDuration: number,
    scenes: FullRAGSceneTimeline[]
  ): Promise<void> {
    const fps = 30;
    const totalFrames = Math.ceil(totalDuration * fps);

    // 1초 간격 및 Transition 전/후 프레임 인덱스 목록
    const oneSecFrames = new Set<number>();
    for (let s = 0; s <= Math.floor(totalDuration); s++) {
      oneSecFrames.add(s * fps);
    }

    const transitionFrames = new Set<number>();
    scenes.forEach(sc => {
      const startF = Math.floor(sc.globalStartTime * fps);
      const endF = Math.floor(sc.globalEndTime * fps);
      transitionFrames.add(Math.max(0, startF - 5));
      transitionFrames.add(startF);
      transitionFrames.add(Math.min(totalFrames - 1, startF + 5));
      transitionFrames.add(Math.max(0, endF - 5));
      transitionFrames.add(endF);
    });

    const allFramesDir = path.join(framesOutputDir, "all_1sec_frames");
    const transFramesDir = path.join(framesOutputDir, "transition_frames");
    fs.mkdirSync(allFramesDir, { recursive: true });
    fs.mkdirSync(transFramesDir, { recursive: true });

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
      await page.waitForFunction(() => (window as any).__isReady === true, { timeout: 30000 });

      const ffmpegArgs = [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-r", String(fps),
        "-i", "pipe:0",
        "-i", masterAudioPath,
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", "veryfast",
        "-crf", "18",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        outputVideoPath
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
          (window as any).seekToGlobalTime(t);
        }, currentTime);

        const buffer = await page.screenshot({ type: "jpeg", quality: 92 });

        if (oneSecFrames.has(f)) {
          const sec = Math.floor(currentTime);
          const shotPath = path.join(allFramesDir, `frame_sec_${String(sec).padStart(3, "0")}.png`);
          fs.writeFileSync(shotPath, buffer);
        }

        if (transitionFrames.has(f)) {
          const shotPath = path.join(transFramesDir, `frame_trans_${String(f).padStart(5, "0")}.png`);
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
