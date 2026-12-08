import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import puppeteer from "puppeteer";
import { DNSSceneGraph } from "./dns-scene-graph.js";
import { InkEngine } from "./ink-engine.js";

export class DNSSceneGraphAnimator {
  private inkEngine = new InkEngine();

  public async renderFullDNSVideo(
    dnsGraph: DNSSceneGraph,
    audioPath: string,
    outputMp4Path: string,
    framesOutputDir: string,
    customDuration?: number
  ): Promise<void> {
    const outputDir = path.dirname(outputMp4Path);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.mkdirSync(framesOutputDir, { recursive: true });

    const graphState = dnsGraph.getState();
    const totalDuration = customDuration || 41.5;

    const entityPayloads: { [id: string]: any } = {};

    for (const [id, entityObj] of Object.entries(graphState.entities)) {
      const entity = entityObj as any;
      const variantsData: { [variant: string]: any } = {};

      for (const [varName, variantObj] of Object.entries(entity.variants)) {
        const variant = variantObj as any;
        const tempPngPath = path.join(outputDir, `temp_dns_${id}_${varName}.png`);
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
        initialVariant: entity.currentState,
        bounds: entity.bounds,
        variants: variantsData
      };
    }

    const htmlContent = this.generateAnimatorHtml(entityPayloads, totalDuration);
    const htmlPath = path.join(outputDir, "dns_canvas_composition.html");
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", "--window-size=1920,1080"]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto(`file://${htmlPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle0" });

    const fps = 30;
    const totalFrames = Math.ceil(totalDuration * fps);
    console.log(`  🎬 [DNS Animator] 총 ${totalFrames}프레임 (${totalDuration}초, 30fps) 렌더링 중...`);

    const allFramesDir = path.join(framesOutputDir, "all_1sec_frames");
    const transFramesDir = path.join(framesOutputDir, "transition_frames");
    fs.mkdirSync(allFramesDir, { recursive: true });
    fs.mkdirSync(transFramesDir, { recursive: true });

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      const t = frameIdx / fps;
      await page.evaluate((currentTime) => {
        (window as any).seekToTime(currentTime);
      }, t);

      const framePng = path.join(framesOutputDir, `frame_${String(frameIdx).padStart(5, "0")}.png`);
      await page.screenshot({ path: framePng, type: "png" });

      if (frameIdx % fps === 0) {
        const sec = frameIdx / fps;
        fs.copyFileSync(framePng, path.join(allFramesDir, `frame_sec_${String(sec).padStart(3, "0")}.png`));
      }

      // 씬 전환 프레임 캡처 (Scene 1->2: 10s, 2->3: 20.5s, 3->4: 30.5s)
      if (
        (t >= 9.8 && t <= 10.3) ||
        (t >= 20.3 && t <= 20.8) ||
        (t >= 30.3 && t <= 30.8)
      ) {
        fs.copyFileSync(framePng, path.join(transFramesDir, `trans_frame_${String(frameIdx).padStart(5, "0")}.png`));
      }
    }

    await browser.close();

    // ffmpeg MP4 인코딩 및 오디오 클램핑/합성
    console.log("  🎙️ [FFmpeg] 비디오 인코딩 및 마스터 오디오 합성 중...");
    const framesPattern = path.join(framesOutputDir, "frame_%05d.png").replace(/\\/g, "/");

    let audioArg = "";
    if (fs.existsSync(audioPath)) {
      audioArg = `-i "${audioPath}" -c:a aac -b:a 192k -t ${totalDuration}`;
    }

    execSync(
      `ffmpeg -y -r 30 -i "${framesPattern}" ${audioArg} -c:v libx264 -pix_fmt yuv420p -preset medium -crf 18 -t ${totalDuration} "${outputMp4Path}"`,
      { stdio: "pipe" }
    );

    // 임시 프레임 정리 (1초 프레임 및 전환 프레임 보존)
    const rawFrames = fs.readdirSync(framesOutputDir).filter(f => f.startsWith("frame_") && f.endsWith(".png"));
    for (const f of rawFrames) {
      fs.unlinkSync(path.join(framesOutputDir, f));
    }
  }

  private generateAnimatorHtml(entitiesPayload: any, totalDuration: number): string {
    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>ExplainMotion V2.2 DNS Continuous Canvas</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; font-family: 'Noto Sans KR', sans-serif; }
    #canvas-container { position: relative; width: 1920px; height: 1080px; }
    #main-canvas { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; }
    #marker-cursor {
      position: absolute;
      width: 44px;
      height: 44px;
      pointer-events: none;
      transform: translate(-50%, -50%);
      transition: opacity 0.1s ease;
      z-index: 1000;
    }
    #master-header {
      position: absolute;
      top: 36px;
      left: 60px;
      display: flex;
      align-items: center;
      gap: 16px;
      z-index: 500;
    }
    .topic-badge {
      background: #1E293B;
      color: #FFFFFF;
      font-size: 20px;
      font-weight: 800;
      padding: 8px 18px;
      border-radius: 24px;
      letter-spacing: 0.5px;
    }
    .scene-title {
      font-size: 32px;
      font-weight: 900;
      color: #1E293B;
      letter-spacing: -0.5px;
    }
    #subtitle-bar {
      position: absolute;
      bottom: 36px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.92);
      color: #FFFFFF;
      font-size: 26px;
      font-weight: 700;
      padding: 14px 36px;
      border-radius: 36px;
      max-width: 1400px;
      text-align: center;
      box-shadow: 0 8px 24px rgba(0,0,0,0.12);
      z-index: 500;
    }
  </style>
