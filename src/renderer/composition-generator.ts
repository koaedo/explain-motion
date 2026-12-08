import fs from "fs";
import path from "path";
import { ExplainerSceneDSL } from "../types/schema.js";
import { DesignResolver } from "../design/resolver.js";
import { WhiteboardPrimitiveResolver } from "../primitives/whiteboard.js";
import { AudioTimingPlan } from "../audio/tts.js";

export class CompositionGenerator {
  private designResolver: DesignResolver;
  private primitiveResolver: WhiteboardPrimitiveResolver;

  constructor() {
    this.designResolver = new DesignResolver();
    this.primitiveResolver = new WhiteboardPrimitiveResolver();
  }

  /**
   * ExplainerSceneDSL과 AudioTimingPlan으로부터 완전 자립형 화이트보드 비디오 컴포지션(HTML5) 생성
   */
  public generateHTML(dsl: ExplainerSceneDSL, timingPlan: AudioTimingPlan, outputDir: string): string {
    fs.mkdirSync(outputDir, { recursive: true });

    // GSAP 및 Rough.js 인라인 스크립트 로드
    const gsapPath = path.resolve("node_modules/gsap/dist/gsap.min.js");
    const roughPath = path.resolve("node_modules/roughjs/bundled/rough.js");
    
    const gsapScript = fs.existsSync(gsapPath) ? fs.readFileSync(gsapPath, "utf-8") : "";
    const roughScript = fs.existsSync(roughPath) ? fs.readFileSync(roughPath, "utf-8") : "";

    const tokens = this.designResolver.getTokens(dsl.globalStyle);
    const totalScenes = dsl.scenes.length;

    // 각 씬 레이어 DOM 및 타임라인 스크립트 생성
    let scenesLayersHTML = "";
    let timelineScript = `
    const masterTimeline = gsap.timeline({ paused: true });
    `;

    dsl.scenes.forEach((scene, index) => {
      const timing = timingPlan.scenes.find(s => s.id === scene.id) || {
        id: scene.id,
        startTime: index * 12,
        duration: scene.estimatedDuration || 12
      };

      const resolvedScene = this.designResolver.resolveScene(scene, dsl.globalStyle);
      scenesLayersHTML += this.primitiveResolver.renderSceneDOM(resolvedScene, tokens);

      const sceneScript = this.primitiveResolver.generateTimelineScript(resolvedScene, scene.actions, timing.duration);
      
      timelineScript += `
      // === SCENE ${scene.sceneIndex}: ${scene.id} ===
      {
        ${sceneScript}
        masterTimeline.add(tl_${scene.id.replace(/-/g, "_")}, ${timing.startTime.toFixed(2)});
      }
      `;
    });

    const fullHTML = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1920, height=1080, initial-scale=1.0">
  <title>${this.escapeHTML(dsl.metadata.topic)} - ExplainMotion</title>
  
  <!-- 손글씨 및 고가독성 한글 폰트 -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@400;600;800;900&display=swap" rel="stylesheet">
  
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
      background-color: ${tokens.colors.background};
      font-family: 'Gaegu', 'Nanum Pen Script', 'Noto Sans KR', sans-serif;
      color: ${tokens.colors.ink};
    }

    /* 화이트보드/페이퍼 캔버스 뷰포트 */
    .whiteboard-canvas-viewport {
      position: relative;
      width: 1920px;
      height: 1080px;
      background-color: #FDFBF7;
      background-image: 
        radial-gradient(circle, #CBD5E1 1.4px, transparent 1.4px),
        linear-gradient(to right, rgba(0,0,0,0.015) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0,0,0,0.015) 1px, transparent 1px);
      background-size: 40px 40px, 160px 160px, 160px 160px;
    }

    /* 단일 고정 마스터 헤더 (Title Overlap 원천 차단) */
    .master-fixed-header {
      position: absolute;
      top: 36px;
      left: 60px;
      right: 60px;
      height: 85px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2.5px solid #E2E8F0;
      padding-bottom: 16px;
      z-index: 1000;
    }

