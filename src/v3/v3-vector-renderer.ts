import fs from "fs";
import path from "path";
import { spawn, execSync } from "child_process";
import puppeteer, { Browser } from "puppeteer";
import { V3WhiteboardSpec } from "./types.js";

export interface V3RenderResult {
  htmlPath: string;
  videoPath: string;
  contactSheetPath: string;
  transitionSheetPath: string;
  allFramesDir: string;
  transitionFramesDir: string;
  entityMaskSvgs: Record<string, string>;
}

/**
 * ExplainMotion V3.0 — True Vector Sketch, Hachure Fill & Pen-Nib Physics Renderer
 * - GSAP 3.15.1 (DrawSVGPlugin / MotionPathPlugin / CustomEase 내장)
 * - Rough.js 4.6.6 멀티패스 손그림 윤곽선 + 사선 마커 해칭(Hachure) 채색
 * - SVGGeometryElement.getPointAtLength() 기반 실시간 펜촉 좌표·접선 각도 추적 + 유휴 시 펜 리프트(Zombie Pen 원천 제거)
 * - 100% 순수 함수형 window.seekToTime(t) 결정론적 시킹
 */
export class V3VectorRenderer {
  public async renderSpecToVideo(
    spec: V3WhiteboardSpec,
    masterAudioPath: string,
    outputDir: string,
    transitionTimestamps: number[] = []
  ): Promise<V3RenderResult> {
    fs.mkdirSync(outputDir, { recursive: true });
    const debugDir = path.join(outputDir, "debug");
    const framesDir = path.join(debugDir, "frames");
    const allFramesDir = path.join(framesDir, "all_1sec_frames");
    const transitionFramesDir = path.join(framesDir, "transition_frames");
    fs.mkdirSync(allFramesDir, { recursive: true });
    fs.mkdirSync(transitionFramesDir, { recursive: true });

    // 오디오 상대 경로 복사 (웹 브라우저 단독 재생 지원)
    const localAudioPath = path.join(outputDir, "master_narration.mp3");
    if (path.resolve(masterAudioPath) !== path.resolve(localAudioPath) && fs.existsSync(masterAudioPath)) {
      fs.copyFileSync(masterAudioPath, localAudioPath);
    }

    // 1. 독립 실행형 V3 HTML5 화이트보드 컴포지션 생성
    const htmlPath = path.join(outputDir, "player_v3_whiteboard.html");
    const htmlContent = this.buildStandaloneHTML(spec);
    fs.writeFileSync(htmlPath, htmlContent, "utf-8");

    // HyperFrames 0.9.37 호환 메타데이터 파일 생성
    const hfConfig = {
      version: "0.9.37",
      name: spec.topic,
      entry: "player_v3_whiteboard.html",
      duration: spec.totalDuration,
      fps: spec.fps,
      width: 1920,
      height: 1080,
      audio: "master_narration.mp3"
    };
    fs.writeFileSync(path.join(outputDir, "hyperframes.config.json"), JSON.stringify(hfConfig, null, 2), "utf-8");

    // 2. Puppeteer 결정론적 프레임 파이프 -> FFmpeg H.264 MP4 인코딩 + QA용 마스크 SVG 추출
    const outputVideoPath = path.join(outputDir, "output.mp4");
    const entityMaskSvgs = await this.captureFramesAndEncodeMP4(
      htmlPath,
      masterAudioPath,
      outputVideoPath,
      allFramesDir,
      transitionFramesDir,
      spec.totalDuration,
      spec.fps,
      transitionTimestamps
    );

    // 3. 8-Tile Overview Contact Sheet 및 6-Tile Transition Contact Sheet 생성
    const contactSheetPath = path.join(outputDir, "final_contact_sheet.png");
    this.buildOverviewContactSheet(allFramesDir, spec.totalDuration, contactSheetPath);

    const transitionSheetPath = path.join(outputDir, "transition_contact_sheet.png");
    this.buildTransitionContactSheet(transitionFramesDir, allFramesDir, transitionSheetPath);

    return {
      htmlPath,
      videoPath: outputVideoPath,
      contactSheetPath,
      transitionSheetPath,
      allFramesDir,
      transitionFramesDir,
      entityMaskSvgs
    };
  }

  private loadInlineVendorScripts(): string {
    const files = [
      "node_modules/gsap/dist/gsap.min.js",
      "node_modules/gsap/dist/CustomEase.min.js",
      "node_modules/gsap/dist/DrawSVGPlugin.min.js",
      "node_modules/gsap/dist/MotionPathPlugin.min.js",
      "node_modules/roughjs/bundled/rough.js",
      "node_modules/rough-notation/lib/rough-notation.iife.js"
    ];

    return files
      .map(rel => {
        const full = path.resolve(rel);
        return fs.existsSync(full) ? `/* === ${rel} === */\n` + fs.readFileSync(full, "utf-8") : "";
      })
      .join("\n;\n");
  }

  private buildStandaloneHTML(spec: V3WhiteboardSpec): string {
    const vendorJS = this.loadInlineVendorScripts();
    const specJSON = JSON.stringify(spec);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1920, height=1080, initial-scale=1.0" />
  <title>${this.escapeHTML(spec.topic)} — ExplainMotion V3.0</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Noto+Sans+KR:wght@500;700;800;900&family=JetBrains+Mono:wght@600;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; user-select: none; }
    html, body {
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: ${spec.palette.paperBg};
      font-family: 'Noto Sans KR', sans-serif;
      color: ${spec.palette.ink};
    }