</head>
<body>
  <div id="canvas-container">
    <canvas id="main-canvas" width="1920" height="1080"></canvas>
    <div id="master-header">
      <span class="topic-badge">DNS 시스템 원리</span>
      <span id="scene-title" class="scene-title">인터넷 주소창에 google.com을 입력했을 때</span>
    </div>
    <div id="subtitle-bar">자막 로딩 중...</div>
    <svg id="marker-cursor" viewBox="0 0 48 48">
      <path d="M 12 36 L 36 12 L 42 18 L 18 42 Z" fill="#2563EB" stroke="#1E293B" stroke-width="2.5" />
      <polygon points="12,36 8,44 16,40" fill="#EA580C" />
      <circle cx="8" cy="44" r="3" fill="#1E293B" />
    </svg>
  </div>

  <script>
    const entities = ${JSON.stringify(entitiesPayload)};
    const mainCanvas = document.getElementById("main-canvas");
    const ctx = mainCanvas.getContext("2d");
    const sceneTitle = document.getElementById("scene-title");
    const subtitleBar = document.getElementById("subtitle-bar");
    const marker = document.getElementById("marker-cursor");

    const loadedImages = {};
    const entityCanvases = {};

    for (const [id, ent] of Object.entries(entities)) {
      loadedImages[id] = {};
      entityCanvases[id] = {};
      for (const [vName, vData] of Object.entries(ent.variants)) {
        const img = new Image();
        img.src = vData.base64;
        loadedImages[id][vName] = img;

        const offCanvas = document.createElement("canvas");
        offCanvas.width = vData.width;
        offCanvas.height = vData.height;
        entityCanvases[id][vName] = { canvas: offCanvas, ctx: offCanvas.getContext("2d") };
      }
    }

    const subtitles = [
      { start: 0.0, end: 5.0, text: "인터넷 주소창에 google.com을 입력하면 컴퓨터는 어떻게 찾아갈까요?", title: "인터넷 주소창에 google.com을 입력했을 때" },
      { start: 5.0, end: 10.0, text: "인터넷에서 실제 목적지와 통신하려면 IP 주소가 필요합니다.", title: "인터넷 주소창에 google.com을 입력했을 때" },
      { start: 10.0, end: 15.5, text: "이때 등장하는 것이 바로 DNS입니다.", title: "인터넷의 거대한 주소록, DNS" },
      { start: 15.5, end: 20.5, text: "DNS는 사람이 쓰는 도메인 이름에 대응하는 IP 주소를 찾아주는 인터넷 주소록입니다.", title: "인터넷의 거대한 주소록, DNS" },
      { start: 20.5, end: 25.5, text: "브라우저가 주소를 물으면, DNS는 신속하게 주소록을 확인해 정확한 IP 주소를 찾아 건네줍니다.", title: "주소록 확인과 IP 주소 반환" },
      { start: 25.5, end: 30.5, text: "복잡한 인터넷 경로 속에서 목적지 IP 좌표가 확정됩니다.", title: "주소록 확인과 IP 주소 반환" },
      { start: 30.5, end: 36.0, text: "정확한 IP 주소를 건네받은 브라우저는 마침내 목적지 웹 서버에 안전하게 접속합니다.", title: "목적지 웹 서버 연결과 완결 멘탈 모델" },
      { start: 36.0, end: 41.5, text: "복잡한 인터넷 세상의 든든한 내비게이션, 이것이 바로 DNS입니다.", title: "목적지 웹 서버 연결과 완결 멘탈 모델" }
    ];

    window.seekToTime = function(t) {
      ctx.fillStyle = "#FDFBF7";
      ctx.fillRect(0, 0, 1920, 1080);

      // 바닥 지평선 (Whiteboard Ground Horizon Line)
      ctx.save();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 8]);
      ctx.beginPath();
      ctx.moveTo(100, 820);
      ctx.quadraticCurveTo(960, 815, 1820, 820);
      ctx.stroke();
      ctx.restore();

      let currentSub = subtitles.find(s => t >= s.start && t < s.end);
      if (!currentSub && t >= subtitles[subtitles.length - 1].end) currentSub = subtitles[subtitles.length - 1];

      if (currentSub) {
        subtitleBar.innerText = currentSub.text;
        sceneTitle.innerText = currentSub.title;
      }

      let markerPos = { x: -100, y: -100 };

      // ========================================================
      // 1. [user_browser] (Left: X=350, Y=520)
      // Lifecycle: <0.2 HIDDEN | 0.2~3.2 DRAWING | >=3.2 ACTIVE | >=35.8 TRANSFORM connected
      // ========================================================
      if (t >= 0.2) {
        const browserVariant = t >= 35.8 ? "connected" : "questioning";
        const bVData = entities["user_browser"].variants[browserVariant];
        const bObj = entityCanvases["user_browser"][browserVariant];

        bObj.ctx.clearRect(0, 0, bVData.width, bVData.height);
        bObj.ctx.save();
        bObj.ctx.lineCap = "round";
        bObj.ctx.lineJoin = "round";
        bObj.ctx.lineWidth = 36;
        bObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 0.2 && t < 3.2) {
          const prog = (t - 0.2) / 3.0;
          const strokes = bVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              bObj.ctx.beginPath();
              bObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) bObj.ctx.lineTo(pts[p].x, pts[p].y);
              bObj.ctx.stroke();
              markerPos = { x: 350 - bVData.width/2 + pts[pts.length-1].x, y: 520 - bVData.height/2 + pts[pts.length-1].y };
            }
          }
          bObj.ctx.globalCompositeOperation = "source-in";
          bObj.ctx.drawImage(loadedImages["user_browser"][browserVariant], 0, 0);
        } else {
          bObj.ctx.drawImage(loadedImages["user_browser"][browserVariant], 0, 0);
        }
        bObj.ctx.restore();

        ctx.save();
        ctx.globalAlpha = (t >= 10.0 && t < 30.5) ? 0.85 : 1.0;
        ctx.drawImage(bObj.canvas, 350 - bVData.width/2, 520 - bVData.height/2);
        ctx.restore();
      }

      // [temp_confusion_fx] (Scene 1: 6.0s ~ 9.8s)
      if (t >= 6.0 && t < 9.8) {
        const fxVData = entities["temp_confusion_fx"].variants["active"];
        const fxObj = entityCanvases["temp_confusion_fx"]["active"];
        fxObj.ctx.clearRect(0, 0, fxVData.width, fxVData.height);
        fxObj.ctx.drawImage(loadedImages["temp_confusion_fx"]["active"], 0, 0);
        ctx.drawImage(fxObj.canvas, 700 - fxVData.width/2, 320 - fxVData.height/2);
      }

      // ========================================================
      // 2. [dns_phonebook] (Center: X=960, Y=400)
      // Lifecycle: <10.5 HIDDEN | 10.5~15.8 DRAWING | >=15.8 ACTIVE
      // ========================================================
      if (t >= 10.5) {
        const pbVData = entities["dns_phonebook"].variants["active"];
        const pbObj = entityCanvases["dns_phonebook"]["active"];

        pbObj.ctx.clearRect(0, 0, pbVData.width, pbVData.height);
        pbObj.ctx.save();
        pbObj.ctx.lineCap = "round";
        pbObj.ctx.lineJoin = "round";
        pbObj.ctx.lineWidth = 38;
        pbObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 10.5 && t < 15.8) {
          const prog = (t - 10.5) / 5.3;
          const strokes = pbVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              pbObj.ctx.beginPath();
              pbObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) pbObj.ctx.lineTo(pts[p].x, pts[p].y);
              pbObj.ctx.stroke();
              markerPos = { x: 960 - pbVData.width/2 + pts[pts.length-1].x, y: 400 - pbVData.height/2 + pts[pts.length-1].y };
            }
          }
          pbObj.ctx.globalCompositeOperation = "source-in";
          pbObj.ctx.drawImage(loadedImages["dns_phonebook"]["active"], 0, 0);
        } else {
          pbObj.ctx.drawImage(loadedImages["dns_phonebook"]["active"], 0, 0);
        }
        pbObj.ctx.restore();

        ctx.save();
        ctx.globalAlpha = t >= 30.5 ? 0.9 : 1.0;
        ctx.drawImage(pbObj.canvas, 960 - pbVData.width/2, 400 - pbVData.height/2);
        ctx.restore();
      }

      // ========================================================
      // 3. [ip_route_sign] (Center-Bottom: X=960, Y=740)
      // Lifecycle: <21.0 HIDDEN | 21.0~24.5 DRAWING | >=24.5 ACTIVE
      // ========================================================
      if (t >= 21.0) {
        const ipVData = entities["ip_route_sign"].variants["active"];
        const ipObj = entityCanvases["ip_route_sign"]["active"];

        ipObj.ctx.clearRect(0, 0, ipVData.width, ipVData.height);
        ipObj.ctx.save();
        ipObj.ctx.lineCap = "round";
        ipObj.ctx.lineJoin = "round";
        ipObj.ctx.lineWidth = 36;
        ipObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 21.0 && t < 24.5) {
          const prog = (t - 21.0) / 3.5;
          const strokes = ipVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              ipObj.ctx.beginPath();
              ipObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) ipObj.ctx.lineTo(pts[p].x, pts[p].y);
              ipObj.ctx.stroke();
              markerPos = { x: 960 - ipVData.width/2 + pts[pts.length-1].x, y: 740 - ipVData.height/2 + pts[pts.length-1].y };
            }
          }
          ipObj.ctx.globalCompositeOperation = "source-in";
          ipObj.ctx.drawImage(loadedImages["ip_route_sign"]["active"], 0, 0);
        } else {
          ipObj.ctx.drawImage(loadedImages["ip_route_sign"]["active"], 0, 0);
        }
        ipObj.ctx.restore();

        ctx.drawImage(ipObj.canvas, 960 - ipVData.width/2, 740 - ipVData.height/2);
      }

      // ========================================================
      // 4. [target_web_server] (Right: X=1580, Y=420)
      // Lifecycle: <31.0 HIDDEN | 31.0~35.5 DRAWING | >=35.5 ACTIVE
      // ========================================================
      if (t >= 31.0) {
        const srvVData = entities["target_web_server"].variants["active"];
        const srvObj = entityCanvases["target_web_server"]["active"];

        srvObj.ctx.clearRect(0, 0, srvVData.width, srvVData.height);
        srvObj.ctx.save();
        srvObj.ctx.lineCap = "round";
        srvObj.ctx.lineJoin = "round";
        srvObj.ctx.lineWidth = 36;
        srvObj.ctx.strokeStyle = "#FFFFFF";

        if (t >= 31.0 && t < 35.5) {
          const prog = (t - 31.0) / 4.5;
          const strokes = srvVData.strokes;
          const totalS = strokes.length;
          const curS = Math.floor(prog * totalS);
          for (let s = 0; s < curS; s++) {
            const pts = strokes[s].points;
            if (pts.length > 1) {
              srvObj.ctx.beginPath();
              srvObj.ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++) srvObj.ctx.lineTo(pts[p].x, pts[p].y);
              srvObj.ctx.stroke();
              markerPos = { x: 1580 - srvVData.width/2 + pts[pts.length-1].x, y: 420 - srvVData.height/2 + pts[pts.length-1].y };
            }
          }
          srvObj.ctx.globalCompositeOperation = "source-in";
          srvObj.ctx.drawImage(loadedImages["target_web_server"]["active"], 0, 0);
        } else {
          srvObj.ctx.drawImage(loadedImages["target_web_server"]["active"], 0, 0);
        }
        srvObj.ctx.restore();

        ctx.drawImage(srvObj.canvas, 1580 - srvVData.width/2, 420 - srvVData.height/2);
      }

      // ========================================================
      // 5. Scene 4 Recap: 4대 Core Entity 순차 Journey Connect & Highlight (36.0s ~ 41.5s)
      // ========================================================
      if (t >= 36.0) {
        ctx.save();
        ctx.strokeStyle = "#2563EB";
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);

        // Step 1: 브라우저 -> DNS 주소록 (36.0s ~ 37.5s)
        if (t >= 36.0) {
          ctx.beginPath();
          ctx.moveTo(560, 480);
          ctx.quadraticCurveTo(760, 380, 680, 400);
          ctx.stroke();
        }

        // Step 2: DNS 주소록 -> IP 표지판 (37.5s ~ 39.0s)
        if (t >= 37.5) {
          ctx.beginPath();
          ctx.moveTo(960, 630);
          ctx.lineTo(960, 680);
          ctx.stroke();
        }

        // Step 3: IP 표지판 -> 목적지 웹 서버 (39.0s ~ 41.5s)
        if (t >= 39.0) {
          ctx.beginPath();
          ctx.moveTo(1200, 740);
          ctx.quadraticCurveTo(1400, 700, 1420, 540);
          ctx.stroke();
        }
        ctx.restore();

        // 펜촉으로 Journey 연결 경로 가리키기
        if (t >= 36.0 && t < 37.5) {
          const prog = (t - 36.0) / 1.5;
          markerPos = { x: 560 + prog * 150, y: 480 - prog * 80 };
        } else if (t >= 37.5 && t < 39.0) {
          const prog = (t - 37.5) / 1.5;
          markerPos = { x: 960, y: 630 + prog * 50 };
        } else if (t >= 39.0 && t < 40.8) {
          const prog = (t - 39.0) / 1.8;
          markerPos = { x: 1200 + prog * 220, y: 740 - prog * 200 };
        }
      }

      if (t >= 40.8) {
        marker.style.opacity = "0";
      } else {
        marker.style.opacity = "1";
        marker.style.left = markerPos.x + "px";
        marker.style.top = markerPos.y + "px";
      }
    };
  </script>
</body>
</html>`;
  }

  private async renderSvgToPng(svg: string, width: number, height: number, outPng: string): Promise<void> {
    const html = `<!DOCTYPE html><html><head><style>* { margin: 0; padding: 0; } body, html { width: ${width}px; height: ${height}px; background: transparent; }</style></head><body>${svg}</body></html>`;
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
}
