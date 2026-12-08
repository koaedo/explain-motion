import { V3WhiteboardSpec } from "../types.js";

/**
 * RAG (검색 증강 생성) V3.0 True Vector Sketch & Hachure Edition
 * V2.2 대비 1:1 동일 오디오 타임라인(40.83초) 위에서:
 * - 비트맵 스크래치 마스크(source-in) 완전 폐기 -> Rough.js 멀티패스 외곽선 + 사선 마커 해칭(Hachure) 채색
 * - 얼굴 위 고정 펜 버그(Zombie Pen) 원천 해결 -> 실시간 getPointAtLength 접선 추적 & 유휴 시 리프트 아웃
 * - 무음 상태에서도 즉시 이해되는 손글씨 한글 노드 라벨 + 실시간 곡선 화살표 패킷 + Recap 하이라이트 루프
 */
export function createRagV30Spec(): V3WhiteboardSpec {
  const INK = "#1E293B";
  const COBALT = "#2563EB";
  const VERMILION = "#E84A27";
  const FOREST = "#15803D";
  const GOLD = "#F59E0B";

  return {
    version: "3.0.0",
    id: "rag_v30",
    topic: "RAG(검색 증강 생성) — 오픈북 시험 멘탈 모델",
    strategy: "Transformation + Analogy (Continuous Whiteboard Scene Graph)",
    totalDuration: 40.83,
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
        title: "닫힌 기억에만 의존하는 AI의 환각(Hallucination)",
        startTime: 0.0,
        endTime: 10.3,
        narration: "인공지능에게 최신 전문 지식을 물어보면, 과거에 외워둔 한정된 기억에만 의존해 엉뚱한 대답(환각)을 내놓습니다.",
        focusZone: { cx: 920, cy: 500, radius: 760 }
      },
      {
        sceneIndex: 2,
        stepBadge: "STEP 2/4",
        title: "[R: Retrieve] 오픈북 시험처럼 최신 지식 도서관 검색",
        startTime: 10.3,
        endTime: 20.8,
        narration: "RAG는 먼저 질문에 맞는 정답이 들어있는 최신 지식 문서를 찾아옵니다. 머리로만 풀지 않고 관련 책을 찾아보는 '오픈북 시험'과 같은 원리입니다.",
        focusZone: { cx: 940, cy: 420, radius: 720 }
      },
      {
        sceneIndex: 3,
        stepBadge: "STEP 3/4",
        title: "[A→G] 검색 문서와 질문을 묶어 근거 기반 답변 생성",
        startTime: 20.8,
        endTime: 32.0,
        narration: "찾아낸 신뢰할 수 있는 문서를 질문과 함께 묶어서 AI에게 건네주면, AI는 상상하지 않고 건네받은 문서를 보며 정확하게 요약하고 답변합니다.",
        focusZone: { cx: 1180, cy: 560, radius: 760 }
      },
      {
        sceneIndex: 4,
        stepBadge: "STEP 4/4",
        title: "완성된 RAG 멘탈 모델: 검색(R) → 증강(A) → 생성(G)",
        startTime: 32.0,
        endTime: 40.83,
        narration: "정리하자면, RAG는 검색하고(R), 근거를 더해(A), 답변을 생성하는(G) 기술입니다. AI에게 믿을 수 있는 최신 오픈북 백과사전을 쥐어주는 셈입니다.",
        focusZone: { cx: 960, cy: 480, radius: 980 }
      }
    ],
    entities: [
      // 1. 좌측 사용자 캐릭터 (X=300, Y=565)
      {
        entityId: "user_01",
        semanticRole: "user_actor",
        persistence: "CORE",
        defaultVariant: "questioning",
        position: { x: 300, y: 565 },
        bounds: { x: 130, y: 315, width: 340, height: 500 },
        activeSceneRange: [1, 4],
        zIndex: 10,
        variants: {
          questioning: {
            stateName: "questioning",
            badgeText: "Q",
            titleLabel: "최신 지식 질문자",
            accentColor: COBALT,
            width: 340,
            height: 500,
            shapes: [
              // 상체 코트 (코발트 해칭)
              {
                kind: "path",
                d: "M 95 410 C 88 320 106 250 132 230 L 208 230 C 234 250 252 320 245 410 Z",
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#60A5FA",
                washFill: "#DBEAFE",
                washOpacity: 0.55,
                fillStyle: "hachure",
                hachureGap: 7
              },
              // 칼라 브이넥 & 팔 제스처
              { kind: "cleanPath", d: "M 148 230 L 170 268 L 192 230", stroke: INK, strokeWidth: 3.2 },
              {
                kind: "path",
                d: "M 222 268 Q 278 282 316 248",
                stroke: INK,
                strokeWidth: 4.2
              },
              { kind: "circle", cx: 320, cy: 244, diameter: 24, stroke: INK, fill: "#FDBA74", washFill: "#FFEDD5", washOpacity: 0.7 },
              // 얼굴 헤드
              {
                kind: "circle",
                cx: 170,
                cy: 146,
                diameter: 126,
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#FDE68A",
                washFill: "#FEF3C7",
                washOpacity: 0.62,
                fillStyle: "hachure",
                hachureGap: 9
              },
              // 헤어 스케치
              {
                kind: "path",
                d: "M 108 136 C 105 74 195 64 232 126 C 208 98 135 96 120 142 Z",
                stroke: INK,
                fill: "#334155",
                fillStyle: "solid"
              },
              // 안경 & 눈코입
              { kind: "circle", cx: 148, cy: 148, diameter: 32, stroke: INK, strokeWidth: 2.8 },
              { kind: "circle", cx: 192, cy: 148, diameter: 32, stroke: INK, strokeWidth: 2.8 },
              { kind: "line", x1: 164, y1: 148, x2: 176, y2: 148, stroke: INK, strokeWidth: 2.8 },
              { kind: "cleanPath", d: "M 150 148 A 3 3 0 1 1 149.9 148", stroke: INK, strokeWidth: 5 },
              { kind: "cleanPath", d: "M 194 148 A 3 3 0 1 1 193.9 148", stroke: INK, strokeWidth: 5 },
              { kind: "cleanPath", d: "M 158 180 Q 170 172 182 180", stroke: INK, strokeWidth: 3.0 },
              // 말풍선 태그
              { kind: "rect", x: 226, y: 52, w: 96, h: 48, stroke: COBALT, strokeWidth: 2.6, fill: "#93C5FD", washFill: "#EFF6FF", washOpacity: 0.8, hachureGap: 8 },
              { kind: "svgText", x: 274, y: 84, text: "최신규정?", fontSize: 21, fill: COBALT }
            ]
          },
          satisfied: {
            stateName: "satisfied",
            badgeText: "OK",
            titleLabel: "검증된 답변 확인!",
            accentColor: FOREST,
            width: 340,
            height: 500,
            shapes: [
              {
                kind: "path",
                d: "M 95 410 C 88 320 106 250 132 230 L 208 230 C 234 250 252 320 245 410 Z",
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#4ADE80",
                washFill: "#DCFCE7",
                washOpacity: 0.58,
                fillStyle: "hachure",
                hachureGap: 7
              },
              { kind: "cleanPath", d: "M 148 230 L 170 268 L 192 230", stroke: INK, strokeWidth: 3.2 },
              { kind: "path", d: "M 222 264 Q 272 246 306 218", stroke: INK, strokeWidth: 4.2 },
              { kind: "circle", cx: 310, cy: 214, diameter: 24, stroke: INK, fill: "#86EFAC", washFill: "#DCFCE7", washOpacity: 0.75 },
              {
                kind: "circle",
                cx: 170,
                cy: 146,
                diameter: 126,
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#FDE68A",
                washFill: "#FEF3C7",
                washOpacity: 0.65,
                hachureGap: 9
              },
              {
                kind: "path",
                d: "M 108 136 C 105 74 195 64 232 126 C 208 98 135 96 120 142 Z",
                stroke: INK,
                fill: "#334155",
                fillStyle: "solid"
              },
              { kind: "circle", cx: 148, cy: 148, diameter: 32, stroke: INK, strokeWidth: 2.8 },
              { kind: "circle", cx: 192, cy: 148, diameter: 32, stroke: INK, strokeWidth: 2.8 },
              { kind: "line", x1: 164, y1: 148, x2: 176, y2: 148, stroke: INK, strokeWidth: 2.8 },
              { kind: "cleanPath", d: "M 140 146 Q 148 136 156 146", stroke: INK, strokeWidth: 3.2 },
              { kind: "cleanPath", d: "M 184 146 Q 192 136 200 146", stroke: INK, strokeWidth: 3.2 },
              { kind: "cleanPath", d: "M 152 175 Q 170 194 188 175", stroke: FOREST, strokeWidth: 3.6 },
              { kind: "rect", x: 226, y: 50, w: 98, h: 48, stroke: FOREST, strokeWidth: 2.8, fill: "#86EFAC", washFill: "#DCFCE7", washOpacity: 0.85, hachureGap: 8 },
              { kind: "svgText", x: 275, y: 82, text: "신뢰 완료!", fontSize: 21, fill: FOREST }
            ]
          }
        }
      },

      // 2. 중앙 상단 지식 도서관 서가 [R: Retrieve] (X=945, Y=355)
      {
        entityId: "knowledge_library",
        semanticRole: "knowledge_store",
        persistence: "CORE",
        defaultVariant: "active",
        position: { x: 945, y: 355 },
        bounds: { x: 665, y: 125, width: 560, height: 460 },
        activeSceneRange: [2, 4],
        zIndex: 8,
        variants: {
          active: {
            stateName: "active",
            badgeText: "R",
            titleLabel: "최신 지식 도서관 검색 (Retrieve)",
            accentColor: COBALT,
            width: 560,
            height: 460,
            shapes: [
              // 서가 메인 프레임
              {
                kind: "rect",
                x: 40,
                y: 26,
                w: 480,
                h: 344,
                stroke: INK,
                strokeWidth: 3.8,
                fill: "#CBD5E1",
                washFill: "#F8FAFC",
                washOpacity: 0.72,
                fillStyle: "hachure",
                hachureGap: 11
              },
              // 선반 가로대 2개
              { kind: "line", x1: 42, y1: 156, x2: 518, y2: 156, stroke: INK, strokeWidth: 3.8 },
              { kind: "line", x1: 42, y1: 282, x2: 518, y2: 282, stroke: INK, strokeWidth: 3.8 },
              // 1층 책들 (절제된 3색 마커 해칭)
              { kind: "rect", x: 68, y: 64, w: 42, h: 90, stroke: INK, fill: "#93C5FD", washFill: "#DBEAFE", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 118, y: 50, w: 46, h: 104, stroke: INK, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 172, y: 72, w: 38, h: 82, stroke: INK, fill: "#CBD5E1", washFill: "#F1F5F9", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 218, y: 56, w: 48, h: 98, stroke: INK, fill: "#FDBA74", washFill: "#FFEDD5", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 274, y: 46, w: 44, h: 108, stroke: INK, fill: "#86EFAC", washFill: "#DCFCE7", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 326, y: 62, w: 42, h: 92, stroke: INK, fill: "#93C5FD", washFill: "#DBEAFE", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 376, y: 52, w: 48, h: 102, stroke: INK, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 432, y: 66, w: 54, h: 88, stroke: INK, fill: "#CBD5E1", washFill: "#F1F5F9", washOpacity: 0.7, hachureGap: 6 },
              // 2층 책들 + 타겟 정답 문서 강조
              { kind: "rect", x: 68, y: 188, w: 44, h: 92, stroke: INK, fill: "#CBD5E1", washFill: "#F1F5F9", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 120, y: 196, w: 40, h: 84, stroke: INK, fill: "#93C5FD", washFill: "#DBEAFE", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 168, y: 178, w: 48, h: 102, stroke: INK, fill: "#86EFAC", washFill: "#DCFCE7", washOpacity: 0.7, hachureGap: 6 },
              // 검색 적중 핵심 책 (코발트+골드)
              { kind: "rect", x: 272, y: 170, w: 58, h: 110, stroke: COBALT, strokeWidth: 3.6, fill: "#60A5FA", washFill: "#DBEAFE", washOpacity: 0.85, hachureGap: 5 },
              { kind: "rect", x: 340, y: 184, w: 44, h: 96, stroke: INK, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.7, hachureGap: 6 },
              { kind: "rect", x: 392, y: 190, w: 46, h: 90, stroke: INK, fill: "#CBD5E1", washFill: "#F1F5F9", washOpacity: 0.7, hachureGap: 6 },
              // 대형 벡터 검색 돋보기
              {
                kind: "circle",
                cx: 302,
                cy: 224,
                diameter: 108,
                stroke: COBALT,
                strokeWidth: 4.8,
                fill: "#93C5FD",
                washFill: "#DBEAFE",
                washOpacity: 0.36,
                hachureGap: 9
              },
              { kind: "line", x1: 342, y1: 262, x2: 404, y2: 324, stroke: INK, strokeWidth: 7.5 },
              { kind: "svgText", x: 140, y: 340, text: "오픈북 최신 DB", fontSize: 22, fill: COBALT }
            ]
          }
        }
      },

      // 3. 중앙 하단 증강 컨텍스트 트레이 [A: Augment] (X=945, Y=705)
      {
        entityId: "document_tray_01",
        semanticRole: "augmented_tray",
        persistence: "CORE",
        defaultVariant: "active",
        position: { x: 945, y: 705 },
        bounds: { x: 755, y: 560, width: 380, height: 290 },
        activeSceneRange: [3, 4],
        zIndex: 9,
        variants: {
          active: {
            stateName: "active",
            badgeText: "A",
            titleLabel: "질문 + 근거 문서 결합 (Augment)",
            accentColor: VERMILION,
            width: 380,
            height: 290,
            shapes: [
              // 결합 프롬프트 보드
              {
                kind: "rect",
                x: 54,
                y: 24,
                w: 272,
                h: 184,
                stroke: VERMILION,
                strokeWidth: 3.6,
                fill: "#FDE047",
                washFill: "#FEF9C3",
                washOpacity: 0.72,
                fillStyle: "hachure",
                hachureGap: 7
              },
              // 내부 근거 텍스트 라인 스케치
              { kind: "line", x1: 84, y1: 68, x2: 248, y2: 68, stroke: INK, strokeWidth: 3.2 },
              { kind: "line", x1: 84, y1: 98, x2: 274, y2: 98, stroke: INK, strokeWidth: 3.2 },
              { kind: "line", x1: 84, y1: 128, x2: 218, y2: 128, stroke: INK, strokeWidth: 3.2 },
              // 질문 Q 배지 + 검증 체크 스탬프
              { kind: "circle", cx: 296, cy: 52, diameter: 52, stroke: COBALT, strokeWidth: 3, fill: "#93C5FD", washFill: "#DBEAFE", washOpacity: 0.85 },
              { kind: "svgText", x: 296, y: 60, text: "+Q", fontSize: 22, fill: COBALT },
              { kind: "circle", cx: 282, cy: 164, diameter: 48, stroke: FOREST, strokeWidth: 3, fill: "#86EFAC", washFill: "#DCFCE7", washOpacity: 0.85 },
              { kind: "cleanPath", d: "M 269 164 L 279 174 L 296 154", stroke: FOREST, strokeWidth: 3.8 },
              { kind: "svgText", x: 162, y: 174, text: "근거 팩트 첨부", fontSize: 21, fill: VERMILION }
            ]
          }
        }
      },

      // 4. 우측 AI 생성 로봇 [G: Generate] (X=1565, Y=545)
      {
        entityId: "ai_01",
        semanticRole: "ai_generator",
        persistence: "CORE",
        defaultVariant: "confused",
        position: { x: 1565, y: 545 },
        bounds: { x: 1355, y: 295, width: 420, height: 500 },
        activeSceneRange: [1, 4],
        zIndex: 10,
        variants: {
          confused: {
            stateName: "confused",
            badgeText: "LLM",
            titleLabel: "닫힌 기억 AI (환각 위험)",
            accentColor: VERMILION,
            width: 420,
            height: 500,
            shapes: [
              // 로봇 바디 & 헤드
              {
                kind: "rect",
                x: 120,
                y: 236,
                w: 180,
                h: 170,
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#FDBA74",
                washFill: "#FFEDD5",
                washOpacity: 0.58,
                hachureGap: 7
              },
              {
                kind: "rect",
                x: 105,
                y: 84,
                w: 210,
                h: 142,
                stroke: INK,
                strokeWidth: 3.8,
                fill: "#E2E8F0",
                washFill: "#FFFFFF",
                washOpacity: 0.82,
                hachureGap: 9
              },
              // 경고 안테나
              { kind: "line", x1: 210, y1: 84, x2: 210, y2: 42, stroke: INK, strokeWidth: 3.8 },
              { kind: "circle", cx: 210, cy: 30, diameter: 28, stroke: VERMILION, strokeWidth: 3.2, fill: VERMILION, washFill: "#FEE2E2", washOpacity: 0.85 },
              // 혼란스러운 눈 (@ @) & 물결 입
              { kind: "circle", cx: 164, cy: 146, diameter: 42, stroke: INK, strokeWidth: 3 },
              { kind: "circle", cx: 256, cy: 146, diameter: 42, stroke: INK, strokeWidth: 3 },
              { kind: "cleanPath", d: "M 152 146 L 176 146", stroke: VERMILION, strokeWidth: 3.8 },
              { kind: "cleanPath", d: "M 244 146 L 268 146", stroke: VERMILION, strokeWidth: 3.8 },
              { kind: "cleanPath", d: "M 176 196 Q 194 182 210 196 Q 226 210 244 196", stroke: INK, strokeWidth: 3.4 },
              // 빈 구식 메모리 슬롯
              { kind: "rect", x: 148, y: 276, w: 124, h: 74, stroke: VERMILION, strokeWidth: 2.6, fill: "#FCA5A5", washFill: "#FEF2F2", washOpacity: 0.72, hachureGap: 8 },
              { kind: "svgText", x: 210, y: 320, text: "과거기억뿐!", fontSize: 21, fill: VERMILION }
            ]
          },
          reading: {
            stateName: "reading",
            badgeText: "G",
            titleLabel: "문서 정독 및 팩트 요약 중",
            accentColor: COBALT,
            width: 420,
            height: 500,
            shapes: [
              {
                kind: "rect",
                x: 120,
                y: 236,
                w: 180,
                h: 170,
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#93C5FD",
                washFill: "#DBEAFE",
                washOpacity: 0.58,
                hachureGap: 7
              },
              {
                kind: "rect",
                x: 105,
                y: 84,
                w: 210,
                h: 142,
                stroke: INK,
                strokeWidth: 3.8,
                fill: "#E2E8F0",
                washFill: "#FFFFFF",
                washOpacity: 0.85,
                hachureGap: 9
              },
              { kind: "line", x1: 210, y1: 84, x2: 210, y2: 42, stroke: INK, strokeWidth: 3.8 },
              { kind: "circle", cx: 210, cy: 30, diameter: 28, stroke: COBALT, strokeWidth: 3.2, fill: "#60A5FA", washFill: "#DBEAFE", washOpacity: 0.85 },
              { kind: "cleanPath", d: "M 146 148 Q 164 132 182 148", stroke: INK, strokeWidth: 3.8 },
              { kind: "cleanPath", d: "M 238 148 Q 256 132 274 148", stroke: INK, strokeWidth: 3.8 },
              { kind: "cleanPath", d: "M 184 192 Q 210 208 236 192", stroke: INK, strokeWidth: 3.4 },
              // 손에 펼쳐 든 근거 문서
              { kind: "rect", x: 52, y: 278, w: 136, h: 92, stroke: VERMILION, strokeWidth: 3, fill: "#FDE047", washFill: "#FEF9C3", washOpacity: 0.82, hachureGap: 7 },
              { kind: "line", x1: 72, y1: 308, x2: 164, y2: 308, stroke: INK, strokeWidth: 2.6 },
              { kind: "line", x1: 72, y1: 332, x2: 152, y2: 332, stroke: INK, strokeWidth: 2.6 },
              { kind: "svgText", x: 120, y: 360, text: "근거 대조", fontSize: 19, fill: VERMILION }
            ]
          },
          confident: {
            stateName: "confident",
            badgeText: "G",
            titleLabel: "근거 기반 무환각 생성 (Generate)",
            accentColor: FOREST,
            width: 420,
            height: 500,
            shapes: [
              {
                kind: "rect",
                x: 120,
                y: 236,
                w: 180,
                h: 170,
                stroke: INK,
                strokeWidth: 3.6,
                fill: "#86EFAC",
                washFill: "#DCFCE7",
                washOpacity: 0.62,
                hachureGap: 7
              },
              {
                kind: "rect",
                x: 105,
                y: 84,
                w: 210,
                h: 142,
                stroke: INK,
                strokeWidth: 3.8,
                fill: "#E2E8F0",
                washFill: "#FFFFFF",
                washOpacity: 0.88,
                hachureGap: 9
              },
              { kind: "line", x1: 210, y1: 84, x2: 210, y2: 42, stroke: INK, strokeWidth: 3.8 },
              { kind: "circle", cx: 210, cy: 30, diameter: 28, stroke: FOREST, strokeWidth: 3.2, fill: "#4ADE80", washFill: "#DCFCE7", washOpacity: 0.9 },
              { kind: "cleanPath", d: "M 146 148 Q 164 130 182 148", stroke: FOREST, strokeWidth: 4 },
              { kind: "cleanPath", d: "M 238 148 Q 256 130 274 148", stroke: FOREST, strokeWidth: 4 },
              { kind: "cleanPath", d: "M 180 188 Q 210 212 240 188", stroke: INK, strokeWidth: 3.6 },
              // 완성된 정답 리포트 카드
              { kind: "rect", x: 256, y: 256, w: 126, h: 132, stroke: FOREST, strokeWidth: 3.2, fill: "#86EFAC", washFill: "#F0FDF4", washOpacity: 0.88, hachureGap: 7 },
              { kind: "line", x1: 276, y1: 290, x2: 360, y2: 290, stroke: FOREST, strokeWidth: 3 },
              { kind: "line", x1: 276, y1: 316, x2: 348, y2: 316, stroke: FOREST, strokeWidth: 3 },
              { kind: "cleanPath", d: "M 298 352 L 314 368 L 344 336", stroke: FOREST, strokeWidth: 4.2 }
            ]
          }
        }
      },

      // 5. Scene 1 임시 환각 경고 버블 (TEMPORARY: 10.3초에 완전 제거)
      {
        entityId: "temp_confusion_fx",
        semanticRole: "hallucination_warning",
        persistence: "TEMPORARY",
        defaultVariant: "active",
        position: { x: 1565, y: 205 },
        bounds: { x: 1435, y: 125, width: 260, height: 160 },
        activeSceneRange: [1, 1],
        zIndex: 14,
        variants: {
          active: {
            stateName: "active",
            titleLabel: "환각(거짓 추측) 발생!",
            accentColor: VERMILION,
            width: 260,
            height: 160,
            shapes: [
              {
                kind: "ellipse",
                cx: 130,
                cy: 56,
                w: 196,
                h: 82,
                stroke: VERMILION,
                strokeWidth: 3.4,
                fill: "#FCA5A5",
                washFill: "#FEF2F2",
                washOpacity: 0.78,
                hachureGap: 7
              },
              { kind: "svgText", x: 130, y: 65, text: "?! 엉뚱한 대답", fontSize: 24, fill: VERMILION }
            ]
          }
        }
      },

      // 6. Scene 4 최종 오픈북 골든 앵커 배지 (좌상단 오픈 스카이 X=300, Y=198 — 겹침 0%)
      {
        entityId: "golden_anchor_01",
        semanticRole: "recap_badge",
        persistence: "CORE",
        defaultVariant: "active",
        position: { x: 300, y: 198 },
        bounds: { x: 160, y: 100, width: 280, height: 196 },
        activeSceneRange: [4, 4],
        zIndex: 15,
        variants: {
          active: {
            stateName: "active",
            badgeText: "★",
            titleLabel: "오픈북 백과사전 완성",
            accentColor: GOLD,
            width: 280,
            height: 196,
            shapes: [
              {
                kind: "circle",
                cx: 140,
                cy: 72,
                diameter: 102,
                stroke: GOLD,
                strokeWidth: 4.2,
                fill: "#FDE047",
                washFill: "#FEF9C3",
                washOpacity: 0.82,
                hachureGap: 5
              },
              {
                kind: "polygon",
                points: [[112, 88], [118, 56], [140, 72], [162, 56], [168, 88]],
                stroke: INK,
                strokeWidth: 2.8,
                fill: GOLD,
                fillStyle: "hachure",
                hachureGap: 4
              },
              { kind: "line", x1: 140, y1: 10, x2: 140, y2: 20, stroke: GOLD, strokeWidth: 4 },
              { kind: "line", x1: 80, y1: 30, x2: 92, y2: 40, stroke: GOLD, strokeWidth: 4 },
              { kind: "line", x1: 200, y1: 30, x2: 188, y2: 40, stroke: GOLD, strokeWidth: 4 }
            ]
          }
        }
      }
    ],

    timeline: [
      {
        entityId: "user_01",
        drawStart: 0.25,
        drawEnd: 3.1,
        initialVariant: "questioning",
        transitions: [
          { startTime: 32.1, endTime: 32.8, toVariant: "satisfied" }
        ]
      },
      {
        entityId: "ai_01",
        drawStart: 5.0,
        drawEnd: 7.9,
        initialVariant: "confused",
        transitions: [
          // Scene 2에서 도서관 서가와 겹치지 않도록 우측으로 비켜서며 디엠퍼시스
          { startTime: 10.35, endTime: 11.1, toX: 1685, toY: 560, toScale: 0.86, toOpacity: 0.26 },
          // Scene 3에서 원위치 복귀하며 근거 문서를 읽는 모습으로 재스케치
          { startTime: 26.6, endTime: 27.2, toX: 1565, toY: 545, toScale: 1.0, toOpacity: 1.0, toVariant: "reading", reDrawDuration: 3.2 },
          // Scene 4에서 100% 확신에 찬 생성 모드로 전환
          { startTime: 32.1, endTime: 32.8, toVariant: "confident" }
        ]
      },
      {
        entityId: "temp_confusion_fx",
        drawStart: 8.0,
        drawEnd: 9.2,
        initialVariant: "active",
        hideAt: 10.3
      },
      {
        entityId: "knowledge_library",
        drawStart: 10.8,
        drawEnd: 16.4,
        initialVariant: "active"
      },
      {
        entityId: "document_tray_01",
        drawStart: 21.2,
        drawEnd: 24.8,
        initialVariant: "active"
      },
      {
        entityId: "golden_anchor_01",
        drawStart: 38.0,
        drawEnd: 40.2,
        initialVariant: "active"
      }
    ],

    connectors: [
      // Scene 1: 직접 질문 -> 닫힌 기억 AI (바운딩 박스 외부 X=1330 종료)
      {
        id: "conn_direct_ask",
        pathD: "M 480 490 Q 920 355 1330 485",
        arrowTip: { x: 1330, y: 485, angleDeg: 14 },
        label: "① 최신 질문 (근거 없음)",
        labelPos: { x: 915, y: 392 },
        color: VERMILION,
        dashed: true,
        drawStart: 3.3,
        drawEnd: 4.8,
        hideAt: 10.3,
        pulsePacket: true
      },
      // Scene 2~4: 질문 -> 지식 도서관 검색 [R]
      {
        id: "conn_retrieve_query",
        pathD: "M 475 465 Q 555 340 652 340",
        arrowTip: { x: 652, y: 340, angleDeg: 4 },
        label: "① 검색 질의 (R)",
        labelPos: { x: 560, y: 325 },
        color: COBALT,
        drawStart: 16.6,
        drawEnd: 18.2,
        pulsePacket: true
      },
      // Scene 3~4: 도서관 -> 증강 트레이 결합 [A]
      {
        id: "conn_doc_extract",
        pathD: "M 945 588 L 945 612",
        arrowTip: { x: 945, y: 612, angleDeg: 90 },
        color: COBALT,
        drawStart: 20.9,
        drawEnd: 21.15,
        pulsePacket: false
      },
      // Scene 3~4: 증강 트레이 -> AI 로봇 전달 [G]
      {
        id: "conn_augment_to_ai",
        pathD: "M 1140 695 Q 1245 675 1338 605",
        arrowTip: { x: 1338, y: 605, angleDeg: -32 },
        label: "② 질문+문서 전달 (A→G)",
        labelPos: { x: 1245, y: 695 },
        color: FOREST,
        drawStart: 25.0,
        drawEnd: 26.5,
        pulsePacket: true
      }
    ],

    annotations: [
      {
        id: "recap_loop_r",
        kind: "circle-loop",
        x: 660,
        y: 126,
        w: 570,
        h: 454,
        color: COBALT,
        tagText: "1단계 [R] 검색 (Retrieve)",
        tagPos: "top",
        drawStart: 32.4,
        drawEnd: 33.9
      },
      {
        id: "recap_loop_a",
        kind: "circle-loop",
        x: 750,
        y: 566,
        w: 390,
        h: 282,
        color: VERMILION,
        tagText: "2단계 [A] 근거 증강 (Augment)",
        tagPos: "bottom",
        drawStart: 34.3,
        drawEnd: 35.8
      },
      {
        id: "recap_loop_g",
        kind: "circle-loop",
        x: 1350,
        y: 290,
        w: 430,
        h: 506,
        color: FOREST,
        tagText: "3단계 [G] 답변 생성 (Generate)",
        tagPos: "top",
        drawStart: 36.2,
        drawEnd: 37.7
      }
    ],

    subtitles: [
      { start: 0.0, end: 4.8, text: "인공지능에게 최신 전문 지식을 물어보면,", highlightKeywords: ["최신 전문 지식"] },
      { start: 4.8, end: 10.3, text: "과거에 외워둔 한정된 기억에만 의존해 엉뚱한 대답(환각)을 내놓습니다.", highlightKeywords: ["한정된 기억", "엉뚱한 대답(환각)"] },
      { start: 10.3, end: 15.5, text: "RAG는 먼저 질문에 맞는 정답이 들어있는 최신 지식 문서를 찾아옵니다.", highlightKeywords: ["RAG", "최신 지식 문서"] },
      { start: 15.5, end: 20.8, text: "머리로만 풀지 않고 관련 책을 찾아보는 '오픈북 시험'과 같은 원리입니다.", highlightKeywords: ["'오픈북 시험'"] },
      { start: 20.8, end: 26.5, text: "찾아낸 신뢰할 수 있는 문서를 질문과 함께 묶어서 AI에게 건네주면,", highlightKeywords: ["신뢰할 수 있는 문서", "질문과 함께 묶어서"] },
      { start: 26.5, end: 32.0, text: "AI는 상상하지 않고 건네받은 문서를 보며 정확하게 요약하고 답변합니다.", highlightKeywords: ["상상하지 않고", "정확하게 요약"] },
      { start: 32.0, end: 36.5, text: "정리하자면, RAG는 검색하고(R), 근거를 더해(A), 답변을 생성하는(G) 기술입니다.", highlightKeywords: ["검색하고(R)", "근거를 더해(A)", "생성하는(G)"] },
      { start: 36.5, end: 40.83, text: "AI에게 믿을 수 있는 최신 오픈북 백과사전을 쥐어주는 셈입니다.", highlightKeywords: ["최신 오픈북 백과사전"] }
    ]
  };
}
