import fs from "fs";
import path from "path";
import puppeteer, { Browser } from "puppeteer";
import { SemanticSceneGraph, SemanticEntity, EntityOperation } from "./scene-graph.js";
import { InkEngine } from "./ink-engine.js";

export class SceneGraphAnimator {
  private inkEngine: InkEngine;

  constructor() {
    this.inkEngine = new InkEngine();
  }

  /**
   * Full RAG Continuous Semantic Scene Graph 렌더링 (Strict Lifecycle & Zero Pre-render Pop)
   */
  public async renderFullRAGVideo(
    sceneGraph: SemanticSceneGraph,
    masterAudioPath: string,
    outputVideoPath: string,
    framesOutputDir: string,
    customDuration?: number
  ): Promise<string> {
    const outputDir = path.dirname(outputVideoPath);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(framesOutputDir, { recursive: true });

    const graphState = sceneGraph.getState();
    const totalDuration = customDuration || 40.83; // 실제 마스터 오디오 길이

    const entityPayloads: { [id: string]: any } = {};

    for (const [id, entity] of Object.entries(graphState.entities)) {
      const variantsData: { [variant: string]: any } = {};

      for (const [varName, variant] of Object.entries(entity.variants)) {
        const tempPngPath = path.join(outputDir, `temp_${id}_${varName}.png`);
        await this.renderSvgToPng(variant.svgContent, variant.width, variant.height, tempPngPath);
        const inkData = this.inkEngine.analyzeInk(tempPngPath);

        variantsData[varName] = {
          stateName: varName,
          label: variant.label,
          width: variant.width,
          height: variant.height,
          base64: `data:image/svg+xml;base64,${Buffer.from(variant.svgContent).toString("base64")}`,
          strokes: inkData.contourStrokes
        };

        if (fs.existsSync(tempPngPath)) fs.unlinkSync(tempPngPath);
      }

      entityPayloads[id] = {
        entityId: id,
        semanticRole: entity.semanticRole,
        persistence: entity.persistence,
        position: entity.position,
        scale: entity.scale,
        opacity: entity.opacity,
        zIndex: entity.zIndex,
        currentState: entity.currentState,
        variants: variantsData
      };
    }

    const htmlPath = path.join(outputDir, "player_full_scene_graph.html");
    const htmlContent = this.generateFullSceneGraphHTML(entityPayloads, graphState.operationsTimeline, totalDuration);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    await this.renderFramesToMP4(htmlPath, masterAudioPath, outputVideoPath, framesOutputDir, totalDuration);

    return outputVideoPath;
  }

  /**
   * HTML5 Canvas Full Entity Player 템플릿 (Strict State Machine)
   */
  private generateFullSceneGraphHTML(
    entities: { [id: string]: any },
    operations: EntityOperation[],
    totalDuration: number
  ): string {
    const entitiesJson = JSON.stringify(entities);
    const opsJson = JSON.stringify(operations);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>ExplainMotion V2.2 Full Continuous Scene Graph</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; font-family: 'Noto Sans KR', sans-serif; }
    #stage { position: relative; width: 1920px; height: 1080px; background: #FDFBF7; }
    #main-canvas { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; }

