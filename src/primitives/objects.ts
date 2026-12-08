/**
 * ExplainMotion V1.2.1 Visual Object System
 * 다양한 설명 전략(Spatial Model, Physical Force, Network Journey, Transformation)을 지원하는 First-Class Visual Objects
 */

export interface VisualObjectDefinition {
  type: string;
  width: number;
  height: number;
  renderSVG: (id: string, color: string, accentColor: string, isHighlighted?: boolean) => string;
}

export const VISUAL_OBJECTS: Record<string, VisualObjectDefinition> = {
  // 1. Person / Actor (초보자 / 사용자 캐릭터) - 손그림 인물 스케치
  actor: {
    type: "actor",
    width: 220,
    height: 240,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg actor-svg" viewBox="0 0 220 240" width="220" height="240">
        <!-- 머리 스케치 -->
        <circle class="draw-stroke head-stroke" cx="110" cy="55" r="32" 
                stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#EFF6FF" : "#FFFFFF"}" stroke-linecap="round" />
        <!-- 친근한 눈/미소 표정 -->
        <path class="draw-stroke face-stroke" d="M 98 50 Q 102 46 106 50" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round" />
        <path class="draw-stroke face-stroke" d="M 114 50 Q 118 46 122 50" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round" />
        <path class="draw-stroke face-stroke" d="M 102 65 Q 110 74 118 65" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" />
        <!-- 몸통 및 옷 스케치 -->
        <path class="draw-stroke body-stroke" d="M 110 88 L 110 160" stroke="${color}" stroke-width="4" stroke-linecap="round" />
        <path class="draw-stroke arm-left" d="M 110 108 L 70 145" stroke="${color}" stroke-width="3.5" stroke-linecap="round" />
        <path class="draw-stroke arm-right" d="M 110 108 L 150 135 L 165 120" stroke="${accent}" stroke-width="3.5" stroke-linecap="round" />
        <!-- 다리 스케치 -->
        <path class="draw-stroke leg-left" d="M 110 160 L 80 225" stroke="${color}" stroke-width="3.5" stroke-linecap="round" />
        <path class="draw-stroke leg-right" d="M 110 160 L 140 225" stroke="${color}" stroke-width="3.5" stroke-linecap="round" />
        <!-- 물음표 또는 호기심 표시 -->
        <path class="draw-stroke question-mark" d="M 160 40 Q 175 25 165 50 Q 160 62 160 70" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" />
        <circle class="draw-stroke question-dot" cx="160" cy="80" r="2.5" fill="${accent}" />
      </svg>
    `
  },

  // 2. Brain / AI / LLM (인공지능 두뇌) - 손그림 뉴런 두뇌 스케치
  brain: {
    type: "brain",
    width: 260,
    height: 220,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg brain-svg" viewBox="0 0 260 220" width="260" height="220">
        <path class="draw-fill" d="M 130 30 C 90 30, 50 55, 50 95 C 35 105, 30 130, 45 150 C 60 170, 90 185, 130 185 C 170 185, 200 170, 215 150 C 230 130, 225 105, 210 95 C 210 55, 170 30, 130 30 Z" 
              fill="${highlighted ? "#EFF6FF" : "#F8FAFC"}" stroke="none" />
        <path class="draw-stroke brain-outline-left" 
              d="M 130 35 C 105 35, 75 48, 65 75 C 50 85, 45 110, 55 130 C 48 145, 60 168, 85 175 C 105 180, 120 175, 130 170" 
              stroke="${color}" stroke-width="3.5" fill="none" stroke-linecap="round" />
        <path class="draw-stroke brain-outline-right" 
              d="M 130 35 C 155 35, 185 48, 195 75 C 210 85, 215 110, 205 130 C 212 145, 200 168, 175 175 C 155 180, 140 175, 130 170" 
              stroke="${color}" stroke-width="3.5" fill="none" stroke-linecap="round" />
        <path class="draw-stroke brain-center" d="M 130 35 L 130 170" stroke="${color}" stroke-width="2.5" stroke-dasharray="4 4" />
        <path class="draw-stroke brain-wrinkle-1" d="M 85 80 Q 110 90 95 125 Q 115 140 110 165" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" />
        <path class="draw-stroke brain-wrinkle-2" d="M 175 80 Q 150 90 165 125 Q 145 140 150 165" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" />
        <path class="draw-stroke ai-sparkle-1" d="M 220 40 L 220 60 M 210 50 L 230 50" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round" />
        <path class="draw-stroke ai-sparkle-2" d="M 35 60 L 35 75 M 28 68 L 42 68" stroke="#F59E0B" stroke-width="2" stroke-linecap="round" />
      </svg>
    `
  },

  // 3. Database / Knowledge Vault (지식 도서관 / DB / DNS Resolver) - 손그림 실린더 스케치
  database: {
    type: "database",
    width: 260,
    height: 230,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg db-svg" viewBox="0 0 260 230" width="260" height="230">
        <ellipse class="draw-stroke db-top-1" cx="130" cy="45" rx="80" ry="24" 
                 stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#DBEAFE" : "#FFFFFF"}" />
        <path class="draw-stroke db-body-1" d="M 50 45 V 95 C 50 110, 210 110, 210 95 V 45" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#EFF6FF" : "#F8FAFC"}" stroke-linecap="round" />
        <path class="draw-stroke db-body-2" d="M 50 95 V 145 C 50 160, 210 160, 210 145 V 95" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#EFF6FF" : "#F8FAFC"}" stroke-linecap="round" />
        <path class="draw-stroke db-body-3" d="M 50 145 V 195 C 50 210, 210 210, 210 195 V 145" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#DBEAFE" : "#F8FAFC"}" stroke-linecap="round" />
        <path class="draw-stroke db-slot-1" d="M 85 75 H 175" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
        <circle class="draw-stroke db-led-1" cx="72" cy="75" r="4" fill="${accent}" />
        <path class="draw-stroke db-slot-2" d="M 85 125 H 175" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
        <circle class="draw-stroke db-led-2" cx="72" cy="125" r="4" fill="${accent}" />
        <path class="draw-stroke db-slot-3" d="M 85 175 H 175" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
        <circle class="draw-stroke db-led-3" cx="72" cy="175" r="4" fill="#10B981" />
      </svg>
    `
  },

  // 4. Documents / Book (참고 문서 / 오픈북 / 도메인) - 손그림 펼쳐진 책 & 종이 스케치
  document: {
    type: "document",
    width: 240,
    height: 200,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg doc-svg" viewBox="0 0 240 200" width="240" height="200">
        <path class="draw-stroke book-page-left" 
              d="M 120 45 C 85 30, 45 35, 30 50 L 30 160 C 45 145, 85 140, 120 155 Z" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#FEF3C7" : "#FFFFFF"}" stroke-linejoin="round" />
        <path class="draw-stroke book-page-right" 
              d="M 120 45 C 155 30, 195 35, 210 50 L 210 160 C 195 145, 155 140, 120 155 Z" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#FEF3C7" : "#FFFFFF"}" stroke-linejoin="round" />
        <path class="draw-stroke book-spine" d="M 120 45 L 120 165" stroke="${accent}" stroke-width="4" stroke-linecap="round" />
        <path class="draw-stroke text-line-1" d="M 45 75 H 105 M 45 95 H 100 M 45 115 H 90" stroke="#64748B" stroke-width="2.5" stroke-linecap="round" />
        <path class="draw-stroke text-line-2" d="M 135 75 H 195 M 135 95 H 185 M 135 115 H 190" stroke="#64748B" stroke-width="2.5" stroke-linecap="round" />
        <path class="draw-stroke text-highlight" d="M 135 95 H 185" stroke="#FDE047" stroke-width="8" opacity="0.6" stroke-linecap="round" />
      </svg>
    `
  },

  // 5. Magnifier / Search (검색 탐색기) - 손그림 돋보기 스케치
  search: {
    type: "search",
    width: 220,
    height: 200,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg search-svg" viewBox="0 0 220 200" width="220" height="200">
        <circle class="draw-stroke mag-lens" cx="95" cy="85" r="50" 
                stroke="${accent}" stroke-width="4.5" fill="${highlighted ? "#EFF6FF" : "#FFFFFF"}" />
        <path class="draw-stroke mag-glare" d="M 70 65 Q 85 50 110 55" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" />
        <path class="draw-stroke mag-handle" d="M 135 125 L 185 175" stroke="${color}" stroke-width="8" stroke-linecap="round" />
        <path class="draw-stroke search-wave-1" d="M 155 60 Q 170 85 155 110" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="4 4" />
        <path class="draw-stroke search-wave-2" d="M 175 45 Q 195 85 175 125" stroke="${accent}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-dasharray="4 4" />
      </svg>
    `
  },

  // 6. Answer / Verified Badge (정답 생성 / 검증된 배지 / IP 주소) - 손그림 리본 배지 스케치
  badge: {
    type: "badge",
    width: 240,
    height: 200,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg badge-svg" viewBox="0 0 240 200" width="240" height="200">
        <path class="draw-stroke ribbon-left" d="M 85 120 L 60 180 L 95 165 L 110 140" stroke="${color}" stroke-width="3" fill="#E2E8F0" />
        <path class="draw-stroke ribbon-right" d="M 155 120 L 180 180 L 145 165 L 130 140" stroke="${color}" stroke-width="3" fill="#E2E8F0" />
        <circle class="draw-stroke medal-circle" cx="120" cy="85" r="55" 
                stroke="${accent}" stroke-width="4.5" fill="${highlighted ? "#ECFDF5" : "#FFFFFF"}" />
        <circle class="draw-stroke medal-inner" cx="120" cy="85" r="44" 
                stroke="${accent}" stroke-width="2" stroke-dasharray="6 4" fill="none" />
        <path class="draw-stroke check-mark" d="M 95 85 L 112 102 L 148 65" 
              stroke="#10B981" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `
  },

  // 7. Hallucination / Warning (오개념 / 환각 경고 말풍선)
  card: {
    type: "card",
    width: 260,
    height: 180,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg card-svg" viewBox="0 0 260 180" width="260" height="180">
        <path class="draw-stroke bubble-outline" 
              d="M 40 40 C 20 40, 15 70, 30 90 C 15 110, 30 140, 60 140 L 40 170 L 90 140 C 130 145, 230 150, 240 100 C 250 50, 190 30, 140 35 C 100 25, 60 30, 40 40 Z" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#FFF7ED" : "#FFFFFF"}" stroke-linecap="round" stroke-linejoin="round" />
        <path class="draw-stroke warn-cross-1" d="M 115 65 L 145 95" stroke="#DC2626" stroke-width="4.5" stroke-linecap="round" />
        <path class="draw-stroke warn-cross-2" d="M 145 65 L 115 95" stroke="#DC2626" stroke-width="4.5" stroke-linecap="round" />
      </svg>
    `
  },

  // 8. Box / Envelope (결합 패키지 / 프롬프트 엔벨로프)
  box: {
    type: "box",
    width: 260,
    height: 180,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg box-svg" viewBox="0 0 260 180" width="260" height="180">
        <rect class="draw-stroke box-rect" x="30" y="35" width="200" height="120" rx="8" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#FFEDD5" : "#FFFFFF"}" />
        <path class="draw-stroke box-flap" d="M 30 35 L 130 105 L 230 35" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round" />
        <path class="draw-stroke box-bottom-fold" d="M 30 155 L 95 95 M 230 155 L 165 95" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
      </svg>
    `
  },

  // 9. Airplane / Airfoil Wing (비행기 기체 및 날개 단면) - Spatial Model / 물리 법칙 전용
  airplane: {
    type: "airplane",
    width: 320,
    height: 240,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg airplane-svg" viewBox="0 0 320 240" width="320" height="240">
        <!-- 비행기 동체 스케치 -->
        <path class="draw-stroke plane-body" 
              d="M 30 125 C 60 110, 160 105, 270 120 C 295 125, 290 135, 270 140 C 160 145, 60 140, 30 125 Z" 
              stroke="${color}" stroke-width="4" fill="${highlighted ? "#EFF6FF" : "#FFFFFF"}" stroke-linejoin="round" />
        <!-- 비행기 조종석 창문 -->
        <path class="draw-stroke plane-cockpit" d="M 245 118 Q 260 120 255 128 Z" stroke="${accent}" stroke-width="2.5" fill="#DBEAFE" />
        <!-- 상단 에어포일 날개 (곡면 날개) -->
        <path class="draw-stroke plane-wing-top" 
              d="M 130 115 C 150 65, 175 45, 185 45 C 190 45, 185 75, 170 115 Z" 
              stroke="${color}" stroke-width="3.5" fill="${highlighted ? "#DBEAFE" : "#F8FAFC"}" stroke-linejoin="round" />
        <!-- 하단 날개 (평평한 아랫면) -->
        <path class="draw-stroke plane-wing-bottom" 
              d="M 135 135 L 165 200 L 175 200 L 160 135 Z" 
              stroke="${color}" stroke-width="3" fill="#E2E8F0" />
        <!-- 꼬리 날개 (수직/수평 안정판) -->
        <path class="draw-stroke plane-tail" d="M 45 122 L 25 75 L 45 75 L 65 122 Z" stroke="${color}" stroke-width="3.5" fill="${accent}" />
        <!-- 프로펠러 / 제트 엔진 회전 스케치 -->
        <ellipse class="draw-stroke plane-engine" cx="150" cy="140" rx="20" ry="8" stroke="${accent}" stroke-width="2.5" fill="#CBD5E1" />
        <!-- 양력 발생 화살표 상향 가이드 -->
        <path class="draw-stroke lift-hint-arrow" d="M 160 40 L 160 15 M 150 25 L 160 15 L 170 25" stroke="#10B981" stroke-width="3.5" stroke-linecap="round" />
      </svg>
    `
  },

  // 10. Airfoil Wing Cross-Section (에어포일 날개 단면 & 기류선)
  wing: {
    type: "wing",
    width: 320,
    height: 220,
    renderSVG: (id: string, color: string, accent: string, highlighted = false) => `
      <svg id="svg-${id}" class="visual-object-svg wing-svg" viewBox="0 0 320 220" width="320" height="220">
        <!-- 에어포일 단면 (위는 불룩한 곡면, 아래는 평평한 면) -->
        <path class="draw-stroke airfoil-shape" 
              d="M 50 110 C 60 70, 140 60, 270 110 C 180 125, 90 125, 50 110 Z" 
              stroke="${color}" stroke-width="4" fill="${highlighted ? "#FEF3C7" : "#FFFFFF"}" stroke-linejoin="round" />
        <!-- 상단 빠른 공기 흐름 유선 (빨간색/주황색 빠른 곡선) -->
        <path class="draw-stroke air-fast-1" d="M 20 65 C 80 35, 160 30, 290 85" stroke="#EA580C" stroke-width="3" stroke-dasharray="8 4" fill="none" />
        <path class="draw-stroke air-fast-2" d="M 30 50 C 90 20, 170 15, 300 70" stroke="#EA580C" stroke-width="3" stroke-dasharray="8 4" fill="none" />
        <!-- 하단 느린 공기 흐름 유선 (파란색 느린 직선) -->
        <path class="draw-stroke air-slow-1" d="M 20 150 C 90 150, 180 150, 290 135" stroke="#2563EB" stroke-width="3" stroke-dasharray="4 6" fill="none" />
        <path class="draw-stroke air-slow-2" d="M 30 165 C 100 165, 190 165, 300 150" stroke="#2563EB" stroke-width="3" stroke-dasharray="4 6" fill="none" />
      </svg>
    `
  }
};

export function getVisualObject(type?: string): VisualObjectDefinition {
  if (!type) return VISUAL_OBJECTS["actor"];
  const key = type.toLowerCase().trim();
  return VISUAL_OBJECTS[key] || VISUAL_OBJECTS["actor"];
}
