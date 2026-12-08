import fs from "fs";
import path from "path";
import { HybridIllustrationPlan } from "../types/schema.js";
import { AudioTimingPlan } from "../audio/tts.js";
import { PuppeteerRenderer } from "../renderer/puppeteer-renderer.js";

export class WhiteboardAnimationRenderer {
  private renderer: PuppeteerRenderer;

  constructor() {
    this.renderer = new PuppeteerRenderer();
  }

  /**
   * srt-whiteboard-animation 스타일의 하이브리드 비디오 생성
   */
  public async renderHybridVideo(
    plan: HybridIllustrationPlan,
    timingPlan: AudioTimingPlan,
    audioPath: string,
    subtitlesSRT: string,
    outputDir: string,
    outputVideoPath: string
  ): Promise<string> {
    // 1. 하이브리드 화이트보드 HTML5 컴포지션 생성 (Base64 인라인 임베딩)
    const htmlPath = path.join(outputDir, "index_hybrid.html");
    const htmlContent = this.generateHybridHTML(plan, timingPlan, subtitlesSRT, outputDir);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    const snapshotsDir = path.join(outputDir, "snapshots");

    // 2. Puppeteer 고속 MJPEG 렌더러로 MP4 렌더링
    await this.renderer.renderToMP4(
      htmlPath,
      timingPlan,
      outputVideoPath,
      snapshotsDir,
      {
        fps: 30,
        onProgress: (pct, cur, tot) => {
          process.stdout.write(`\r  > Hybrid 렌더링 진행률: ${pct}% (${cur}/${tot} 프레임)`);
        }
      }
    );

    return outputVideoPath;
  }

  /**
   * srt-whiteboard-animation HTML5 템플릿 생성 (GSAP autoAlpha 완전 결정론적 타임라인)
   */
  private generateHybridHTML(
    plan: HybridIllustrationPlan,
    timingPlan: AudioTimingPlan,
    subtitlesSRT: string,
    outputDir: string
  ): string {
    // 각 씬의 이미지를 Base64 Data URI로 변환하여 브라우저 로딩 실패 원천 차단
    const enrichedScenes = plan.scenes.map(sc => {
      const imgPath = sc.imagePath || path.join(outputDir, "scene_images", `scene_${String(sc.sceneIndex).padStart(2, "0")}.png`);
      if (!fs.existsSync(imgPath)) {
        throw new Error(`[WhiteboardAnimator] 씬 이미지 파일 누락: ${imgPath}`);
      }
      const imgBuffer = fs.readFileSync(imgPath);
      const base64Data = imgBuffer.toString("base64");
      const dataUri = `data:image/png;base64,${base64Data}`;

      return {
        ...sc,
        dataUri
      };
    });

    const scenesJson = JSON.stringify(enrichedScenes);
    const timingJson = JSON.stringify(timingPlan);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>ExplainMotion V2 Hybrid Whiteboard</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@600;800;900&display=swap" rel="stylesheet">
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
    }

    body, html {
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background-color: #FDFBF7;
      font-family: 'Gaegu', 'Nanum Pen Script', 'Noto Sans KR', sans-serif;
    }

    #stage {
      position: relative;
      width: 1920px;
      height: 1080px;
      background: #FDFBF7;
      overflow: hidden;
    }

    /* 종이 질감 그리드 배경 */
    .grid-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      background-image: 
        linear-gradient(to right, rgba(0, 0, 0, 0.035) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0, 0, 0, 0.035) 1px, transparent 1px);
      background-size: 40px 40px;
      pointer-events: none;
      z-index: 10;
    }

    /* 장면 일러스트 캔버스 레이어 */
    .scene-canvas-container {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      opacity: 0;
      visibility: hidden;
      z-index: 20;
    }

    .scene-image {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      object-fit: contain;
      clip-path: inset(0 100% 0 0); /* Progressive Drawing Reveal */
    }

    /* 펜/손그림 마커 포인터 커서 */
    #drawing-marker-tip {
      position: absolute;
      width: 64px;
      height: 64px;
      pointer-events: none;
      z-index: 1000;
      opacity: 0;
      transform: translate(-10px, -45px);
      filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.28));
    }

    /* 하단 자막 바 (srt-whiteboard-animation 동기화) */
    .subtitle-card {
      position: absolute;
      bottom: 24px;
      left: 180px;
      right: 180px;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(10px);
      border: 3px solid #1E293B;
      border-radius: 18px;
      padding: 14px 40px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.08);
      z-index: 2000;
      text-align: center;
    }

    .subtitle-text {
      font-size: 30px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1.35;
      word-break: keep-all;
    }
  </style>