    #marker-tip {
      position: absolute;
      width: 64px;
      height: 64px;
      pointer-events: none;
      z-index: 1000;
      transform: translate(-10px, -45px);
      filter: drop-shadow(0 6px 14px rgba(0,0,0,0.30));
    }

    .subtitle-card {
      position: absolute;
      bottom: 28px;
      left: 180px;
      right: 180px;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(10px);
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

    <canvas id="main-canvas" width="1920" height="1080"></canvas>

    <svg id="marker-tip" viewBox="0 0 64 64">
      <path d="M 12 52 L 48 16 L 40 8 L 4 44 Z" fill="#2563EB" stroke="#1E293B" stroke-width="2.5" />
      <polygon points="4,44 12,52 0,64" fill="#1E293B" />
      <circle cx="2" cy="62" r="3.5" fill="#EA580C" />
    </svg>
  </div>

  <script>
    const entities = ${entitiesJson};
    const operations = ${opsJson};
    const canvas = document.getElementById("main-canvas");
    const ctx = canvas.getContext("2d");
    const marker = document.getElementById("marker-tip");
    const subEl = document.getElementById("subtitle-text");

    const loadedImages = {};
    let loadedCount = 0;
    let totalExpectedImages = 0;

    for (const [id, ent] of Object.entries(entities)) {
      loadedImages[id] = {};
      for (const [varName, vData] of Object.entries(ent.variants)) {
        totalExpectedImages++;
        const img = new Image();
        img.src = vData.base64;
        img.onload = () => {
          loadedCount++;
          if (loadedCount === totalExpectedImages) window.__isReady = true;
        };
        img.onerror = () => { window.__initError = "Failed to load: " + id + "_" + varName; };
        loadedImages[id][varName] = img;
      }
    }

    const entityCanvases = {};
    for (const [id, ent] of Object.entries(entities)) {
      entityCanvases[id] = {};
      for (const [varName, vData] of Object.entries(ent.variants)) {
        const offC = document.createElement("canvas");
        offC.width = vData.width;
        offC.height = vData.height;
        entityCanvases[id][varName] = {
          canvas: offC,
          ctx: offC.getContext("2d")
        };
      }
    }

    const subtitles = [
      { start: 0.0, end: 4.8, text: "인공지능에게 최신 전문 지식을 물어보면," },
      { start: 4.8, end: 10.3, text: "과거에 외워둔 한정된 기억에만 의존해 엉뚱한 대답(환각)을 내놓습니다." },
      { start: 10.3, end: 15.5, text: "RAG는 먼저 질문에 맞는 정답이 들어있는 최신 지식 문서를 찾아옵니다." },
      { start: 15.5, end: 20.8, text: "머리로만 풀지 않고 관련 책을 찾아보는 '오픈북 시험'과 같은 원리입니다." },
      { start: 20.8, end: 26.5, text: "찾아낸 신뢰할 수 있는 문서를 질문과 함께 묶어서 AI에게 건네주면," },
      { start: 26.5, end: 32.0, text: "AI는 상상하지 않고 건네받은 문서를 보며 정확하게 요약하고 답변합니다." },
      { start: 32.0, end: 36.5, text: "정리하자면, RAG는 검색하고(R), 근거를 더해(A), 답변을 생성하는(G) 기술입니다." },
      { start: 36.5, end: 40.83, text: "AI에게 믿을 수 있는 최신 오픈북 백과사전을 쥐어주는 셈입니다." }
    ];

    window.seekToTime = function(t) {
      ctx.clearRect(0, 0, 1920, 1080);

      for (const s of subtitles) {
        if (t >= s.start && t < s.end) {
          subEl.innerText = s.text;
          break;
        }
      }

      // 바닥 지평선
      ctx.save();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 8]);
      ctx.beginPath();
      ctx.moveTo(100, 800);
      ctx.quadraticCurveTo(960, 795, 1820, 800);
      ctx.stroke();
      ctx.restore();

      let markerPos = { x: 350, y: 560 };

      // ========================================================
      // 1. [user_01] (Left: X=350, Y=560)
      // Lifecycle: <0.2 HIDDEN | 0.2~3.0 DRAWING | 3.0~32.0 ACTIVE(q) | >=32.0 ACTIVE(s)
      // ========================================================
      if (t >= 0.2) {
        const uVariant = t >= 32.0 ? "satisfied" : "questioning";
        const uVData = entities["user_01"].variants[uVariant];
        const uObj = entityCanvases["user_01"][uVariant];

        uObj.ctx.clearRect(0, 0, uVData.width, uVData.height);
        uObj.ctx.save();
        uObj.ctx.lineCap = "round";
        uObj.ctx.lineJoin = "round";
        uObj.ctx.lineWidth = 36;
        uObj.ctx.strokeStyle = "#FFFFFF";

        if (t < 3.0) {
          const prog = (t - 0.2) / 2.8;
          const strokes = uVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              uObj.ctx.beginPath();
              uObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) uObj.ctx.lineTo(pts[p].x, pts[p].y);
              uObj.ctx.stroke();
              markerPos = { x: 350 - uVData.width/2 + pts[pts.length-1].x, y: 560 - uVData.height/2 + pts[pts.length-1].y };
            }
          }
          uObj.ctx.globalCompositeOperation = "source-in";
          uObj.ctx.drawImage(loadedImages["user_01"][uVariant], 0, 0);
        } else {
          uObj.ctx.drawImage(loadedImages["user_01"][uVariant], 0, 0);
        }
        uObj.ctx.restore();

        ctx.save();
        ctx.globalAlpha = 1.0;
        ctx.drawImage(uObj.canvas, 350 - uVData.width/2, 560 - uVData.height/2);
        ctx.restore();
      }

      // [question_bridge] (Scene 1: 3.2s ~ 10.3s)
      if (t >= 3.2 && t < 10.3) {
        const qVData = entities["question_bridge"].variants["active"];
        const qObj = entityCanvases["question_bridge"]["active"];
        qObj.ctx.clearRect(0, 0, qVData.width, qVData.height);
        qObj.ctx.drawImage(loadedImages["question_bridge"]["active"], 0, 0);
        ctx.drawImage(qObj.canvas, 880 - qVData.width/2, 480 - qVData.height/2);
      }

      // ========================================================
      // 2. [ai_01] (Right)
      // Lifecycle: <5.0 HIDDEN | 5.0~7.8 DRAWING(c) | 7.8~10.3 ACTIVE(c) | 10.3~20.8 DEEMPHASIZED(MOVE_ASIDE) | 20.8~27.0 HIDDEN(reading ready) | 27.0~30.5 DRAWING(r) | 30.5~32.0 ACTIVE(r) | >=32.0 ACTIVE(conf)
      // ========================================================
      if (t >= 5.0) {
        let aiVariant = "confused";
        let aiPos = { x: 1550, y: 560 };
        let aiOpacity = 1.0;
        let isDrawing = false;
        let drawStart = 5.0;
        let drawDur = 2.8;

        if (t >= 5.0 && t < 7.8) {
          aiVariant = "confused";
          isDrawing = true;
          drawStart = 5.0;
          drawDur = 2.8;
        } else if (t >= 7.8 && t < 10.3) {
          aiVariant = "confused";
        } else if (t >= 10.3 && t < 20.8) {
          // Scene 2: MOVE_ASIDE to X=1680, Y=560, opacity=0.25 (No Ghost Overlap with Library!)
          aiVariant = "confused";
          aiPos = { x: 1680, y: 560 };
          aiOpacity = 0.25;
        } else if (t >= 20.8 && t < 27.0) {
          // Scene 3 초기: 이전 변형 상태 유지하지 않고, 27.0s 드로잉 전까지 숨김(PRELOADED_HIDDEN)
          aiOpacity = 0.0;
        } else if (t >= 27.0 && t < 30.5) {
          aiVariant = "reading";
          isDrawing = true;
          drawStart = 27.0;
          drawDur = 3.5;
        } else if (t >= 30.5 && t < 32.0) {
          aiVariant = "reading";
        } else if (t >= 32.0) {
          aiVariant = "confident";
        }

        if (aiOpacity > 0.0) {
          const aiVData = entities["ai_01"].variants[aiVariant];
          const aiObj = entityCanvases["ai_01"][aiVariant];

          aiObj.ctx.clearRect(0, 0, aiVData.width, aiVData.height);
          aiObj.ctx.save();
          aiObj.ctx.lineCap = "round";
          aiObj.ctx.lineJoin = "round";
          aiObj.ctx.lineWidth = 36;
          aiObj.ctx.strokeStyle = "#FFFFFF";

          if (isDrawing) {
            const prog = (t - drawStart) / drawDur;
            const strokes = aiVData.strokes;
            const totalS = strokes.length;
            const curS = Math.floor(prog * totalS);
            for (let s = 0; s < curS; s++) {
              const pts = strokes[s].points;
              if (pts.length > 1) {
                aiObj.ctx.beginPath();
                aiObj.ctx.moveTo(pts[0].x, pts[0].y);
                for (let p = 1; p < pts.length; p++) aiObj.ctx.lineTo(pts[p].x, pts[p].y);
                aiObj.ctx.stroke();
                markerPos = { x: aiPos.x - aiVData.width/2 + pts[pts.length-1].x, y: aiPos.y - aiVData.height/2 + pts[pts.length-1].y };
              }
            }
            aiObj.ctx.globalCompositeOperation = "source-in";
            aiObj.ctx.drawImage(loadedImages["ai_01"][aiVariant], 0, 0);
          } else {
            aiObj.ctx.drawImage(loadedImages["ai_01"][aiVariant], 0, 0);
          }
          aiObj.ctx.restore();

          ctx.save();
          ctx.globalAlpha = aiOpacity;
          ctx.drawImage(aiObj.canvas, aiPos.x - aiVData.width/2, aiPos.y - aiVData.height/2);
          ctx.restore();
        }
      }

      // [temp_confusion_fx] (Scene 1: 8.0s ~ 10.3s)
      if (t >= 8.0 && t < 10.3) {
        const fxVData = entities["temp_confusion_fx"].variants["active"];
        const fxObj = entityCanvases["temp_confusion_fx"]["active"];
        fxObj.ctx.clearRect(0, 0, fxVData.width, fxVData.height);
        fxObj.ctx.drawImage(loadedImages["temp_confusion_fx"]["active"], 0, 0);
        ctx.drawImage(fxObj.canvas, 1550 - fxVData.width/2, 220 - fxVData.height/2);
      }

      // ========================================================
      // 3. [knowledge_library] (Center-Right: X=970, Y=420)
      // Lifecycle: <10.8 HIDDEN (STRICTLY NO PRE-RENDER POP!) | 10.8~16.5 DRAWING | >=16.5 ACTIVE
      // ========================================================
      if (t >= 10.8) {
        const libVData = entities["knowledge_library"].variants["active"];
        const libObj = entityCanvases["knowledge_library"]["active"];

        libObj.ctx.clearRect(0, 0, libVData.width, libVData.height);
        libObj.ctx.save();
        libObj.ctx.lineCap = "round";
        libObj.ctx.lineJoin = "round";
        libObj.ctx.lineWidth = 40;
        libObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 10.8 && t < 16.5) {
          const prog = (t - 10.8) / 5.7;
          const strokes = libVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              libObj.ctx.beginPath();
              libObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) libObj.ctx.lineTo(pts[p].x, pts[p].y);
              libObj.ctx.stroke();
              markerPos = { x: 970 - libVData.width/2 + pts[pts.length-1].x, y: 420 - libVData.height/2 + pts[pts.length-1].y };
            }
          }
          libObj.ctx.globalCompositeOperation = "source-in";
          libObj.ctx.drawImage(loadedImages["knowledge_library"]["active"], 0, 0);
        } else {
          libObj.ctx.drawImage(loadedImages["knowledge_library"]["active"], 0, 0);
        }
        libObj.ctx.restore();

        ctx.save();
        ctx.globalAlpha = t >= 32.0 ? 0.95 : 1.0;
        ctx.drawImage(libObj.canvas, 970 - libVData.width/2, 420 - libVData.height/2);
        ctx.restore();
      }

      // ========================================================
      // 4. [document_tray_01] (Center-Bottom: X=860, Y=700)
      // Lifecycle: <21.2 HIDDEN (STRICTLY NO PRE-RENDER POP!) | 21.2~24.8 DRAWING | >=24.8 ACTIVE
      // ========================================================
      if (t >= 21.2) {
        const docVData = entities["document_tray_01"].variants["active"];
        const docObj = entityCanvases["document_tray_01"]["active"];

        docObj.ctx.clearRect(0, 0, docVData.width, docVData.height);
        docObj.ctx.save();
        docObj.ctx.lineCap = "round";
        docObj.ctx.lineJoin = "round";
        docObj.ctx.lineWidth = 36;
        docObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 21.2 && t < 24.8) {
          const prog = (t - 21.2) / 3.6;
          const strokes = docVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              docObj.ctx.beginPath();
              docObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) docObj.ctx.lineTo(pts[p].x, pts[p].y);
              docObj.ctx.stroke();
              markerPos = { x: 860 - docVData.width/2 + pts[pts.length-1].x, y: 700 - docVData.height/2 + pts[pts.length-1].y };
            }
          }
          docObj.ctx.globalCompositeOperation = "source-in";
          docObj.ctx.drawImage(loadedImages["document_tray_01"]["active"], 0, 0);
        } else {
          docObj.ctx.drawImage(loadedImages["document_tray_01"]["active"], 0, 0);
        }
        docObj.ctx.restore();

        ctx.drawImage(docObj.canvas, 860 - docVData.width/2, 700 - docVData.height/2);
      }

      // [delivery_arrow] (Scene 3: 25.0s ~ 32.0s)
      if (t >= 25.0 && t < 32.0) {
        const arrVData = entities["delivery_arrow"].variants["active"];
        const arrObj = entityCanvases["delivery_arrow"]["active"];
        arrObj.ctx.clearRect(0, 0, arrVData.width, arrVData.height);
        arrObj.ctx.drawImage(loadedImages["delivery_arrow"]["active"], 0, 0);
        ctx.drawImage(arrObj.canvas, 1180 - arrVData.width/2, 620 - arrVData.height/2);
      }

      // ========================================================
      // 5. [golden_anchor_01] (Top-Right: X=1650, Y=280)
      // Lifecycle: <38.2 HIDDEN (STRICTLY NO PRE-RENDER POP!) | 38.2~40.4 DRAWING | >=40.4 ACTIVE
      // ========================================================
      if (t >= 38.2) {
        const goldVData = entities["golden_anchor_01"].variants["active"];
        const goldObj = entityCanvases["golden_anchor_01"]["active"];

        goldObj.ctx.clearRect(0, 0, goldVData.width, goldVData.height);
        goldObj.ctx.save();
        goldObj.ctx.lineCap = "round";
        goldObj.ctx.lineJoin = "round";
        goldObj.ctx.lineWidth = 36;
        goldObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 38.2 && t < 40.4) {
          const prog = (t - 38.2) / 2.2;
          const strokes = goldVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              goldObj.ctx.beginPath();
              goldObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) goldObj.ctx.lineTo(pts[p].x, pts[p].y);
              goldObj.ctx.stroke();
              markerPos = { x: 1650 - goldVData.width/2 + pts[pts.length-1].x, y: 280 - goldVData.height/2 + pts[pts.length-1].y };
            }
          }
          goldObj.ctx.globalCompositeOperation = "source-in";
          goldObj.ctx.drawImage(loadedImages["golden_anchor_01"]["active"], 0, 0);
        } else {
          goldObj.ctx.drawImage(loadedImages["golden_anchor_01"]["active"], 0, 0);
        }
        goldObj.ctx.restore();

        ctx.drawImage(goldObj.canvas, 1650 - goldVData.width/2, 280 - goldVData.height/2);
      }

      if (t >= 40.5) {
        marker.style.opacity = "0";
      } else {
        marker.style.opacity = "1";
        marker.style.left = markerPos.x + "px";
        marker.style.top = markerPos.y + "px";
      }
    };
  </script>