    /* 스케일 반응형 래퍼 (임베드 iframe 시 자동 맞춤, 1920x1080 캡처 시 1:1) */
    #viewport-shell {
      position: relative;
      width: 1920px;
      height: 1080px;
      transform-origin: top left;
      background-color: ${spec.palette.paperBg};
      background-image:
        radial-gradient(circle, rgba(148, 163, 184, 0.15) 1.2px, transparent 1.2px),
        linear-gradient(to right, rgba(15, 23, 42, 0.016) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.016) 1px, transparent 1px);
      background-size: 36px 36px, 180px 180px, 180px 180px;
      overflow: hidden;
    }

    /* 은은한 종이 조명 포커스 */
    #spotlight-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 2;
    }

    /* 상단 아키텍처 챕터 바 */
    .v3-header {
      position: absolute;
      top: 24px;
      left: 56px;
      right: 56px;
      height: 66px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      background: rgba(253, 251, 247, 0.90);
      border: 2px solid #1E293B;
      border-radius: 14px;
      box-shadow: 3px 4px 0px rgba(30, 41, 59, 0.14);
      z-index: 900;
    }

    .v3-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .v3-engine-tag {
      background: #1E293B;
      color: #FDFBF7;
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 5px 11px;
      border-radius: 6px;
    }

    .v3-topic-title {
      font-size: 20px;
      font-weight: 800;
      color: #334155;
      letter-spacing: -0.02em;
    }

    .v3-header-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .v3-step-badge {
      background: ${spec.palette.accentSecondary};
      color: #FFFFFF;
      font-family: 'JetBrains Mono', monospace;
      font-size: 14px;
      font-weight: 700;
      padding: 5px 13px;
      border-radius: 999px;
      border: 1.8px solid #1E293B;
    }

    .v3-chapter-title {
      font-family: 'Gaegu', 'Noto Sans KR', sans-serif;
      font-size: 31px;
      font-weight: 700;
      color: #0F172A;
      letter-spacing: -0.01em;
    }

    /* 메인 드로잉 월드 SVG */
    #world-svg {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      z-index: 100;
      overflow: visible;
    }

    /* 실제 만년필/마커 펜촉 + 손 실루엣 커서 */
    #v3-pen-rig {
      position: absolute;
      left: 0;
      top: 0;
      width: 120px;
      height: 120px;
      pointer-events: none;
      z-index: 1200;
      opacity: 0;
      transform-origin: 8px 108px;
      will-change: transform, opacity;
    }

    /* 하단 고대비 자막 카드 (워드 하이라이트 지원) */
    .v3-subtitle-bar {
      position: absolute;
      bottom: 24px;
      left: 190px;
      right: 190px;
      min-height: 68px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.96);
      border: 2.5px solid #1E293B;
      border-radius: 16px;
      padding: 12px 38px;
      box-shadow: 4px 5px 0px rgba(30, 41, 59, 0.16);
      z-index: 1000;
      text-align: center;
    }

    .v3-subtitle-text {
      font-size: 27px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1.35;
      letter-spacing: -0.015em;
      word-break: keep-all;
    }

    .v3-kw-mark {
      background: linear-gradient(transparent 52%, rgba(253, 224, 71, 0.82) 52%);
      padding: 0 4px;
      border-radius: 3px;
      color: #0F172A;
    }

    /* 하단 진행률 라인 */
    .v3-progress-track {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 1920px;
      height: 6px;
      background: rgba(30, 41, 59, 0.10);
      z-index: 1100;
    }

    .v3-progress-fill {
      height: 100%;
      width: 0%;
      background: ${spec.palette.accentSecondary};
    }

    /* 웹 브라우저 프리뷰 전용 인터랙티브 컨트롤 (렌더링 시 자동 비노출) */
    #web-player-hud {
      position: absolute;
      top: 102px;
      right: 56px;
      display: none;
      align-items: center;
      gap: 8px;
      background: rgba(15, 23, 42, 0.88);
      color: #F8FAFC;
      padding: 7px 14px;
      border-radius: 999px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      z-index: 2500;
    }
    #web-player-hud button {
      background: #E84A27;
      color: #FFF;
      border: none;
      border-radius: 999px;
      padding: 4px 12px;
      font-weight: 700;
      cursor: pointer;
      font-size: 12px;
    }
    #web-player-hud input[type="range"] {
      width: 150px;
      accent-color: #E84A27;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="viewport-shell">
    <div id="spotlight-layer"></div>

    <!-- 상단 고정 챕터 바 -->
    <header class="v3-header">
      <div class="v3-header-left">
        <span class="v3-engine-tag">EXPLAIN·MOTION V3.0</span>
        <span class="v3-topic-title">${this.escapeHTML(spec.topic)}</span>
      </div>
      <div class="v3-header-right">
        <span class="v3-step-badge" id="hdr-step">STEP 1/${spec.chapters.length}</span>
        <span class="v3-chapter-title" id="hdr-chapter">${this.escapeHTML(spec.chapters[0]?.title || "")}</span>
      </div>
    </header>

    <!-- 메인 벡터 화이트보드 캔버스 -->
    <svg id="world-svg" width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="paper-shadow" x="-10%" y="-10%" width="125%" height="125%">
          <feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#0F172A" flood-opacity="0.08" />
        </filter>
      </defs>
      <g id="layer-horizon"></g>
      <g id="layer-annotations-back"></g>
      <g id="layer-connectors"></g>
      <g id="layer-entities"></g>
      <g id="layer-annotations-front"></g>
    </svg>

    <!-- 실제 펜촉(Nib) + 홀더 커서 (좌하단 (8, 108)이 정확한 펜 끝점) -->
    <svg id="v3-pen-rig" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <g id="pen-shadow-group" opacity="0.22" transform="translate(6, 9)">
        <path d="M 8 108 L 22 86 L 86 22 C 92 16 101 25 95 31 L 31 95 Z" fill="#0F172A" />
      </g>
      <g id="pen-body-group">
        <!-- 만년필/아키텍트 마커 바디 -->
        <path d="M 21 85 L 84 22 C 90 16 101 27 95 33 L 32 96 Z" fill="#1E293B" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round" />
        <!-- 컬러 배럴 링 -->
        <path id="pen-accent-band" d="M 30 76 L 40 66 L 51 77 L 41 87 Z" fill="#E84A27" stroke="#0F172A" stroke-width="1.8" />
        <!-- 금속 그립 & 펜촉 -->
        <polygon points="21,85 32,96 14,104 11,101" fill="#CBD5E1" stroke="#0F172A" stroke-width="2" stroke-linejoin="round" />
        <polygon id="pen-nib-tip" points="11,101 14,104 8,108" fill="#E84A27" stroke="#0F172A" stroke-width="1.5" />
        <!-- 잉크 접촉 하이라이트 -->
        <circle id="pen-contact-dot" cx="8" cy="108" r="3.2" fill="#E84A27" opacity="0.85" />
      </g>
    </svg>

    <!-- 하단 내레이션 자막 바 -->
    <div class="v3-subtitle-bar">
      <div class="v3-subtitle-text" id="sub-text"></div>
    </div>

    <!-- 진행 바 -->
    <div class="v3-progress-track">
      <div class="v3-progress-fill" id="prog-fill"></div>
    </div>

    <!-- 브라우저 단독 열람용 미니 컨트롤러 -->
    <div id="web-player-hud">
      <button id="hud-play-btn">▶ PLAY</button>
      <input id="hud-scrub" type="range" min="0" max="${spec.totalDuration}" step="0.03" value="0" />
      <span id="hud-time">0.0s / ${spec.totalDuration.toFixed(1)}s</span>
      <audio id="hud-audio" src="master_narration.mp3" preload="auto"></audio>
    </div>
  </div>

  <script>
  ${vendorJS}
  </script>

  <script>
  (function() {
    const SPEC = ${specJSON};
    const SVG_NS = "http://www.w3.org/2000/svg";

    if (window.gsap && window.DrawSVGPlugin && window.MotionPathPlugin && window.CustomEase) {
      gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin, CustomEase);
    }

    const worldSvg = document.getElementById("world-svg");
    const rc = rough.svg(worldSvg);

    const horizonLayer = document.getElementById("layer-horizon");
    const annoBackLayer = document.getElementById("layer-annotations-back");
    const connLayer = document.getElementById("layer-connectors");
    const entLayer = document.getElementById("layer-entities");
    const annoFrontLayer = document.getElementById("layer-annotations-front");

    const penRig = document.getElementById("v3-pen-rig");
    const penBand = document.getElementById("pen-accent-band");
    const penDot = document.getElementById("pen-contact-dot");
    const hdrStep = document.getElementById("hdr-step");
    const hdrChapter = document.getElementById("hdr-chapter");
    const subText = document.getElementById("sub-text");
    const progFill = document.getElementById("prog-fill");
    const spotlightEl = document.getElementById("spotlight-layer");

    // 1. 지평선 스케치 베이스라인 (Rough.js - 엔티티 바운딩 박스 하단 Y=832 배치)
    const baseHorizon = rc.line(110, 832, 1810, 832, {
      stroke: "#CBD5E1",
      strokeWidth: 2.0,
      roughness: 1.4,
      strokeLineDash: [14, 12],
      seed: 101
    });
    horizonLayer.appendChild(baseHorizon);

    // 유틸: cubic-bezier(0.22, 1, 0.36, 1) 등가 감속 커브
    function easeOutQuintish(x) {
      const t = Math.max(0, Math.min(1, x));
      return 1 - Math.pow(1 - t, 3.4);
    }

    function clamp01(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    // SVG Geometry 길이 안전 계측 및 대시 초기화
    function prepStrokePath(pathEl) {
      let len = 240;
      try {
        if (typeof pathEl.getTotalLength === "function") {
          len = Math.max(8, pathEl.getTotalLength());
        }
      } catch (e) {}
      pathEl.style.strokeDasharray = len + " " + (len + 20);
      pathEl.style.strokeDashoffset = String(len);
      return { el: pathEl, len };
    }

    // 2. 모든 엔티티 및 Variant의 Rough.js 벡터 DOM 사전 빌드
    const runtimeEntities = {};
    const maskSvgStrings = {};

    for (const ent of SPEC.entities) {
      const entGroup = document.createElementNS(SVG_NS, "g");
      entGroup.setAttribute("id", "ent-" + ent.entityId);
      entGroup.setAttribute("filter", "url(#paper-shadow)");
      entGroup.style.display = "none";
      entLayer.appendChild(entGroup);

      const builtVariants = {};

      for (const [vName, vSpec] of Object.entries(ent.variants)) {
        const vGroup = document.createElementNS(SVG_NS, "g");
        vGroup.setAttribute("data-variant", vName);
        vGroup.style.display = "none";

        const washGroup = document.createElementNS(SVG_NS, "g");
        const hachureGroup = document.createElementNS(SVG_NS, "g");
        const outlineGroup = document.createElementNS(SVG_NS, "g");
        const detailGroup = document.createElementNS(SVG_NS, "g");
        const labelGroup = document.createElementNS(SVG_NS, "g");

        vGroup.appendChild(washGroup);
        vGroup.appendChild(hachureGroup);
        vGroup.appendChild(outlineGroup);
        vGroup.appendChild(detailGroup);
        vGroup.appendChild(labelGroup);
        entGroup.appendChild(vGroup);

        const outlineStrokes = [];
        const hachureStrokes = [];
        const washItems = [];
        const detailItems = [];

        let shapeSeed = 17;
        for (const sh of vSpec.shapes) {
          shapeSeed += 13;
          const opts = {
            stroke: sh.stroke || SPEC.palette.ink,
            strokeWidth: sh.strokeWidth ?? 3.2,
            roughness: sh.roughness ?? 1.35,
            bowing: sh.bowing ?? 1.15,
            seed: sh.seed ?? shapeSeed
          };
          if (sh.strokeLineDash) opts.strokeLineDash = sh.strokeLineDash;
          if (sh.fill && sh.fillStyle !== "none") {
            opts.fill = sh.fill;
            opts.fillStyle = sh.fillStyle || "hachure";
            opts.fillWeight = sh.fillWeight ?? 3.1;
            opts.hachureAngle = sh.hachureAngle ?? -38;
            opts.hachureGap = sh.hachureGap ?? 5.2;
          }

          // 은은한 종이 파스텔 워시 (단일 프레임 임계치 점프를 막기 위해 0.12 이하로 제한하고, 주 채색은 사선 마커 해칭이 담당)
          if (sh.washFill || (sh.fill && sh.fill !== "none" && sh.fill !== "transparent")) {
            const washColor = sh.washFill || sh.fill;
            const targetWashOp = Math.min(0.12, sh.washOpacity ?? 0.10);
            let washEl = null;
            if (sh.kind === "rect") {
              washEl = document.createElementNS(SVG_NS, "rect");
              washEl.setAttribute("x", String(sh.x || 0));
              washEl.setAttribute("y", String(sh.y || 0));
              washEl.setAttribute("width", String(sh.w || 100));
              washEl.setAttribute("height", String(sh.h || 80));
              washEl.setAttribute("rx", "10");
            } else if (sh.kind === "circle") {
              washEl = document.createElementNS(SVG_NS, "circle");
              washEl.setAttribute("cx", String(sh.cx || 0));
              washEl.setAttribute("cy", String(sh.cy || 0));
              washEl.setAttribute("r", String((sh.diameter || 60) / 2));
            } else if (sh.kind === "ellipse") {
              washEl = document.createElementNS(SVG_NS, "ellipse");
              washEl.setAttribute("cx", String(sh.cx || 0));
              washEl.setAttribute("cy", String(sh.cy || 0));
              washEl.setAttribute("rx", String((sh.w || 80) / 2));
              washEl.setAttribute("ry", String((sh.h || 60) / 2));
            } else if (sh.kind === "path" && sh.d) {
              washEl = document.createElementNS(SVG_NS, "path");
              washEl.setAttribute("d", sh.d);
            } else if (sh.kind === "polygon" && sh.points) {
              washEl = document.createElementNS(SVG_NS, "polygon");
              washEl.setAttribute("points", sh.points.map(p => p.join(",")).join(" "));
            }
            if (washEl) {
              washEl.setAttribute("fill", washColor);
              washEl.setAttribute("stroke", "none");
              washEl.style.opacity = "0";
              washGroup.appendChild(washEl);
              washItems.push({ el: washEl, maxOpacity: targetWashOp });
            }
          }

          if (sh.kind === "cleanPath" && sh.d) {
            const pEl = document.createElementNS(SVG_NS, "path");
            pEl.setAttribute("d", sh.d);
            pEl.setAttribute("fill", sh.fill || "none");
            pEl.setAttribute("stroke", sh.stroke || SPEC.palette.ink);
            pEl.setAttribute("stroke-width", String(sh.strokeWidth ?? 3.2));
            pEl.setAttribute("stroke-linecap", "round");
            pEl.setAttribute("stroke-linejoin", "round");
            if (!sh.fill || sh.fill === "none") {
              outlineGroup.appendChild(pEl);
              outlineStrokes.push({ ...prepStrokePath(pEl), color: sh.stroke || SPEC.palette.ink });
            } else {
              pEl.style.opacity = "0";
              detailGroup.appendChild(pEl);
              detailItems.push(pEl);
            }
            continue;
          }

          if (sh.kind === "svgText") {
            const tEl = document.createElementNS(SVG_NS, "text");
            tEl.setAttribute("x", String(sh.x || 0));
            tEl.setAttribute("y", String(sh.y || 0));
            tEl.setAttribute("fill", sh.fill || sh.stroke || SPEC.palette.ink);
            tEl.setAttribute("font-size", String(sh.fontSize || 22));
            tEl.setAttribute("font-weight", String(sh.fontWeight || "800"));
            tEl.setAttribute("font-family", sh.fontFamily || "'Gaegu', 'Noto Sans KR', sans-serif");
            tEl.setAttribute("text-anchor", sh.textAnchor || "middle");
            tEl.textContent = sh.text || "";
            tEl.style.opacity = "0";
            detailGroup.appendChild(tEl);
            detailItems.push(tEl);
            continue;
          }

          let roughNode = null;
          if (sh.kind === "rect") {
            roughNode = rc.rectangle(sh.x || 0, sh.y || 0, sh.w || 100, sh.h || 80, opts);
          } else if (sh.kind === "circle") {
            roughNode = rc.circle(sh.cx || 0, sh.cy || 0, sh.diameter || 60, opts);
          } else if (sh.kind === "ellipse") {
            roughNode = rc.ellipse(sh.cx || 0, sh.cy || 0, sh.w || 80, sh.h || 60, opts);
          } else if (sh.kind === "line") {
            roughNode = rc.line(sh.x1 || 0, sh.y1 || 0, sh.x2 || 50, sh.y2 || 50, opts);
          } else if (sh.kind === "polygon" && sh.points) {
            roughNode = rc.polygon(sh.points, opts);
          } else if (sh.kind === "path" && sh.d) {
            roughNode = rc.path(sh.d, opts);
          }

          if (roughNode) {
            const childPaths = Array.from(roughNode.querySelectorAll("path"));
            childPaths.forEach((cp, idx) => {
              cp.setAttribute("stroke-linecap", "round");
              cp.setAttribute("stroke-linejoin", "round");
              const cFill = cp.getAttribute("fill");
              const cStroke = cp.getAttribute("stroke");
              // Rough.js에서 fillStyle='solid'이면 fill!=none & stroke=none, hachure이면 첫 path가 fillColor stroke
              if (cFill && cFill !== "none" && (!cStroke || cStroke === "none")) {
                cp.style.opacity = "0";
                washGroup.appendChild(cp);
                washItems.push({ el: cp, maxOpacity: 0.85 });
              } else if (opts.fill && childPaths.length > 1 && idx === 0) {
                hachureGroup.appendChild(cp);
                hachureStrokes.push({ ...prepStrokePath(cp), color: cStroke || opts.fill });
              } else {
                outlineGroup.appendChild(cp);
                outlineStrokes.push({ ...prepStrokePath(cp), color: cStroke || opts.stroke });
              }
            });
          }
        }

        // 하단 손글씨 라벨 + Rough 마커 밑줄 (Phase C)
        if (vSpec.titleLabel) {
          const cx = vSpec.width / 2;
          const baseY = vSpec.height - 20;
          const accent = vSpec.accentColor || SPEC.palette.accentPrimary;

          // 라벨 배경 알약
          const pillW = Math.min(vSpec.width - 12, Math.max(150, vSpec.titleLabel.length * 22 + (vSpec.badgeText ? 54 : 28)));
          const pillRect = rc.rectangle(cx - pillW / 2, baseY - 34, pillW, 42, {
            stroke: SPEC.palette.ink,
            strokeWidth: 2.2,
            fill: "#FFFFFF",
            fillStyle: "solid",
            roughness: 1.1,
            seed: shapeSeed + 99
          });
          labelGroup.appendChild(pillRect);

          if (vSpec.badgeText) {
            const bRect = document.createElementNS(SVG_NS, "rect");
            bRect.setAttribute("x", String(cx - pillW / 2 + 8));
            bRect.setAttribute("y", String(baseY - 28));
            bRect.setAttribute("width", "36");
            bRect.setAttribute("height", "30");
            bRect.setAttribute("rx", "7");
            bRect.setAttribute("fill", accent);
            labelGroup.appendChild(bRect);

            const bTxt = document.createElementNS(SVG_NS, "text");
            bTxt.setAttribute("x", String(cx - pillW / 2 + 26));
            bTxt.setAttribute("y", String(baseY - 7));
            bTxt.setAttribute("fill", "#FFFFFF");
            bTxt.setAttribute("font-family", "'JetBrains Mono', monospace");
            bTxt.setAttribute("font-size", "15");
            bTxt.setAttribute("font-weight", "800");
            bTxt.setAttribute("text-anchor", "middle");
            bTxt.textContent = vSpec.badgeText;
            labelGroup.appendChild(bTxt);
          }

          const titleTxt = document.createElementNS(SVG_NS, "text");
          titleTxt.setAttribute("x", String(cx + (vSpec.badgeText ? 16 : 0)));
          titleTxt.setAttribute("y", String(baseY - 5));
          titleTxt.setAttribute("fill", SPEC.palette.ink);
          titleTxt.setAttribute("font-family", "'Gaegu', 'Noto Sans KR', sans-serif");
          titleTxt.setAttribute("font-size", "25");
          titleTxt.setAttribute("font-weight", "700");
          titleTxt.setAttribute("text-anchor", "middle");
          titleTxt.textContent = vSpec.titleLabel;
          labelGroup.appendChild(titleTxt);

          const underLine = rc.line(cx - pillW * 0.36, baseY + 11, cx + pillW * 0.36, baseY + 11, {
            stroke: accent,
            strokeWidth: 4.5,
            roughness: 1.4,
            seed: shapeSeed + 105
          });
          labelGroup.appendChild(underLine);
          labelGroup.style.opacity = "0";
        }

        builtVariants[vName] = {
          spec: vSpec,
          group: vGroup,
          outlineStrokes,
          hachureStrokes,
          washItems,
          detailItems,
          labelGroup
        };

        // 기본 Variant의 완성 상태 SVG 마스크 문자열 저장 (MonotonicRevealQAGate 용)
        if (vName === ent.defaultVariant) {
          const cloneG = vGroup.cloneNode(true);
          cloneG.style.display = "block";
          cloneG.querySelectorAll("path, rect, circle, ellipse, polygon, text, g").forEach(n => {
            if (n.style) {
              n.style.strokeDashoffset = "0";
              if (n.style.opacity === "0") n.style.opacity = "1";
            }
          });
          maskSvgStrings[ent.entityId] =
            '<svg xmlns="http://www.w3.org/2000/svg" width="' + vSpec.width + '" height="' + vSpec.height + '" viewBox="0 0 ' + vSpec.width + ' ' + vSpec.height + '">' +
            cloneG.innerHTML +
            '</svg>';
        }
      }

      runtimeEntities[ent.entityId] = {
        meta: ent,
        rootGroup: entGroup,
        variants: builtVariants
      };
    }

    window.__getEntityMaskSvgs = function() {
      return maskSvgStrings;
    };

    // 3. 실시간 손그림 연결 화살표(Connector) 사전 빌드
    const runtimeConnectors = SPEC.connectors.map((cSpec, idx) => {
      const g = document.createElementNS(SVG_NS, "g");
      g.style.display = "none";
      connLayer.appendChild(g);

      const roughCurve = rc.path(cSpec.pathD, {
        stroke: cSpec.color,
        strokeWidth: 3.8,
        roughness: 1.35,
        bowing: 1.2,
        strokeLineDash: cSpec.dashed ? [12, 9] : undefined,
        seed: 500 + idx * 19
      });
      g.appendChild(roughCurve);
      const curveStrokes = Array.from(roughCurve.querySelectorAll("path")).map(prepStrokePath);

      // 패킷 이동 참조용 순수 기하학 패스
      const guidePath = document.createElementNS(SVG_NS, "path");
      guidePath.setAttribute("d", cSpec.pathD);
      guidePath.setAttribute("fill", "none");
      guidePath.setAttribute("stroke", "none");
      g.appendChild(guidePath);
      let guideLen = 200;
      try { guideLen = guidePath.getTotalLength(); } catch (e) {}

      // 화살촉
      const rad = (cSpec.arrowTip.angleDeg * Math.PI) / 180;
      const hx = cSpec.arrowTip.x;
      const hy = cSpec.arrowTip.y;
      const headLen = 19;
      const p1 = [hx - headLen * Math.cos(rad - 0.5), hy - headLen * Math.sin(rad - 0.5)];
      const p2 = [hx - headLen * Math.cos(rad + 0.5), hy - headLen * Math.sin(rad + 0.5)];
      const headNode = rc.polygon([[hx, hy], p1, p2], {
        stroke: cSpec.color,
        fill: cSpec.color,
        fillStyle: "solid",
        strokeWidth: 2.5,
        roughness: 1.1,
        seed: 600 + idx
      });
      headNode.style.opacity = "0";
      g.appendChild(headNode);

      // 연결 라벨 알약
      let labelEl = null;
      if (cSpec.label && cSpec.labelPos) {
        labelEl = document.createElementNS(SVG_NS, "g");
        const lw = Math.max(126, cSpec.label.length * 18 + 28);
        const bg = rc.rectangle(cSpec.labelPos.x - lw / 2, cSpec.labelPos.y - 20, lw, 36, {
          stroke: cSpec.color,
          strokeWidth: 2,
          fill: "#FDFBF7",
          fillStyle: "solid",
          roughness: 1.0,
          seed: 700 + idx
        });
        labelEl.appendChild(bg);
        const txt = document.createElementNS(SVG_NS, "text");
        txt.setAttribute("x", String(cSpec.labelPos.x));
        txt.setAttribute("y", String(cSpec.labelPos.y + 5));
        txt.setAttribute("text-anchor", "middle");
        txt.setAttribute("font-family", "'Gaegu', 'Noto Sans KR', sans-serif");
        txt.setAttribute("font-size", "22");
        txt.setAttribute("font-weight", "700");
        txt.setAttribute("fill", cSpec.color);
        txt.textContent = cSpec.label;
        labelEl.appendChild(txt);
        labelEl.style.opacity = "0";
        g.appendChild(labelEl);
      }

      // 실시간 신호 패킷 도트
      const packetDot = document.createElementNS(SVG_NS, "circle");
      packetDot.setAttribute("r", "6.5");
      packetDot.setAttribute("fill", cSpec.color);
      packetDot.setAttribute("stroke", "#FFFFFF");
      packetDot.setAttribute("stroke-width", "2.2");
      packetDot.style.opacity = "0";
      g.appendChild(packetDot);

      return { spec: cSpec, group: g, curveStrokes, guidePath, guideLen, headNode, labelEl, packetDot };
    });

    // 4. Rough-Notation 스타일 형광펜 서클/박스/언더라인 콜아웃 사전 빌드
    const runtimeAnnotations = SPEC.annotations.map((aSpec, idx) => {
      const targetLayer = aSpec.kind === "highlight-box" ? annoBackLayer : annoFrontLayer;
      const g = document.createElementNS(SVG_NS, "g");
      g.style.display = "none";
      targetLayer.appendChild(g);

      let strokeItems = [];
      let tagGroup = null;

      if (aSpec.kind === "circle-loop") {
        const loop = rc.ellipse(aSpec.x + aSpec.w / 2, aSpec.y + aSpec.h / 2, aSpec.w, aSpec.h, {
          stroke: aSpec.color,
          strokeWidth: 5.2,
          roughness: 1.9,
          bowing: 1.6,
          seed: 800 + idx * 11
        });
        g.appendChild(loop);
        strokeItems = Array.from(loop.querySelectorAll("path")).map(prepStrokePath);
      } else if (aSpec.kind === "highlight-box") {
        const box = rc.rectangle(aSpec.x, aSpec.y, aSpec.w, aSpec.h, {
          stroke: aSpec.color,
          strokeWidth: 3.5,
          fill: aSpec.color,
          fillStyle: "hachure",
          fillWeight: 3.2,
          hachureGap: 10,
          roughness: 1.6,
          seed: 850 + idx * 11
        });
        box.style.opacity = "0.42";
        g.appendChild(box);
        strokeItems = Array.from(box.querySelectorAll("path")).map(prepStrokePath);
      } else if (aSpec.kind === "underline") {
        const ul = rc.line(aSpec.x, aSpec.y, aSpec.x + aSpec.w, aSpec.y, {
          stroke: aSpec.color,
          strokeWidth: 7.5,
          roughness: 1.5,
          seed: 900 + idx * 11
        });
        ul.style.opacity = "0.78";
        g.appendChild(ul);
        strokeItems = Array.from(ul.querySelectorAll("path")).map(prepStrokePath);
      }

      if (aSpec.tagText) {
        tagGroup = document.createElementNS(SVG_NS, "g");
        const tw = Math.max(130, aSpec.tagText.length * 16 + 28);
        const tx = aSpec.x + aSpec.w / 2;
        const ty = aSpec.tagPos === "bottom" ? aSpec.y + aSpec.h + 18 : aSpec.y - 18;
        const pill = document.createElementNS(SVG_NS, "rect");
        pill.setAttribute("x", String(tx - tw / 2));
        pill.setAttribute("y", String(ty - 18));
        pill.setAttribute("width", String(tw));
        pill.setAttribute("height", "32");
        pill.setAttribute("rx", "16");
        pill.setAttribute("fill", aSpec.color);
        pill.setAttribute("stroke", "#1E293B");
        pill.setAttribute("stroke-width", "2");
        tagGroup.appendChild(pill);

        const tNode = document.createElementNS(SVG_NS, "text");
        tNode.setAttribute("x", String(tx));
        tNode.setAttribute("y", String(ty + 4));
        tNode.setAttribute("text-anchor", "middle");
        tNode.setAttribute("font-family", "'Noto Sans KR', sans-serif");
        tNode.setAttribute("font-size", "16");
        tNode.setAttribute("font-weight", "900");
        tNode.setAttribute("fill", "#FFFFFF");
        tNode.textContent = aSpec.tagText;
        tagGroup.appendChild(tNode);
        tagGroup.style.opacity = "0";
        g.appendChild(tagGroup);
      }

      return { spec: aSpec, group: g, strokeItems, tagGroup };
    });

    // 엔티티 내 스트로크 배열을 진행률 p ∈ [0,1] 로 순차 드로잉하고 현재 활성 펜 끝점을 반환
    function applySequentialStrokes(strokes, p) {
      const n = strokes.length;
      if (n === 0) return null;
      const clamped = clamp01(p);
      const scaled = clamped * n;
      let activeTip = null;

      for (let i = 0; i < n; i++) {
        const item = strokes[i];
        const localP = clamp01(scaled - i);
        item.el.style.strokeDashoffset = String(item.len * (1 - localP));

        if (localP > 0 && localP < 1 && !activeTip) {
          try {
            const dist = localP * item.len;
            const pt = item.el.getPointAtLength(dist);
            const pt2 = item.el.getPointAtLength(Math.min(item.len, dist + 4));
            const angleDeg = (Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180) / Math.PI;
            activeTip = { x: pt.x, y: pt.y, angleDeg, color: item.color || SPEC.palette.ink };
          } catch (e) {}
        }
      }
      return activeTip;
    }

    // Variant 전체 진행률 drawProg ∈ [0,1] 에 따른 3-Phase 핸드드로잉 적용
    function applyVariantDrawProgress(vObj, drawProg) {
      let localPen = null;

      if (drawProg >= 0.999) {
        vObj.outlineStrokes.forEach(s => { s.el.style.strokeDashoffset = "0"; });
        vObj.hachureStrokes.forEach(s => { s.el.style.strokeDashoffset = "0"; });
        vObj.washItems.forEach(w => { w.el.style.opacity = String(w.maxOpacity); });
        vObj.detailItems.forEach(d => { d.style.opacity = "1"; });
        vObj.labelGroup.style.opacity = "1";
        return null;
      }

      // Phase A (0.00 -> 0.64): 진짜 외곽선 펜 스케치
      const outlineP = clamp01(drawProg / 0.64);
      const tipA = applySequentialStrokes(vObj.outlineStrokes, outlineP);

      // Phase B (0.46 -> 0.90): 사선 마커 해칭 + 파스텔 워시 채색
      const hachureP = clamp01((drawProg - 0.46) / 0.44);
      const tipB = applySequentialStrokes(vObj.hachureStrokes, hachureP);
      const washP = easeOutQuintish(clamp01((drawProg - 0.52) / 0.38));
      vObj.washItems.forEach(w => {
        w.el.style.opacity = String(w.maxOpacity * washP);
      });

      // Phase C (0.76 -> 1.00): 표정 디테일 & 손글씨 한글 라벨
      const detailP = easeOutQuintish(clamp01((drawProg - 0.72) / 0.22));
      vObj.detailItems.forEach(d => { d.style.opacity = String(detailP); });
      const labelP = easeOutQuintish(clamp01((drawProg - 0.80) / 0.20));
      vObj.labelGroup.style.opacity = String(labelP);

      localPen = tipA || tipB;
      return localPen;
    }

    let lastValidPen = { x: 960, y: 540, angleDeg: 0, color: SPEC.palette.accentSecondary, lastTime: -10 };

    // ========================================================
    // 핵심 결정론적 타임라인 함수: window.seekToTime(t)
    // ========================================================
    window.seekToTime = function(rawT) {
      const t = Math.max(0, Math.min(rawT, SPEC.totalDuration));

      // 1. 진행 바 및 챕터 헤더 업데이트
      progFill.style.width = ((t / SPEC.totalDuration) * 100).toFixed(2) + "%";

      let activeChap = SPEC.chapters[0];
      for (const ch of SPEC.chapters) {
        if (t >= ch.startTime && t <= ch.endTime + 0.05) {
          activeChap = ch;
          break;
        }
      }
      if (activeChap) {
        hdrStep.textContent = activeChap.stepBadge;
        hdrChapter.textContent = activeChap.title;
        if (activeChap.focusZone) {
          const fz = activeChap.focusZone;
          spotlightEl.style.background =
            "radial-gradient(circle " + fz.radius + "px at " + fz.cx + "px " + fz.cy + "px, rgba(255,255,255,0.45) 0%, rgba(253,251,247,0.0) 65%, rgba(15,23,42,0.035) 100%)";
        } else {
          spotlightEl.style.background = "none";
        }
      }

      // 2. 자막 업데이트 (핵심 키워드 형광펜 마크업)
      let activeCue = null;
      for (const cue of SPEC.subtitles) {
        if (t >= cue.start && t < cue.end + 0.02) {
          activeCue = cue;
          break;
        }
      }
      if (activeCue) {
        let htmlTxt = activeCue.text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        if (activeCue.highlightKeywords) {
          for (const kw of activeCue.highlightKeywords) {
            const safeKw = kw.replace(/[.*+?^$\${}()|[\\]\\\\]/g, "\\\\$&");
            htmlTxt = htmlTxt.replace(new RegExp(safeKw, "g"), '<span class="v3-kw-mark">' + kw + '</span>');
          }
        }
        subText.innerHTML = htmlTxt;
      }

      let activeWorldPen = null;

      // 3. 모든 엔티티 타임라인 평가 (Strict Zero Pre-Render Pop)
      for (const seg of SPEC.timeline) {
        const rEnt = runtimeEntities[seg.entityId];
        if (!rEnt) continue;

        if (t < seg.drawStart || (seg.hideAt !== undefined && t >= seg.hideAt)) {
          rEnt.rootGroup.style.display = "none";
          continue;
        }

        rEnt.rootGroup.style.display = "block";

        let curX = rEnt.meta.position.x;
        let curY = rEnt.meta.position.y;
        let curScale = 1.0;
        let curOpacity = 1.0;
        let curVariantName = seg.initialVariant;
        let drawProg = clamp01((t - seg.drawStart) / Math.max(0.1, seg.drawEnd - seg.drawStart));

        if (seg.transitions) {
          for (const tr of seg.transitions) {
            if (t >= tr.startTime) {
              const trP = easeOutQuintish(clamp01((t - tr.startTime) / Math.max(0.05, tr.endTime - tr.startTime)));
              if (tr.toX !== undefined) curX = curX + (tr.toX - curX) * trP;
              if (tr.toY !== undefined) curY = curY + (tr.toY - curY) * trP;
              if (tr.toScale !== undefined) curScale = curScale + (tr.toScale - curScale) * trP;
              if (tr.toOpacity !== undefined) curOpacity = curOpacity + (tr.toOpacity - curOpacity) * trP;
              if (tr.toVariant && t >= tr.startTime) {
                curVariantName = tr.toVariant;
                if (tr.reDrawDuration && t < tr.startTime + tr.reDrawDuration) {
                  drawProg = clamp01((t - tr.startTime) / tr.reDrawDuration);
                } else {
                  drawProg = 1.0;
                }
              }
            }
          }
        }

        if (curOpacity <= 0.01) {
          rEnt.rootGroup.style.display = "none";
          continue;
        }

        // 활성 Variant만 표시
        for (const [vn, vObj] of Object.entries(rEnt.variants)) {
          vObj.group.style.display = vn === curVariantName ? "block" : "none";
        }

        const activeV = rEnt.variants[curVariantName];
        if (!activeV) continue;

        const w = activeV.spec.width;
        const h = activeV.spec.height;
        const topLeftX = curX - (w * curScale) / 2;
        const topLeftY = curY - (h * curScale) / 2;

        rEnt.rootGroup.setAttribute(
          "transform",
          "translate(" + topLeftX.toFixed(1) + "," + topLeftY.toFixed(1) + ") scale(" + curScale.toFixed(3) + ")"
        );
        rEnt.rootGroup.style.opacity = curOpacity.toFixed(3);

        const localTip = applyVariantDrawProgress(activeV, drawProg);
        if (localTip && drawProg > 0 && drawProg < 0.995) {
          activeWorldPen = {
            x: topLeftX + localTip.x * curScale,
            y: topLeftY + localTip.y * curScale,
            angleDeg: localTip.angleDeg,
            color: localTip.color
          };
        }
      }

      // 4. 손그림 연결 화살표 & 신호 패킷 업데이트
      for (const rcConn of runtimeConnectors) {
        const cs = rcConn.spec;
        if (t < cs.drawStart || (cs.hideAt !== undefined && t >= cs.hideAt)) {
          rcConn.group.style.display = "none";
          continue;
        }
        rcConn.group.style.display = "block";
        const cp = clamp01((t - cs.drawStart) / Math.max(0.1, cs.drawEnd - cs.drawStart));
        const cTip = applySequentialStrokes(rcConn.curveStrokes, cp);
        rcConn.headNode.style.opacity = cp > 0.82 ? String(clamp01((cp - 0.82) / 0.18)) : "0";
        if (rcConn.labelEl) {
          rcConn.labelEl.style.opacity = cp > 0.55 ? String(clamp01((cp - 0.55) / 0.35)) : "0";
        }

        if (cTip && cp < 0.98 && !activeWorldPen) {
          activeWorldPen = { x: cTip.x, y: cTip.y, angleDeg: cTip.angleDeg, color: cs.color };
        }

        if (cs.pulsePacket && cp >= 0.99 && rcConn.guideLen > 10) {
          const cycle = ((t - cs.drawEnd) * 0.75) % 1;
          try {
            const pPt = rcConn.guidePath.getPointAtLength(cycle * rcConn.guideLen);
            rcConn.packetDot.setAttribute("cx", pPt.x.toFixed(1));
            rcConn.packetDot.setAttribute("cy", pPt.y.toFixed(1));
            rcConn.packetDot.style.opacity = "0.95";
          } catch (e) {}
        } else {
          rcConn.packetDot.style.opacity = "0";
        }
      }

      // 5. Rough-Notation 콜아웃 업데이트
      for (const rAnno of runtimeAnnotations) {
        const as = rAnno.spec;
        if (t < as.drawStart || (as.hideAt !== undefined && t >= as.hideAt)) {
          rAnno.group.style.display = "none";
          continue;
        }
        rAnno.group.style.display = "block";
        const ap = clamp01((t - as.drawStart) / Math.max(0.1, as.drawEnd - as.drawStart));
        const aTip = applySequentialStrokes(rAnno.strokeItems, ap);
        if (rAnno.tagGroup) {
          rAnno.tagGroup.style.opacity = ap > 0.5 ? String(clamp01((ap - 0.5) / 0.4)) : "0";
        }
        if (aTip && ap < 0.98 && !activeWorldPen) {
          activeWorldPen = { x: aTip.x, y: aTip.y, angleDeg: aTip.angleDeg, color: as.color };
        }
      }

      // 6. 펜촉 물리(Pen-Nib Physics): 드로잉 중에는 끝점 밀착 + 접선 기울기, 유휴 구간에는 리프트 & 페이드아웃!
      if (activeWorldPen) {
        const tilt = Math.max(-14, Math.min(14, activeWorldPen.angleDeg * 0.14));
        const px = activeWorldPen.x - 8;
        const py = activeWorldPen.y - 108;
        penRig.style.opacity = "1";
        penRig.style.transform = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) rotate(" + tilt.toFixed(1) + "deg) scale(1)";
        penBand.setAttribute("fill", activeWorldPen.color);
        penDot.setAttribute("fill", activeWorldPen.color);
        lastValidPen = { ...activeWorldPen, lastTime: t };
      } else {
        const idleDt = t - lastValidPen.lastTime;
        if (idleDt >= 0 && idleDt < 0.28) {
          const liftP = idleDt / 0.28;
          const px = lastValidPen.x - 8 + liftP * 22;
          const py = lastValidPen.y - 108 - liftP * 28;
          penRig.style.opacity = (1 - liftP).toFixed(2);
          penRig.style.transform = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) rotate(-8deg) scale(" + (1 + liftP * 0.08).toFixed(3) + ")";
        } else {
          penRig.style.opacity = "0";
        }
      }
    };

    window.getDuration = function() {
      return SPEC.totalDuration;
    };

    // 반응형 스케일링 (일반 브라우저 열람 시 창 크기에 맞춤, 1920x1080 캡처 시 정확히 scale(1))
    function fitViewportIfNeeded() {
      const shell = document.getElementById("viewport-shell");
      if (!shell) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw === 1920 && vh === 1080) {
        shell.style.transform = "none";
        return;
      }
      const s = Math.min(vw / 1920, vh / 1080);
      const ox = Math.max(0, (vw - 1920 * s) / 2);
      const oy = Math.max(0, (vh - 1080 * s) / 2);
      document.body.style.width = vw + "px";
      document.body.style.height = vh + "px";
      shell.style.transform = "translate(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
    }

    // 웹 단독 열람 시 인터랙티브 플레이어 활성화 (Puppeteer 캡처 모드에서는 비활성)
    function setupInteractiveHUD() {
      if (navigator.webdriver || window.__headlessRender) return;
      const hud = document.getElementById("web-player-hud");
      const btn = document.getElementById("hud-play-btn");
      const scrub = document.getElementById("hud-scrub");
      const timeLbl = document.getElementById("hud-time");
      const audio = document.getElementById("hud-audio");
      if (!hud || !btn || !scrub || !audio) return;

      hud.style.display = "flex";
      let playing = false;
      let rafId = 0;
      let fallbackStart = 0;
      let useAudioClock = false;

      function tick() {
        if (!playing) return;
        const cur = useAudioClock ? audio.currentTime : (performance.now() - fallbackStart) / 1000;
        if (cur >= SPEC.totalDuration) {
          playing = false;
          btn.textContent = "↺ REPLAY";
          window.seekToTime(SPEC.totalDuration);
          return;
        }
        window.seekToTime(cur);
        scrub.value = String(cur);
        timeLbl.textContent = cur.toFixed(1) + "s / " + SPEC.totalDuration.toFixed(1) + "s";
        rafId = requestAnimationFrame(tick);
      }

      btn.addEventListener("click", () => {
        if (playing) {
          playing = false;
          audio.pause();
          cancelAnimationFrame(rafId);
          btn.textContent = "▶ PLAY";
        } else {
          if (parseFloat(scrub.value) >= SPEC.totalDuration - 0.1) {
            scrub.value = "0";
            audio.currentTime = 0;
          }
          const startAt = parseFloat(scrub.value) || 0;
          audio.currentTime = startAt;
          audio.play().then(() => {
            useAudioClock = true;
          }).catch(() => {
            useAudioClock = false;
            fallbackStart = performance.now() - startAt * 1000;
          });
          playing = true;
          btn.textContent = "⏸ PAUSE";
          rafId = requestAnimationFrame(tick);
        }
      });

      scrub.addEventListener("input", () => {
        const v = parseFloat(scrub.value) || 0;
        if (useAudioClock) audio.currentTime = v;
        else fallbackStart = performance.now() - v * 1000;
        window.seekToTime(v);
        timeLbl.textContent = v.toFixed(1) + "s / " + SPEC.totalDuration.toFixed(1) + "s";
      });
    }

    window.addEventListener("resize", fitViewportIfNeeded);

    Promise.resolve(document.fonts ? document.fonts.ready : null).then(() => {
      fitViewportIfNeeded();
      window.seekToTime(0);
      setupInteractiveHUD();
      window.__isReady = true;
    });
  })();
  </script>