    .header-left-group {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .brand-pill {
      background: #1E293B;
      color: #FFFFFF;
      font-family: 'Noto Sans KR', sans-serif;
      font-weight: 900;
      font-size: 15px;
      letter-spacing: 1.2px;
      padding: 6px 14px;
      border-radius: 8px;
    }

    .topic-pill {
      font-size: 26px;
      font-weight: 700;
      color: #475569;
    }

    .header-center-title-box {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .step-pill {
      background: ${tokens.colors.accentPrimary};
      color: #FFFFFF;
      font-family: 'Noto Sans KR', sans-serif;
      font-weight: 800;
      font-size: 18px;
      padding: 4px 14px;
      border-radius: 20px;
      transition: all 0.3s ease;
    }

    .active-scene-title {
      font-size: 38px;
      font-weight: 800;
      color: ${tokens.colors.ink};
      letter-spacing: -0.5px;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }

    /* 씬 레이어 */
    .explainer-scene-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      pointer-events: none;
    }

    .scene-connection-svg-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      pointer-events: none;
      z-index: 50;
    }

    .scene-objects-container {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      pointer-events: none;
    }

    /* Visual Object 손그림 노드 */
    .visual-object-node {
      position: absolute;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: auto;
      z-index: 100;
      transition: opacity 0.35s ease, transform 0.35s ease, filter 0.35s ease;
    }

    .visual-svg-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.04));
    }

    .visual-object-svg {
      overflow: visible;
    }

    /* SVG Stroke 드로잉 기본 스타일 */
    .draw-stroke {
      transition: stroke-dashoffset 0.1s linear;
    }

    /* 손글씨 텍스트 라벨 */
    .visual-label-box {
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 4px;
      opacity: 0;
      transform: translateY(6px);
      transition: opacity 0.35s ease, transform 0.35s ease;
    }

    .visual-main-label {
      font-size: 28px;
      font-weight: 800;
      color: ${tokens.colors.ink};
      line-height: 1.15;
    }

    .visual-sub-label {
      font-size: 20px;
      font-weight: 600;
      color: #64748B;
      line-height: 1.15;
    }

    .label-underline-svg {
      width: 160px;
      height: 6px;
      margin-top: 2px;
    }

    /* Layer Lifecycle 상태 스타일 */
    .visual-object-node[data-state="active"] {
      opacity: 1.0 !important;
      transform: scale(1.0) !important;
      z-index: 200;
    }

    .visual-object-node[data-state="deemphasized"] {
      opacity: 0.25 !important;
      transform: scale(0.94) !important;
      filter: grayscale(30%) !important;
      z-index: 60;
    }

    .visual-object-node[data-state="deemphasized"] .visual-label-box {
      opacity: 0 !important;
    }

    .visual-object-node[data-state="removed"] {
      opacity: 0 !important;
      transform: scale(0.8) !important;
      pointer-events: none !important;
    }

    /* 형광펜 마커 포커스 오버레이 */
    .visual-marker-overlay {
      position: absolute;
      top: -25px;
      left: -25px;
      width: calc(100% + 50px);
      height: calc(100% + 50px);
      pointer-events: none;
      z-index: 300;
      overflow: visible;
    }

    /* 하단 자막 바 (고대비, 가독성 최우선 & 비주얼 스토리와 분리) */
    .master-narration-card {
      position: absolute;
      bottom: 26px;
      left: 200px;
      right: 200px;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border: 2.5px solid #1E293B;
      border-radius: 16px;
      padding: 12px 36px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
      z-index: 1000;
      text-align: center;
    }

    .master-narration-text {
      font-size: 28px;
      font-weight: 700;
      color: #0F172A;
      line-height: 1.3;
      word-break: keep-all;
    }

    /* 진행 타임라인 바 */
    .master-progress-bar {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 6px;
      background: #E2E8F0;
      z-index: 1001;
    }

    .master-progress-fill {
      width: 0%;
      height: 100%;
      background: ${tokens.colors.accentPrimary};
    }
  </style>
