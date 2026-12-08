import { ExplainerAction } from "../types/schema.js";
import { ResolvedElement, ResolvedScene } from "../design/resolver.js";
import { OpenDesignTokens } from "../design/opendesign-adapter.js";
import { getVisualObject } from "./objects.js";

/**
 * ExplainMotion V1.2 Whiteboard Primitive Resolver
 * Semantic Persistence (Core, Supporting, Temporary) 및 Canvas Growth 기반 정밀 드로잉 지원
 */
export class WhiteboardPrimitiveResolver {
  /**
   * 씬 내의 모든 시각 객체(Visual Object) DOM 생성
   */
  public renderSceneDOM(scene: ResolvedScene, tokens: OpenDesignTokens): string {
    const elementsHTML = scene.elements.map(elem => this.renderVisualObjectDOM(elem, tokens)).join("\n");

    return `
      <!-- Scene Layer: ${scene.id} -->
      <div id="${scene.id}" class="explainer-scene-layer" data-scene-index="${scene.sceneIndex}" style="display: none; opacity: 0;">
        <svg class="scene-connection-svg-layer" id="connections-${scene.id}" width="1920" height="1080"></svg>
        <div class="scene-objects-container" id="objects-${scene.id}">
          ${elementsHTML}
        </div>
      </div>
    `;
  }

  /**
   * 개별 Visual Object 손그림 DOM 생성
   */
  private renderVisualObjectDOM(elem: ResolvedElement, tokens: OpenDesignTokens): string {
    const visualDef = getVisualObject(elem.type);
    const strokeColor = elem.style.highlight ? tokens.colors.accentPrimary : tokens.colors.ink;
    const accentColor = elem.style.accentColor || tokens.colors.accentSecondary;
    
    // 순수 SVG 손그림 오브젝트 렌더링
    const objectSVG = visualDef.renderSVG(elem.id, strokeColor, accentColor, elem.style.highlight);
    const persistence = elem.persistence || "supporting";
    const spatialZone = elem.spatialZone || "center";

    return `
      <div id="${elem.id}" class="visual-object-node ${elem.type}-node ${elem.style.highlight ? "highlighted-obj" : ""}" 
           data-state="entering"
           data-persistence="${persistence}"
           data-zone="${spatialZone}"
           style="left: ${elem.x}px; top: ${elem.y}px; width: ${elem.width}px; opacity: 0; transform: scale(0.92);">
        
        <!-- 손그림 오브젝트 본체 (SVG Path Stroke) -->
        <div class="visual-svg-wrapper" id="wrapper-${elem.id}">
          ${objectSVG}
        </div>

        <!-- 하단 손글씨 텍스트 라벨 (간결한 핵심 단어) -->
        <div class="visual-label-box" id="label-box-${elem.id}">
          <div class="visual-main-label">${this.escapeHTML(elem.label)}</div>
          ${elem.subLabel ? `<div class="visual-sub-label">${this.escapeHTML(elem.subLabel)}</div>` : ""}
          <svg class="label-underline-svg" width="100%" height="8" viewBox="0 0 200 8">
            <path class="underline-stroke" d="M 5 4 Q 100 7 195 3" stroke="${strokeColor}" stroke-width="2.5" fill="none" stroke-linecap="round" />
          </svg>
        </div>

        <!-- 형광펜 마커 포커스 오버레이 -->
        <svg class="visual-marker-overlay" id="marker-${elem.id}" viewBox="0 0 ${elem.width + 50} ${elem.height + 60}">
          <path class="marker-loop-path" d="" fill="none" stroke="${tokens.colors.markerHighlight}" stroke-width="10" stroke-linecap="round" opacity="0" />
        </svg>
      </div>
    `;
  }