</head>
<body>
  <div id="stage">
    <div class="grid-overlay"></div>

    <!-- 각 장면 캔버스 컨테이너 -->
    <div id="scenes-wrapper"></div>

    <!-- 손그림 펜촉 마커 -->
    <svg id="drawing-marker-tip" viewBox="0 0 64 64">
      <path d="M 12 52 L 48 16 L 40 8 L 4 44 Z" fill="#2563EB" stroke="#1E293B" stroke-width="2.5" />
      <polygon points="4,44 12,52 0,64" fill="#1E293B" />
      <circle cx="2" cy="62" r="3.5" fill="#EA580C" />
    </svg>

    <!-- 하단 동기화 자막 -->
    <div class="subtitle-card">
      <div id="subtitle-content" class="subtitle-text">ExplainMotion V2 Hybrid Whiteboard</div>
    </div>
  </div>

  <script>
    const scenesData = ${scenesJson};
    const timingData = ${timingJson};
    const wrapper = document.getElementById("scenes-wrapper");
    const marker = document.getElementById("drawing-marker-tip");
    const subElem = document.getElementById("subtitle-content");

    // 1. 장면 DOM 엘리먼트 생성 (Base64 Data URI)
    scenesData.forEach((sc, idx) => {
      const sceneDiv = document.createElement("div");
      sceneDiv.id = "scene-layer-" + sc.sceneIndex;
      sceneDiv.className = "scene-canvas-container";

      const img = document.createElement("img");
      img.id = "scene-img-" + sc.sceneIndex;
      img.className = "scene-image";
      img.src = sc.dataUri;

      sceneDiv.appendChild(img);
      wrapper.appendChild(sceneDiv);
    });

    // 2. 마스터 GSAP 타임라인 구성 (autoAlpha 기반 양방향 Seek 지원)
    const masterTL = gsap.timeline({ paused: true });

    // 초기 상태: 모든 씬 숨김
    scenesData.forEach(sc => {
      masterTL.set("#scene-layer-" + sc.sceneIndex, { autoAlpha: 0, zIndex: 10 }, 0);
    });

    timingData.scenes.forEach((scTiming, idx) => {
      const scData = scenesData[idx];
      const layerId = "#scene-layer-" + scData.sceneIndex;
      const imgId = "#scene-img-" + scData.sceneIndex;
      const startTime = scTiming.startTime;
      const duration = scTiming.duration;
      const drawDuration = Math.min(duration * 0.70, 5.5);

      // 씬 시작 시점에 해당 씬을 100% 노출
      masterTL.set(layerId, { autoAlpha: 1, zIndex: 100 }, startTime);
      masterTL.set(marker, { autoAlpha: 1 }, startTime);

      // 점진적 스케치 리빌 애니메이션 (좌 -> 우)
      masterTL.fromTo(imgId, 
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: drawDuration, ease: "power1.inOut" },
        startTime
      );

      // 마커 팁 위치 이동 (드로잉 리드)
      masterTL.fromTo(marker,
        { left: 140, top: 360 },
        { left: 1760, top: 640, duration: drawDuration, ease: "power1.inOut" },
        startTime
      );

      // 드로잉 완료 후 마커 페이드아웃
      masterTL.to(marker, { autoAlpha: 0, duration: 0.25 }, startTime + drawDuration);

      // 씬 종료 직전 다음 씬으로 전환 준비 (마지막 씬이 아닌 경우 숨김)
      if (idx < timingData.scenes.length - 1) {
        const nextStart = timingData.scenes[idx + 1].startTime;
        masterTL.set(layerId, { autoAlpha: 0, zIndex: 10 }, nextStart);
      }
    });

    // 전역 렌더링 컨트롤러 (Puppeteer 프레임 캡처용)
    window.seekToTime = function(timeSeconds) {
      masterTL.seek(timeSeconds);

      // 자막 실시간 텍스트 동기화
      const activeScene = timingData.scenes.find(s => timeSeconds >= s.startTime && timeSeconds < (s.startTime + s.duration)) || timingData.scenes[timingData.scenes.length - 1];
      if (activeScene && subElem) {
        subElem.innerText = activeScene.narration;
      }
    };

    window.__seekTo = function(timeSeconds) {
      window.seekToTime(timeSeconds);
    };

    window.__getDuration = function() {
      return timingData.totalDuration;
    };

    // 이미지 및 폰트 디코딩 전수 완료 대기
    async function initReadiness() {
      const imgs = Array.from(document.querySelectorAll(".scene-image"));
      await Promise.all(imgs.map(img => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return img.decode().catch(err => {
          console.error("Image decode failed:", img.src.slice(0, 50), err);
          throw new Error("Scene image decode failed: " + img.id);
        });
      }));

      // 모든 이미지 크기 확인
      for (const img of imgs) {
        if (img.naturalWidth === 0 || img.naturalHeight === 0) {
          throw new Error("Invalid image dimensions (0x0): " + img.id);
        }
      }

      await document.fonts.ready;
      window.__isReady = true;
    }

    initReadiness().catch(err => {
      console.error("Readiness initialization failed:", err);
      window.__initError = err.message;
    });
  </script>
</body>
</html>
    `.trim();
  }
}
