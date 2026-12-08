import { V3WhiteboardSpec } from "../types.js";

export interface SceneTimingWindow {
  startTime: number;
  duration: number;
  audioDuration: number;
  narration: string;
}

/**
 * 이번 발표 전용 화이트보드 해설 영상 명세 (ExplainMotion V3.0)
 * 주제: 「왜 AI 발표자료는 다 비슷해 보일까? 프롬프트 슬롭을 넘어 에이전트 하네스로 그리는 법」
 * Edge-TTS 실측 오디오 길이에 100% 동기화되어 타임라인이 생성됩니다.
 */
export function createAgenticDeckV30Spec(scenes: SceneTimingWindow[]): V3WhiteboardSpec {
  const INK = "#1E293B";
  const COBALT = "#2563EB";
  const VERMILION = "#E84A27";
  const FOREST = "#15803D";
  const GOLD = "#F59E0B";

  const s1 = scenes[0];
  const s2 = scenes[1];
  const s3 = scenes[2];
  const s4 = scenes[3];
  const totalDuration = parseFloat((s4.startTime + s4.duration).toFixed(2));

  const t1End = s1.startTime + s1.duration;
  const t2Start = s2.startTime;
  const t2End = s2.startTime + s2.duration;
  const t3Start = s3.startTime;
  const t3End = s3.startTime + s3.duration;
  const t4Start = s4.startTime;

  return {
    version: "3.0.0",
    id: "agentic_deck_v30",
    topic: "AI 프롬프트 슬롭을 넘어 에이전트 하네스로 발표자료를 조립하는 원리",
    strategy: "Comparison + Construction Pipeline (Single Whiteboard Mental Model)",
    totalDuration,
    fps: 30,
    palette: {
      paperBg: "#FDFBF7",
      ink: INK,
      accentPrimary: COBALT,
      accentSecondary: VERMILION,
      accentSuccess: FOREST,
      highlighter: "#FDE047"
    },
    chapters: [
      {
        sceneIndex: 1,
        stepBadge: "STEP 1/4",
        title: "프롬프트 한 줄의 함정: 다크 네온 3단 카드(AI Slop)",
        startTime: s1.startTime,
        endTime: t1End,
        narration: s1.narration,
        focusZone: { cx: 680, cy: 520, radius: 740 }
      },
      {
        sceneIndex: 2,
        stepBadge: "STEP 2/4",
        title: "[1단계] DESIGN.md 토큰으로 타이포·여백·색상 헌법 고정",
        startTime: t2Start,
        endTime: t2End,
        narration: s2.narration,
        focusZone: { cx: 940, cy: 360, radius: 720 }
      },
      {
        sceneIndex: 3,
        stepBadge: "STEP 3/4",
        title: "[2단계] 줄글 대신 SVG 데이터 도해 & 손그림 엔진 결합",
        startTime: t3Start,
        endTime: t3End,
        narration: s3.narration,
        focusZone: { cx: 1120, cy: 560, radius: 760 }
      },
      {
        sceneIndex: 4,
        stepBadge: "STEP 4/4",
        title: "[완성] 발표자 주도 모션 & 65% 그래픽 키노트 파이프라인",
        startTime: t4Start,
        endTime: totalDuration,
        narration: s4.narration,
        focusZone: { cx: 960, cy: 480, radius: 980 }
      }
    ],
    entities: [
      // 1. 좌측: 한 줄 프롬프트 입력자 & 과거 AI 슬롭 슬라이드 (X=330, Y=535)
      {
        entityId: "prompt_origin",
        semanticRole: "input_origin",
        persistence: "CORE",
        defaultVariant: "slop_input",
        position: { x: 330, y: 535 },
        bounds: { x: 130, y: 295, width: 400, height: 480 },
        activeSceneRange: [1, 4],
        zIndex: 10,
        variants: {
          slop_input: {
            stateName: "slop_input",
            badgeText: "OLD",
            titleLabel: "한 줄 프롬프트 → 평균값 회귀",
            accentColor: VERMILION,
            width: 400,
            height: 480,
            shapes: [
              // 프롬프트 입력창
              {
                kind: "rect",
                x: 40,
                y: 36,
                w: 320,
                h: 72,
                stroke: INK,
                strokeWidth: 3.4,
                fill: "#CBD5E1",
                washFill: "#F8FAFC",
                washOpacity: 0.85,
                hachureGap: 8
              },
              { kind: "svgText", x: 200, y: 80, text: "\"발표자료 알아서 만들어줘\"", fontSize: 22, fill: INK },
              // 아래로 떨어지는 획일적 다크네온 3단 카드 모형
              {
                kind: "rect",
                x: 34,
                y: 148,
                w: 332,
                h: 236,
                stroke: VERMILION,
                strokeWidth: 3.6,
                fill: "#FCA5A5",
                washFill: "#FEF2F2",
                washOpacity: 0.72,
                hachureGap: 7
              },
              // 똑같은 3단 박스 슬롭 묘사
              { kind: "rect", x: 54, y: 196, w: 86, h: 124, stroke: INK, fill: "#CBD5E1", washFill: "#E2E8F0", washOpacity: 0.8, hachureGap: 6 },
              { kind: "rect", x: 156, y: 196, w: 86, h: 124, stroke: INK, fill: "#CBD5E1", washFill: "#E2E8F0", washOpacity: 0.8, hachureGap: 6 },
              { kind: "rect", x: 258, y: 196, w: 86, h: 124, stroke: INK, fill: "#CBD5E1", washFill: "#E2E8F0", washOpacity: 0.8, hachureGap: 6 },
              { kind: "line", x1: 68, y1: 228, x2: 126, y2: 228, stroke: INK, strokeWidth: 2.5 },
              { kind: "line", x1: 170, y1: 228, x2: 228, y2: 228, stroke: INK, strokeWidth: 2.5 },
              { kind: "line", x1: 272, y1: 228, x2: 330, y2: 228, stroke: INK, strokeWidth: 2.5 },
              { kind: "svgText", x: 200, y: 180, text: "천편일률 3단 텍스트 박스", fontSize: 20, fill: VERMILION },
              { kind: "svgText", x: 200, y: 358, text: "시선 분산 · AI 티 과다", fontSize: 21, fill: VERMILION }
            ]
          },
          structured_brief: {
            stateName: "structured_brief",
            badgeText: "NEW",
            titleLabel: "구조화된 스토리 기획안 입력",
            accentColor: COBALT,
            width: 400,
            height: 480,
            shapes: [
              {
                kind: "rect",
                x: 34,
                y: 44,
                w: 332,
                h: 336,
                stroke: COBALT,
                strokeWidth: 3.6,
                fill: "#93C5FD",
                washFill: "#EFF6FF",
                washOpacity: 0.72,
                hachureGap: 8
              },
              { kind: "rect", x: 60, y: 74, w: 280, h: 58, stroke: INK, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.82, hachureGap: 7 },
              { kind: "svgText", x: 200, y: 111, text: "1. 핵심 메시지 먼저 합의", fontSize: 22, fill: INK },
              { kind: "rect", x: 60, y: 152, w: 280, h: 58, stroke: INK, fill: "#93C5FD", washFill: "#DBEAFE", washOpacity: 0.82, hachureGap: 7 },
              { kind: "svgText", x: 200, y: 189, text: "2. 슬라이드별 시각 전략 매핑", fontSize: 22, fill: COBALT },
              { kind: "rect", x: 60, y: 230, w: 280, h: 58, stroke: INK, fill: "#86EFAC", washFill: "#DCFCE7", washOpacity: 0.82, hachureGap: 7 },
              { kind: "svgText", x: 200, y: 267, text: "3. 에이전트 역할 분리 조립", fontSize: 22, fill: FOREST },
              { kind: "svgText", x: 200, y: 344, text: "내용 기획 → 도구 위임", fontSize: 23, fill: INK }
            ]
          }
        }
      },

      // 2. 임시 경고 스탬프 (Scene 1 종료 시 클린업)
      {
        entityId: "temp_slop_stamp",
        semanticRole: "slop_warning",
        persistence: "TEMPORARY",
        defaultVariant: "active",
        position: { x: 665, y: 265 },
        bounds: { x: 545, y: 185, width: 240, height: 160 },
        activeSceneRange: [1, 1],
        zIndex: 14,
        variants: {
          active: {
            stateName: "active",
            titleLabel: "반년 전과 동일한 한계!",
            accentColor: VERMILION,
            width: 240,
            height: 160,
            shapes: [
              {
                kind: "ellipse",
                cx: 120,
                cy: 56,
                w: 192,
                h: 82,
                stroke: VERMILION,
                strokeWidth: 3.4,
                fill: "#FCA5A5",
                washFill: "#FEF2F2",
                washOpacity: 0.82,
                hachureGap: 7
              },
              { kind: "svgText", x: 120, y: 65, text: "디자인 제약 = 0!", fontSize: 24, fill: VERMILION }
            ]
          }
        }
      },

      // 3. 중앙 상단: DESIGN.md + OpenDesign 헌법 설계도 (X=940, Y=330)
      {
        entityId: "design_constitution",
        semanticRole: "design_spec",
        persistence: "CORE",
        defaultVariant: "active",
        position: { x: 940, y: 330 },
        bounds: { x: 680, y: 120, width: 520, height: 420 },
        activeSceneRange: [2, 4],
        zIndex: 9,
        variants: {
          active: {
            stateName: "active",
            badgeText: "01",
            titleLabel: "DESIGN.md + OpenDesign 취향 헌법",
            accentColor: COBALT,
            width: 520,
            height: 420,
            shapes: [
              // 블루프린트 보드
              {
                kind: "rect",
                x: 36,
                y: 24,
                w: 448,
                h: 312,
                stroke: COBALT,
                strokeWidth: 3.8,
                fill: "#93C5FD",
                washFill: "#EFF6FF",
                washOpacity: 0.74,
                hachureGap: 9
              },
              // 상단 탭 바
              { kind: "line", x1: 38, y1: 76, x2: 482, y2: 76, stroke: COBALT, strokeWidth: 3 },
              { kind: "svgText", x: 260, y: 58, text: "DESIGN.md · Visual Guardrails", fontSize: 23, fill: COBALT },
              // 3대 규격 블록 (컬러 스와치 + 타이포 스케일 + 네온 금지)
              { kind: "rect", x: 64, y: 100, w: 120, h: 102, stroke: INK, fill: "#CBD5E1", washFill: "#FFFFFF", washOpacity: 0.9, hachureGap: 7 },
              { kind: "circle", cx: 98, cy: 138, diameter: 28, stroke: INK, fill: INK, fillStyle: "solid" },
              { kind: "circle", cx: 146, cy: 138, diameter: 28, stroke: VERMILION, fill: VERMILION, fillStyle: "solid" },
              { kind: "svgText", x: 124, y: 186, text: "단일 포인트색", fontSize: 18, fill: INK },

              { kind: "rect", x: 200, y: 100, w: 124, h: 102, stroke: INK, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.85, hachureGap: 7 },
              { kind: "svgText", x: 262, y: 148, text: "Aa 72", fontSize: 30, fill: INK },
              { kind: "svgText", x: 262, y: 186, text: "명확한 위계", fontSize: 18, fill: INK },

              { kind: "rect", x: 340, y: 100, w: 118, h: 102, stroke: VERMILION, fill: "#FCA5A5", washFill: "#FEF2F2", washOpacity: 0.85, hachureGap: 7 },
              { kind: "line", x1: 368, y1: 120, x2: 430, y2: 164, stroke: VERMILION, strokeWidth: 4 },
              { kind: "line", x1: 430, y1: 120, x2: 368, y2: 164, stroke: VERMILION, strokeWidth: 4 },
              { kind: "svgText", x: 399, y: 188, text: "네온글로우 금지", fontSize: 17, fill: VERMILION },

              // 하단 비율 바
              { kind: "rect", x: 64, y: 226, w: 394, h: 78, stroke: INK, fill: "#86EFAC", washFill: "#F0FDF4", washOpacity: 0.85, hachureGap: 8 },
              { kind: "svgText", x: 261, y: 273, text: "도해 65% : 위계 25% : 여백 10%", fontSize: 24, fill: FOREST }
            ]
          }
        }
      },

      // 4. 중앙 하단: SVG 도해 + ExplainMotion 손그림 엔진 결합 (X=940, Y=705)
      {
        entityId: "graphic_motion_engine",
        semanticRole: "engine_core",
        persistence: "CORE",
        defaultVariant: "active",
        position: { x: 940, y: 705 },
        bounds: { x: 690, y: 555, width: 500, height: 295 },
        activeSceneRange: [3, 4],
        zIndex: 10,
        variants: {
          active: {
            stateName: "active",
            badgeText: "02",
            titleLabel: "SVG 정밀 차트 + ExplainMotion V3 손그림",
            accentColor: VERMILION,
            width: 500,
            height: 295,
            shapes: [
              {
                kind: "rect",
                x: 34,
                y: 20,
                w: 432,
                h: 196,
                stroke: VERMILION,
                strokeWidth: 3.6,
                fill: "#FDE047",
                washFill: "#FEFCE8",
                washOpacity: 0.78,
                hachureGap: 8
              },
              // 좌측 미니 스플라인 차트 도해
              { kind: "rect", x: 58, y: 46, w: 180, h: 138, stroke: INK, fill: "#93C5FD", washFill: "#FFFFFF", washOpacity: 0.9, hachureGap: 8 },
              { kind: "cleanPath", d: "M 76 154 Q 124 146 152 106 T 220 68", stroke: VERMILION, strokeWidth: 4.2 },
              { kind: "circle", cx: 152, cy: 106, diameter: 12, stroke: VERMILION, fill: VERMILION, fillStyle: "solid" },
              { kind: "circle", cx: 220, cy: 68, diameter: 14, stroke: COBALT, fill: COBALT, fillStyle: "solid" },
              { kind: "svgText", x: 148, y: 174, text: "SVG 데이터 차트", fontSize: 18, fill: INK },
              // 우측 미니 펜촉 스케치 보드
              { kind: "rect", x: 260, y: 46, w: 182, h: 138, stroke: INK, fill: "#86EFAC", washFill: "#FFFFFF", washOpacity: 0.9, hachureGap: 8 },
              { kind: "cleanPath", d: "M 284 134 C 310 78 362 78 392 126", stroke: COBALT, strokeWidth: 3.8 },
              { kind: "polygon", points: [[392, 126], [418, 86], [428, 96]], stroke: INK, fill: VERMILION, fillStyle: "solid" },
              { kind: "svgText", x: 351, y: 174, text: "실시간 펜 드로잉", fontSize: 18, fill: FOREST }
            ]
          }
        }
      },

      // 5. 우측: 최종 하이브리드 키노트 무대 완성본 (X=1565, Y=515)
      {
        entityId: "keynote_stage",
        semanticRole: "final_keynote",
        persistence: "CORE",
        defaultVariant: "ready",
        position: { x: 1565, y: 515 },
        bounds: { x: 1335, y: 255, width: 460, height: 520 },
        activeSceneRange: [3, 4],
        zIndex: 11,
        variants: {
          ready: {
            stateName: "ready",
            badgeText: "03",
            titleLabel: "발표자 주도 키노트 & 라이브 영상",
            accentColor: FOREST,
            width: 460,
            height: 520,
            shapes: [
              // 키노트 대형 스크린 프레임
              {
                kind: "rect",
                x: 34,
                y: 42,
                w: 392,
                h: 274,
                stroke: INK,
                strokeWidth: 4,
                fill: "#86EFAC",
                washFill: "#F0FDF4",
                washOpacity: 0.78,
                hachureGap: 8
              },
              // 스크린 내부 레이아웃 (좌 타이틀 + 우 대형 그래프/영상 플레이어)
              { kind: "rect", x: 58, y: 72, w: 120, h: 196, stroke: INK, fill: "#CBD5E1", washFill: "#FFFFFF", washOpacity: 0.9, hachureGap: 8 },
              { kind: "line", x1: 74, y1: 106, x2: 158, y2: 106, stroke: VERMILION, strokeWidth: 4 },
              { kind: "line", x1: 74, y1: 136, x2: 148, y2: 136, stroke: INK, strokeWidth: 3 },
              { kind: "svgText", x: 118, y: 224, text: "핵심 요점만!", fontSize: 19, fill: INK },

              { kind: "rect", x: 196, y: 72, w: 204, h: 196, stroke: FOREST, strokeWidth: 3.2, fill: "#93C5FD", washFill: "#EFF6FF", washOpacity: 0.88, hachureGap: 7 },
              // 재생 삼각형 심볼 + 상승 벡터
              { kind: "polygon", points: [[282, 136], [282, 192], [330, 164]], stroke: INK, strokeWidth: 3, fill: VERMILION, fillStyle: "solid" },
              { kind: "svgText", x: 298, y: 246, text: "도해 + 손그림 영상", fontSize: 20, fill: COBALT },

              // 스탠드 & 발표자 컨트롤 배지
              { kind: "line", x1: 230, y1: 316, x2: 230, y2: 374, stroke: INK, strokeWidth: 5 },
              { kind: "line", x1: 150, y1: 374, x2: 310, y2: 374, stroke: INK, strokeWidth: 5 },
              { kind: "rect", x: 92, y: 390, w: 276, h: 48, stroke: FOREST, strokeWidth: 2.8, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.88, hachureGap: 7 },
              { kind: "svgText", x: 230, y: 422, text: "수동 스텝 · 1.1초 감속 안착", fontSize: 21, fill: FOREST }
            ]
          }
        }
      }
    ],

    timeline: [
      {
        entityId: "prompt_origin",
        drawStart: s1.startTime + 0.25,
        drawEnd: s1.startTime + Math.min(4.2, s1.duration * 0.55),
        initialVariant: "slop_input",
        transitions: [
          {
            startTime: t2Start + 0.2,
            endTime: t2Start + 1.0,
            toVariant: "structured_brief",
            reDrawDuration: 2.6
          }
        ]
      },
      {
        entityId: "temp_slop_stamp",
        drawStart: s1.startTime + Math.min(4.8, s1.duration * 0.62),
        drawEnd: s1.startTime + Math.min(6.4, s1.duration * 0.82),
        initialVariant: "active",
        hideAt: t1End
      },
      {
        entityId: "design_constitution",
        drawStart: t2Start + 0.5,
        drawEnd: t2Start + Math.min(5.6, s2.duration * 0.72),
        initialVariant: "active"
      },
      {
        entityId: "graphic_motion_engine",
        drawStart: t3Start + 0.3,
        drawEnd: t3Start + Math.min(4.4, s3.duration * 0.48),
        initialVariant: "active"
      },
      {
        entityId: "keynote_stage",
        drawStart: t3Start + Math.min(5.0, s3.duration * 0.54),
        drawEnd: t3Start + Math.min(8.8, s3.duration * 0.92),
        initialVariant: "ready"
      }
    ],

    connectors: [
      {
        id: "conn_brief_to_design",
        pathD: "M 534 430 Q 600 330 668 330",
        arrowTip: { x: 668, y: 330, angleDeg: 4 },
        label: "① 기획 전달",
        labelPos: { x: 600, y: 315 },
        color: COBALT,
        drawStart: t2Start + Math.min(5.7, s2.duration * 0.74),
        drawEnd: t2Start + Math.min(7.2, s2.duration * 0.92),
        pulsePacket: true
      },
      {
        id: "conn_design_to_engine",
        pathD: "M 940 538 L 940 552",
        arrowTip: { x: 940, y: 552, angleDeg: 90 },
        color: VERMILION,
        drawStart: t3Start + 0.05,
        drawEnd: t3Start + 0.25,
        pulsePacket: false
      },
      {
        id: "conn_engine_to_stage",
        pathD: "M 1195 680 Q 1265 650 1322 585",
        arrowTip: { x: 1322, y: 585, angleDeg: -35 },
        label: "② 코드·영상 조립",
        labelPos: { x: 1262, y: 678 },
        color: FOREST,
        drawStart: t3Start + Math.min(4.5, s3.duration * 0.49),
        drawEnd: t3Start + Math.min(4.95, s3.duration * 0.53),
        pulsePacket: true
      }
    ],

    annotations: [
      {
        id: "recap_design_guard",
        kind: "circle-loop",
        x: 682,
        y: 124,
        w: 516,
        h: 410,
        color: COBALT,
        tagText: "취향 헌법 (DESIGN.md)",
        tagPos: "top",
        drawStart: t4Start + 0.4,
        drawEnd: t4Start + 1.9
      },
      {
        id: "recap_engine_craft",
        kind: "circle-loop",
        x: 692,
        y: 562,
        w: 496,
        h: 282,
        color: VERMILION,
        tagText: "65% 도해 & 손그림 엔진",
        tagPos: "bottom",
        drawStart: t4Start + 2.1,
        drawEnd: t4Start + 3.6
      },
      {
        id: "recap_live_stage",
        kind: "circle-loop",
        x: 1338,
        y: 258,
        w: 454,
        h: 510,
        color: FOREST,
        tagText: "발표자 주도 하이브리드 무대",
        tagPos: "top",
        drawStart: t4Start + 3.8,
        drawEnd: Math.min(totalDuration - 0.4, t4Start + 5.4)
      }
    ],

    subtitles: [
      {
        start: s1.startTime,
        end: t1End,
        text: s1.narration,
        highlightKeywords: ["프롬프트 한 줄", "다크 네온", "3단 텍스트 카드"]
      },
      {
        start: t2Start,
        end: t2End,
        text: s2.narration,
        highlightKeywords: ["DESIGN.md", "색상·타이포·여백", "에이전트 하네스"]
      },
      {
        start: t3Start,
        end: t3End,
        text: s3.narration,
        highlightKeywords: ["SVG 데이터 도해", "ExplainMotion 손그림 영상"]
      },
      {
        start: t4Start,
        end: totalDuration,
        text: s4.narration,
        highlightKeywords: ["읽는 문서", "보여주고 증명하는 무대"]
      }
    ]
  };
}