  /**
   * 8대 Primitive에 해당하는 GSAP 타임라인 애니메이션 코드 생성
   */
  public generateTimelineScript(scene: ResolvedScene, actions: ExplainerAction[], sceneDuration: number): string {
    let script = `
    // === SCENE ${scene.sceneIndex}: ${scene.id} (Duration: ${sceneDuration}s) ===
    const tl_${scene.id.replace(/-/g, "_")} = gsap.timeline();
    `;

    // 1. 씬 진입 시: 이전 씬 레이어 전환 및 Semantic Persistence 적용
    script += `
    tl_${scene.id.replace(/-/g, "_")}.call(() => {
      transitionToScene("${scene.id}", ${scene.sceneIndex}, ${JSON.stringify(scene.title)}, ${JSON.stringify(scene.narration)});
    }, null, 0);
    `;

    // 각 액션별 애니메이션 변환
    actions.forEach((act, idx) => {
      const startTime = (act.startPercent !== undefined ? (act.startPercent / 100) * sceneDuration : idx * 2.2);
      const actionDuration = act.duration || 2.2;

      switch (act.type) {
        // 1. Introduce (손그림 펜 스케치 등장)
        case "introduce":
          script += `
          // [Primitive: Introduce] target: ${act.targetId}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            animateLiveStrokeDrawing("${act.targetId}", ${actionDuration});
          }, null, ${startTime.toFixed(2)});
          `;
          break;

        // 2. Draw (진짜 펜으로 선을 하나씩 그리는 Stroke Tracing)
        case "draw":
          script += `
          // [Primitive: Draw] target: ${act.targetId}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            animateLiveStrokeDrawing("${act.targetId}", ${actionDuration});
          }, null, ${startTime.toFixed(2)});
          `;
          break;

        // 3. Connect (손그림 연결 화살표 실시간 드로잉)
        case "connect":
          if (act.targetIdTo) {
            const labelText = act.params?.label ? JSON.stringify(act.params.label) : '""';
            const lineStyle = act.params?.lineStyle || "solid";
            const arrowDir = act.params?.arrowDirection || "forward";
            script += `
            // [Primitive: Connect] ${act.targetId} -> ${act.targetIdTo}
            tl_${scene.id.replace(/-/g, "_")}.call(() => {
              drawLiveConnectionArrow("${scene.id}", "${act.targetId}", "${act.targetIdTo}", ${labelText}, "${lineStyle}", "${arrowDir}", ${actionDuration});
            }, null, ${startTime.toFixed(2)});
            `;
          }
          break;

        // 4. Build (새로운 객체 드로잉)
        case "build":
          script += `
          // [Primitive: Build] target: ${act.targetId}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            curatedBuildObject("${act.targetId}", ${actionDuration});
          }, null, ${startTime.toFixed(2)});
          `;
          break;

        // 5. Focus (형광펜 마커 루프 및 주변 딤 처리)
        case "focus":
          const focusColor = act.params?.focusColor || "#FDE047";
          script += `
          // [Primitive: Focus] target: ${act.targetId}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            applyFluorescentMarkerFocus("${act.targetId}", "${focusColor}");
          }, null, ${startTime.toFixed(2)});
          `;
          break;

        // 6. Compare (손그림 분할선 및 VS 배지 대조)
        case "compare":
          const left = act.targetId;
          const right = act.targetIdTo || act.params?.rightTarget || "";
          const vsText = act.params?.vsLabel || "VS";
          script += `
          // [Primitive: Compare] ${left} vs ${right}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            drawLiveComparisonSplit("${scene.id}", "${left}", "${right}", "${vsText}");
          }, null, ${startTime.toFixed(2)});
          `;
          break;

        // 7. Transform (상태 모핑 및 전환 플로우)
        case "transform":
          const fromElem = act.targetId;
          const toElem = act.targetIdTo || "";
          script += `
          // [Primitive: Transform] ${fromElem} -> ${toElem}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            triggerLiveTransformMorph("${scene.id}", "${fromElem}", "${toElem}");
          }, null, ${startTime.toFixed(2)});
          `;
          break;

        // 8. Recap (완성된 전체 멘탈 모델 종합 조망)
        case "recap":
          const seq = JSON.stringify(act.params?.highlightSequence || [act.targetId]);
          script += `
          // [Primitive: Recap] sequence: ${seq}
          tl_${scene.id.replace(/-/g, "_")}.call(() => {
            executeMentalModelSynthesize("${scene.id}", ${seq});
          }, null, ${startTime.toFixed(2)});
          `;
          break;
      }
    });

    return script;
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