</body>
</html>
    `.trim();
  }

  private async renderSvgToPng(svg: string, width: number, height: number, outPng: string): Promise<void> {
    const html = `<!DOCTYPE html>
<html>
<head><style>* { margin: 0; padding: 0; } body, html { width: ${width}px; height: ${height}px; background: transparent; }</style></head>
<body>${svg}</body>
</html>`;

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", `--window-size=${width},${height}`]
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.setContent(html, { waitUntil: "load" });
      await page.screenshot({ path: outPng, type: "png", omitBackground: true });
    } finally {
      await browser.close();
    }
  }

  private async renderFramesToMP4(
    htmlPath: string,
    audioPath: string,
    outputPath: string,
    framesOutputDir: string,
    duration: number
  ): Promise<void> {
    const fps = 30;
    const totalFrames = Math.ceil(duration * fps);

    const allFramesDir = path.join(framesOutputDir, "all_1sec_frames");
    const transFramesDir = path.join(framesOutputDir, "transition_frames");
    fs.mkdirSync(allFramesDir, { recursive: true });
    fs.mkdirSync(transFramesDir, { recursive: true });

    const oneSecFrames = new Set<number>();
    for (let s = 0; s <= Math.floor(duration); s++) oneSecFrames.add(s * fps);

    const transitionPoints = [10.3, 10.7, 11.2, 20.8, 21.2, 22.0, 32.0];
    const transFrames = new Set<number>();
    transitionPoints.forEach(tp => {
      const f = Math.floor(tp * fps);
      for (let df = -6; df <= 6; df++) {
        const target = f + df;
        if (target >= 0 && target < totalFrames) transFrames.add(target);
      }
    });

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
      ffmpeg.stderr.on("data", chunk => { ffmpegErr += chunk.toString(); });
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

        if (oneSecFrames.has(f)) {
          const sec = Math.floor(currentTime);
          const shotPath = path.join(allFramesDir, `frame_sec_${String(sec).padStart(3, "0")}.png`);
          fs.writeFileSync(shotPath, buffer);
        }

        if (transFrames.has(f)) {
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

      if (!ffmpeg.stdin.destroyed) ffmpeg.stdin.end();
      await ffmpegPromise;
    } finally {
      await browser.close();
    }
  }
}