</head>
<body>
  <div class="whiteboard-canvas-viewport" id="viewport">
    <!-- 단일 고정 마스터 헤더 -->
    <div class="master-fixed-header">
      <div class="header-left-group">
        <div class="brand-pill">EXPLAIN MOTION</div>
        <div class="topic-pill">${this.escapeHTML(dsl.metadata.topic)}</div>
      </div>
      <div class="header-center-title-box">
        <div class="step-pill" id="master-step-pill">STEP 1</div>
        <div class="active-scene-title" id="master-scene-title"></div>
      </div>
    </div>

    <!-- 모든 씬 시각 레이어 -->
    ${scenesLayersHTML}

    <!-- 하단 단일 마스터 자막 카드 -->
    <div class="master-narration-card">
      <p class="master-narration-text" id="master-narration-text"></p>
    </div>

    <!-- 타임라인 진행률 바 -->
    <div class="master-progress-bar">
      <div class="master-progress-fill" id="master-progress-fill"></div>
    </div>
  </div>

  <!-- 라이브러리 스크립트 인라인 삽입 -->
  <script>
    ${gsapScript}
  </script>
  <script>
    ${roughScript}
  </script>

  <!-- 화이트보드 렌더러 런타임 엔진 (V1.1 Stroke Drawing & Clean Layer Lifecycle) -->
  <script>
    window.__isReady = false;
    const totalScenesCount = ${totalScenes};

    // 1. 씬 레이어 전환 및 헤더 업데이트 (Layer Clutter & Title Overlap 원천 차단)
    function transitionToScene(sceneId, stepIndex, titleText, narrationText) {
      // 다른 모든 씬 레이어 숨김
      const allLayers = document.querySelectorAll(".explainer-scene-layer");
      allLayers.forEach(layer => {
        if (layer.id !== sceneId) {
          layer.style.display = "none";
          layer.style.opacity = "0";
        }
      });

      // 현재 씬 레이어 표시
      const activeLayer = document.getElementById(sceneId);
      if (activeLayer) {
        activeLayer.style.display = "block";
        gsap.to(activeLayer, { opacity: 1, duration: 0.35, ease: "power2.out" });
      }

      // 마스터 헤더 텍스트 갱신 (네이티브 textContent로 HTML 엔티티 깨짐 방지)
      const stepPill = document.getElementById("master-step-pill");
      const titleElem = document.getElementById("master-scene-title");
      const narrElem = document.getElementById("master-narration-text");

      if (stepPill) stepPill.textContent = "STEP " + stepIndex + "/" + totalScenesCount;
      
      if (titleElem) {
        gsap.to(titleElem, { opacity: 0, y: -6, duration: 0.12, onComplete: () => {
          titleElem.textContent = titleText;
          gsap.to(titleElem, { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" });
        }});
      }

      if (narrElem) {
        narrElem.textContent = narrationText;
      }
    }

    // 2. 실제 선을 그리는 손그림 Stroke Drawing 애니메이션 (Primitive: Draw / Introduce)
    function animateLiveStrokeDrawing(nodeId, duration) {
      const elem = document.getElementById(nodeId);
      if (!elem) return;

      elem.setAttribute("data-state", "active");
      elem.style.display = "flex";
      gsap.to(elem, { opacity: 1, scale: 1, duration: 0.4 });

      // SVG 내 모든 그리기 선(draw-stroke) 추출
      const strokes = elem.querySelectorAll(".draw-stroke");
      strokes.forEach((path, idx) => {
        let len = 300;
        try {
          if (path.getTotalLength) len = Math.ceil(path.getTotalLength()) + 10;
        } catch(e) {}

        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;

        const pathDuration = Math.max(0.6, (duration || 2.0) * 0.7);
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: pathDuration,
          delay: idx * 0.08,
          ease: "power2.out"
        });
      });

      // 라벨 박스 페이드인
      const labelBox = elem.querySelector(".visual-label-box");
      if (labelBox) {
        gsap.to(labelBox, { opacity: 1, y: 0, duration: 0.6, delay: (duration || 2.0) * 0.45, ease: "power2.out" });
      }
    }

    // 3. 누적 빌드 (Primitive: Build)
    function curatedBuildObject(nodeId, duration) {
      animateLiveStrokeDrawing(nodeId, duration);
    }

    // 4. 손그림 연결 화살표 실시간 드로잉 (Primitive: Connect)
    function drawLiveConnectionArrow(sceneId, fromId, toId, labelText, lineStyle, arrowDir, duration) {
      const fromElem = document.getElementById(fromId);
      const toElem = document.getElementById(toId);
      const svgLayer = document.getElementById("connections-" + sceneId);
      if (!fromElem || !toElem || !svgLayer) return;

      const fRect = fromElem.getBoundingClientRect();
      const tRect = toElem.getBoundingClientRect();
      const vRect = document.getElementById("viewport").getBoundingClientRect();

      const startX = fRect.left - vRect.left + fRect.width / 2;
      const startY = fRect.top - vRect.top + fRect.height / 2;
      const endX = tRect.left - vRect.left + tRect.width / 2;
      const endY = tRect.top - vRect.top + tRect.height / 2;

      const rc = rough.svg(svgLayer);
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");

      const strokeColor = "${tokens.colors.accentPrimary}";
      const line = rc.line(startX, startY, endX, endY, {
        stroke: strokeColor,
        strokeWidth: 3.5,
        roughness: 1.6
      });
      g.appendChild(line);

      // 화살촉
      const angle = Math.atan2(endY - startY, endX - startX);
      const headLen = 20;
      const arrowPoint1X = endX - headLen * Math.cos(angle - Math.PI / 6);
      const arrowPoint1Y = endY - headLen * Math.sin(angle - Math.PI / 6);
      const arrowPoint2X = endX - headLen * Math.cos(angle + Math.PI / 6);
      const arrowPoint2Y = endY - headLen * Math.sin(angle + Math.PI / 6);

      const arrowHead = rc.polygon([[endX, endY], [arrowPoint1X, arrowPoint1Y], [arrowPoint2X, arrowPoint2Y]], {
        stroke: strokeColor,
        strokeWidth: 3,
        fill: strokeColor,
        fillStyle: "solid"
      });
      g.appendChild(arrowHead);

      // 라벨 텍스트
      if (labelText) {
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2 - 16;
        const textElem = document.createElementNS("http://www.w3.org/2000/svg", "text");
        textElem.setAttribute("x", midX);
        textElem.setAttribute("y", midY);
        textElem.setAttribute("text-anchor", "middle");
        textElem.setAttribute("fill", "${tokens.colors.ink}");
        textElem.setAttribute("font-size", "22");
        textElem.setAttribute("font-weight", "800");
        textElem.textContent = labelText;
        g.appendChild(textElem);
      }

      g.style.opacity = "0";
      svgLayer.appendChild(g);
      gsap.to(g, { opacity: 1, duration: duration || 1.4, ease: "power2.out" });
    }

    // 5. 형광펜 마커 포커스 (Primitive: Focus)
    function applyFluorescentMarkerFocus(targetId, focusColor) {
      const elem = document.getElementById(targetId);
      if (!elem) return;

      const parentLayer = elem.closest(".explainer-scene-layer");
      if (parentLayer) {
        const siblingObjects = parentLayer.querySelectorAll(".visual-object-node");
        siblingObjects.forEach(obj => {
          if (obj.id !== targetId) {
            obj.setAttribute("data-state", "deemphasized");
          } else {
            obj.setAttribute("data-state", "active");
          }
        });
      }

      const markerSVG = document.getElementById("marker-" + targetId);
      if (markerSVG) {
        const path = markerSVG.querySelector(".marker-loop-path");
        if (path) {
          const w = elem.offsetWidth;
          const h = elem.offsetHeight;
          path.setAttribute("d", \`M 20 25 Q \${w/2} 8 \${w + 30} 20 Q \${w + 40} \${h/2} \${w + 25} \${h + 30} Q \${w/2} \${h + 40} 20 \${h + 25} Q 8 \${h/2} 22 20\`);
          path.setAttribute("stroke", focusColor || "${tokens.colors.markerHighlight}");
          path.style.opacity = "0.8";

          const len = 1200;
          path.style.strokeDasharray = len;
          path.style.strokeDashoffset = len;
          gsap.to(path, { strokeDashoffset: 0, duration: 1.4, ease: "power2.out" });
        }
      }
    }

    // 6. 손그림 분할 비교 (Primitive: Compare)
    function drawLiveComparisonSplit(sceneId, leftId, rightId, vsText) {
      const svgLayer = document.getElementById("connections-" + sceneId);
      if (!svgLayer) return;

      const midX = 1920 / 2;
      const rc = rough.svg(svgLayer);
      const divider = rc.line(midX, 160, midX, 860, {
        stroke: "#94A3B8",
        strokeWidth: 3.5,
        roughness: 2.0,
        strokeLineDash: [12, 12]
      });
      svgLayer.appendChild(divider);

      // VS 배지
      const vsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
      const badge = rc.circle(midX, 520, 76, {
        fill: "${tokens.colors.markerHighlight}",
        fillStyle: "solid",
        stroke: "${tokens.colors.ink}",
        strokeWidth: 3.5
      });
      vsGroup.appendChild(badge);

      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", midX);
      text.setAttribute("y", 528);
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("font-size", "28");
      text.setAttribute("font-weight", "900");
      text.setAttribute("fill", "${tokens.colors.ink}");
      text.textContent = vsText || "VS";
      vsGroup.appendChild(text);

      svgLayer.appendChild(vsGroup);
    }

    // 7. 상태 변환 (Primitive: Transform)
    function triggerLiveTransformMorph(sceneId, fromId, toId) {
      drawLiveConnectionArrow(sceneId, fromId, toId, "변환(Transform)", "solid", "forward", 1.6);
      applyFluorescentMarkerFocus(toId, "${tokens.colors.accentSuccess}");
    }

    // 8. 멘탈 모델 전체 합성 조망 (Primitive: Recap)
    function executeMentalModelSynthesize(sceneId, sequence) {
      const parentLayer = document.getElementById(sceneId);
      if (parentLayer) {
        const allObjects = parentLayer.querySelectorAll(".visual-object-node");
        allObjects.forEach(obj => {
          obj.setAttribute("data-state", "active");
        });
      }

      // 순차적 형광펜 투어
      sequence.forEach((nodeId, idx) => {
        setTimeout(() => {
          applyFluorescentMarkerFocus(nodeId, "${tokens.colors.accentPrimary}");
        }, idx * 1400);
      });
    }

    // GSAP 마스터 타임라인 초기화
    ${timelineScript}

    const totalDurationSec = ${timingPlan.totalDuration};

    masterTimeline.eventCallback("onUpdate", () => {
      const progress = (masterTimeline.time() / totalDurationSec) * 100;
      const fill = document.getElementById("master-progress-fill");
      if (fill) fill.style.width = progress + "%";
    });

    window.seekToTime = function(seconds) {
      masterTimeline.time(Math.max(0, Math.min(seconds, totalDurationSec)));
    };

    window.getDuration = function() {
      return totalDurationSec;
    };

    window.playTimeline = function() {
      masterTimeline.play();
    };

    window.pauseTimeline = function() {
      masterTimeline.pause();
    };

    // 초기화 완료
    document.addEventListener("DOMContentLoaded", () => {
      window.seekToTime(0);
      setTimeout(() => {
        window.__isReady = true;
      }, 400);
    });
  </script>
</body>
</html>`;

    const htmlPath = path.join(outputDir, "index.html");
    fs.writeFileSync(htmlPath, fullHTML, "utf-8");
    return htmlPath;
  }

  private escapeHTML(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
}