</body>
</html>`;
  }

  private async captureFramesAndEncodeMP4(
    htmlPath: string,
    audioPath: string,
    outputPath: string,
    allFramesDir: string,
    transFramesDir: string,
    duration: number,
    fps: number,
    transitionTimestamps: number[]
  ): Promise<Record<string, string>> {
    const totalFrames = Math.ceil(duration * fps);
    const oneSecFrames = new Set<number>();
    for (let s = 0; s <= Math.floor(duration); s++) oneSecFrames.add(s * fps);

    const transFrames = new Set<number>();
    transitionTimestamps.forEach(tp => {
      const baseF = Math.floor(tp * fps);
      for (let df = -5; df <= 5; df++) {
        const tf = baseF + df;
        if (tf >= 0 && tf < totalFrames) transFrames.add(tf);
      }
    });

    const browser: Browser = await puppeteer.launch({
      headless: true,
      protocolTimeout: 600000,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-gpu",
        "--window-size=1920,1080"
      ]
    });

    let entityMaskSvgs: Record<string, string> = {};

    try {
      const page = await browser.newPage();
      page.on("pageerror", (err: any) => console.error("[V3 Page Error]", err?.message || err));
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      await page.evaluateOnNewDocument(() => {
        (window as any).__headlessRender = true;
      });

      const fileUrl = "file://" + path.resolve(htmlPath).replace(/\\/g, "/");
      await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 45000 });
      await page.waitForFunction(() => (window as any).__isReady === true, { timeout: 30000 });

      entityMaskSvgs = await page.evaluate(() => (window as any).__getEntityMaskSvgs());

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
        "-crf", "17",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        outputPath
      ];

      const ffmpeg = spawn("ffmpeg", ffmpegArgs);
      let ffmpegErr = "";
      ffmpeg.stderr.on("data", d => { ffmpegErr += d.toString(); });
      ffmpeg.stdin.on("error", () => {});

      const ffmpegDone = new Promise<void>((resolve, reject) => {
        ffmpeg.on("close", code => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg encoding failed (${code}): ${ffmpegErr}`));
        });
        ffmpeg.on("error", reject);
      });

      for (let f = 0; f < totalFrames; f++) {
        const t = f / fps;
        await page.evaluate((sec: number) => {
          (window as any).seekToTime(sec);
        }, t);

        const buf = await page.screenshot({ type: "jpeg", quality: 93 });

        if (oneSecFrames.has(f)) {
          const sec = Math.floor(t);
          fs.writeFileSync(path.join(allFramesDir, `frame_sec_${String(sec).padStart(3, "0")}.png`), buf);
        }
        if (transFrames.has(f)) {
          fs.writeFileSync(path.join(transFramesDir, `frame_trans_${String(f).padStart(5, "0")}.png`), buf);
        }

        if (!ffmpeg.stdin.destroyed && ffmpeg.stdin.writable) {
          const ok = ffmpeg.stdin.write(buf);
          if (!ok) {
            await Promise.race([
              new Promise(res => ffmpeg.stdin.once("drain", res)),
              new Promise(res => setTimeout(res, 120))
            ]);
          }
        }
      }

      if (!ffmpeg.stdin.destroyed) ffmpeg.stdin.end();
      await ffmpegDone;
    } finally {
      await browser.close().catch(() => {});
    }

    return entityMaskSvgs;
  }

  private buildOverviewContactSheet(allFramesDir: string, duration: number, outPng: string): void {
    const maxSec = Math.max(7, Math.floor(duration) - 1);
    const sampleSecs: number[] = [];
    for (let i = 0; i < 8; i++) {
      const s = Math.min(maxSec, Math.max(1, Math.round(((i + 0.55) / 8) * maxSec)));
      sampleSecs.push(s);
    }

    const paths = sampleSecs.map(s => {
      const p = path.join(allFramesDir, `frame_sec_${String(s).padStart(3, "0")}.png`);
      return fs.existsSync(p) ? p : path.join(allFramesDir, "frame_sec_001.png");
    });

    const inputs = paths.map(p => `-i "${p}"`).join(" ");
    const filter = `
      nullsrc=size=3840x1080 [base];
      ${paths.map((_, i) => `[${i}:v] scale=960:540 [v${i}];`).join(" ")}
      [base][v0] overlay=0:0 [t0];
      [t0][v1] overlay=960:0 [t1];
      [t1][v2] overlay=1920:0 [t2];
      [t2][v3] overlay=2880:0 [t3];
      [t3][v4] overlay=0:540 [t4];
      [t4][v5] overlay=960:540 [t5];
      [t5][v6] overlay=1920:540 [t6];
      [t6][v7] overlay=2880:540
    `.replace(/\s+/g, " ").trim();

    execSync(`ffmpeg -y ${inputs} -filter_complex "${filter}" -frames:v 1 "${outPng}"`, { stdio: "pipe" });
  }

  private buildTransitionContactSheet(transDir: string, fallbackDir: string, outPng: string): void {
    let files = fs.existsSync(transDir)
      ? fs.readdirSync(transDir).filter(f => f.endsWith(".png")).sort().map(f => path.join(transDir, f))
      : [];
    if (files.length < 6) {
      files = fs.readdirSync(fallbackDir).filter(f => f.endsWith(".png")).sort().map(f => path.join(fallbackDir, f));
    }
    const picked = [0, 0.2, 0.4, 0.6, 0.8, 0.99].map(r => files[Math.min(files.length - 1, Math.floor(files.length * r))]);
    const inputs = picked.map(p => `-i "${p}"`).join(" ");
    const filter = `
      nullsrc=size=2880x720 [base];
      ${picked.map((_, i) => `[${i}:v] scale=960:360 [v${i}];`).join(" ")}
      [base][v0] overlay=0:0 [t0];
      [t0][v1] overlay=960:0 [t1];
      [t1][v2] overlay=1920:0 [t2];
      [t2][v3] overlay=0:360 [t3];
      [t3][v4] overlay=960:360 [t4];
      [t4][v5] overlay=1920:360
    `.replace(/\s+/g, " ").trim();

    execSync(`ffmpeg -y ${inputs} -filter_complex "${filter}" -frames:v 1 "${outPng}"`, { stdio: "pipe" });
  }

  private escapeHTML(s: string): string {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
}
