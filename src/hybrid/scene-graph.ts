import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";

export type EntityPersistence = "CORE" | "SUPPORTING" | "TEMPORARY";

export interface EntityVariant {
  stateName: string;
  label: string;
  width: number;
  height: number;
  svgContent: string;
  assetPath?: string;
}

export interface SemanticEntity {
  entityId: string;
  semanticRole: string;
  label: string;
  persistence: EntityPersistence;
  currentState: string;
  variants: { [stateName: string]: EntityVariant };
  position: { x: number; y: number }; // 중심점 기준
  scale: number;
  opacity: number;
  zIndex: number;
  activeSceneRange: [number, number];
  bounds: { x: number; y: number; width: number; height: number };
}

export type EntityOpType =
  | "ADD"
  | "DRAW"
  | "KEEP"
  | "MOVE"
  | "MOVE_ASIDE"
  | "RESIZE"
  | "DEEMPHASIZE"
  | "HIGHLIGHT"
  | "TRANSFORM"
  | "HIDE"
  | "HIDE_AFTER_CONTEXT"
  | "REMOVE";

export interface EntityOperation {
  time: number; // 실행 타임스탬프 (초)
  sceneIndex: number;
  opType: EntityOpType;
  entityId: string;
  description: string;
  params?: {
    x?: number;
    y?: number;
    scale?: number;
    opacity?: number;
    targetVariant?: string;
    duration?: number;
  };
}

export interface SemanticSceneGraphState {
  topic: string;
  globalCanvas: {
    width: number;
    height: number;
    backgroundColor: string;
  };
  entities: { [entityId: string]: SemanticEntity };
  operationsTimeline: EntityOperation[];
}

export class SemanticSceneGraph {
  private state: SemanticSceneGraphState;

  constructor(topic: string = "RAG(검색 증강 생성)란 무엇인가?") {
    this.state = {
      topic,
      globalCanvas: {
        width: 1920,
        height: 1080,
        backgroundColor: "#FDFBF7"
      },
      entities: {},
      operationsTimeline: []
    };
  }

  public registerEntity(entity: SemanticEntity): void {
    this.state.entities[entity.entityId] = entity;
  }

  public addOperation(op: EntityOperation): void {
    this.state.operationsTimeline.push(op);
  }

  public getState(): SemanticSceneGraphState {
    return this.state;
  }

  /**
   * RAG 4개 씬 전체 Full Semantic Scene Graph 구축 (No Ghost Overlap, True Entity Persistence)
   */
  public buildFullRAGGraph(assetsDir: string): void {
    fs.mkdirSync(assetsDir, { recursive: true });

    // ========================================================
    // 1. Entity 1: user_01 (사용자 학생 - CORE, Variants: questioning, satisfied)
    // ========================================================
    const userSvgQuestioning = `
<svg xmlns="http://www.w3.org/2000/svg" width="380" height="520" viewBox="0 0 380 520">
  <g transform="translate(190, 320)">
    <path d="M -70 140 C -80 60 -60 -10 -40 -30 L 40 -30 C 60 -10 80 60 70 140 Z" fill="#DBEAFE" stroke="#1E293B" stroke-width="4.5" />
    <path d="M -20 -30 L 0 10 L 20 -30" stroke="#1E293B" stroke-width="3.5" fill="none" />
    <path d="M 40 0 Q 110 20 160 -10" stroke="#1E293B" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <path d="M 160 -10 Q 185 -20 195 -15 Q 185 -5 165 5" stroke="#1E293B" stroke-width="4" fill="#FEE2E2" stroke-linecap="round" />
    <circle cx="0" cy="-110" r="65" fill="#FEF3C7" stroke="#1E293B" stroke-width="4.5" />
    <path d="M -65 -120 C -70 -180 20 -190 65 -130 C 40 -160 -40 -165 -50 -110 Z" fill="#1E293B" />
    <circle cx="-22" cy="-105" r="18" fill="none" stroke="#1E293B" stroke-width="3.5" />
    <circle cx="22" cy="-105" r="18" fill="none" stroke="#1E293B" stroke-width="3.5" />
    <line x1="-4" y1="-105" x2="4" y2="-105" stroke="#1E293B" stroke-width="3.5" />
    <circle cx="-18" cy="-105" r="5" fill="#1E293B" />
    <circle cx="26" cy="-105" r="5" fill="#1E293B" />
    <path d="M -12 -70 Q 2 -55 16 -70" stroke="#1E293B" stroke-width="3.5" fill="none" stroke-linecap="round" />
  </g>
</svg>`.trim();

    const userSvgSatisfied = `
<svg xmlns="http://www.w3.org/2000/svg" width="380" height="520" viewBox="0 0 380 520">
  <g transform="translate(190, 320)">
    <path d="M -60 140 C -70 60 -50 -10 -30 -30 L 50 -30 C 70 -10 90 60 80 140 Z" fill="#DBEAFE" stroke="#1E293B" stroke-width="4.5" />
    <path d="M 50 10 Q 110 0 140 -20 Q 155 -15 150 5 Q 130 25 80 35" stroke="#1E293B" stroke-width="4" fill="#FEE2E2" stroke-linecap="round" />
    <circle cx="10" cy="-110" r="60" fill="#FEF3C7" stroke="#1E293B" stroke-width="4.5" />
    <path d="M -50 -120 C -55 -170 30 -180 70 -120 C 50 -150 -30 -150 -40 -100 Z" fill="#1E293B" />
    <circle cx="-12" cy="-105" r="16" fill="none" stroke="#1E293B" stroke-width="3.5" />
    <circle cx="32" cy="-105" r="16" fill="none" stroke="#1E293B" stroke-width="3.5" />
    <line x1="4" y1="-105" x2="16" y2="-105" stroke="#1E293B" stroke-width="3.5" />
    <circle cx="-8" cy="-105" r="4.5" fill="#1E293B" />
    <circle cx="36" cy="-105" r="4.5" fill="#1E293B" />
    <path d="M -2 -70 Q 14 -50 30 -70" stroke="#1E293B" stroke-width="3.5" fill="none" stroke-linecap="round" />
  </g>
</svg>`.trim();

    // ========================================================
    // 2. Entity 2: ai_01 (AI 로봇 - CORE, Variants: confused, reading, confident)
    // ========================================================
    const aiSvgConfused = `
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="520" viewBox="0 0 460 520">
  <g transform="translate(230, 300)">
    <rect x="-190" y="150" width="380" height="26" rx="6" fill="#FDE68A" stroke="#1E293B" stroke-width="4" />
    <rect x="-85" y="-15" width="170" height="175" rx="30" fill="#FEF3C7" stroke="#1E293B" stroke-width="4.5" />
    <rect x="-95" y="-180" width="190" height="145" rx="35" fill="#FFFFFF" stroke="#1E293B" stroke-width="5" />
    <line x1="0" y1="-180" x2="0" y2="-225" stroke="#1E293B" stroke-width="4.5" />
    <circle cx="0" cy="-235" r="14" fill="#EA580C" stroke="#1E293B" stroke-width="4" />
    <circle cx="-42" cy="-115" r="24" fill="#F8FAFC" stroke="#1E293B" stroke-width="3.5" />
    <path d="M -50 -115 L -35 -115" stroke="#1E293B" stroke-width="4" stroke-linecap="round" />
    <circle cx="42" cy="-115" r="24" fill="#F8FAFC" stroke="#1E293B" stroke-width="3.5" />
    <path d="M 35 -115 L 50 -115" stroke="#1E293B" stroke-width="4" stroke-linecap="round" />
    <path d="M -25 -65 Q 0 -45 25 -65" stroke="#1E293B" stroke-width="4" fill="none" stroke-linecap="round" />
    <g transform="translate(-100, 110)">
      <rect x="-50" y="-20" width="100" height="40" rx="4" fill="#F1F5F9" stroke="#1E293B" stroke-width="3" />
      <line x1="-30" y1="0" x2="30" y2="0" stroke="#EA580C" stroke-width="2.5" />
    </g>
  </g>
</svg>`.trim();

    const aiSvgReading = `
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="520" viewBox="0 0 460 520">
  <g transform="translate(230, 300)">
    <rect x="-190" y="150" width="380" height="26" rx="6" fill="#FDE68A" stroke="#1E293B" stroke-width="4" />
    <rect x="-85" y="-15" width="170" height="175" rx="30" fill="#FEF3C7" stroke="#1E293B" stroke-width="4.5" />
    <rect x="-95" y="-180" width="190" height="145" rx="35" fill="#FFFFFF" stroke="#1E293B" stroke-width="5" />
    <line x1="0" y1="-180" x2="0" y2="-225" stroke="#1E293B" stroke-width="4.5" />
    <circle cx="0" cy="-235" r="14" fill="#16A34A" stroke="#1E293B" stroke-width="4" />
    <path d="M -50 -125 Q -35 -145 -20 -125" stroke="#1E293B" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <path d="M 20 -125 Q 35 -145 50 -125" stroke="#1E293B" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <path d="M -20 -75 Q 0 -55 20 -75" stroke="#1E293B" stroke-width="4" fill="none" stroke-linecap="round" />
    <!-- 펼쳐진 근거 문서와 필기 펜 -->
    <g transform="translate(-100, 100)">
      <rect x="-55" y="-25" width="110" height="50" rx="6" fill="#FEF08A" stroke="#EA580C" stroke-width="3" />
      <line x1="-40" y1="-5" x2="20" y2="-5" stroke="#1E293B" stroke-width="2.5" />
      <line x1="-40" y1="10" x2="30" y2="10" stroke="#1E293B" stroke-width="2.5" />
    </g>
    <line x1="60" y1="80" x2="40" y2="120" stroke="#2563EB" stroke-width="5" stroke-linecap="round" />
  </g>
</svg>`.trim();

    const aiSvgConfident = `
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="520" viewBox="0 0 460 520">
  <g transform="translate(230, 300)">
    <rect x="-85" y="-15" width="170" height="175" rx="30" fill="#FEF3C7" stroke="#1E293B" stroke-width="4.5" />
    <rect x="-95" y="-180" width="190" height="145" rx="35" fill="#FFFFFF" stroke="#1E293B" stroke-width="5" />
    <line x1="0" y1="-180" x2="0" y2="-225" stroke="#1E293B" stroke-width="4.5" />
    <circle cx="0" cy="-235" r="14" fill="#16A34A" stroke="#1E293B" stroke-width="4" />
    <!-- 별빛 눈 (* *) -->
    <path d="M -45 -115 L -35 -115 M -40 -120 L -40 -110" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" />
    <path d="M 35 -115 L 45 -115 M 40 -120 L 40 -110" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" />
    <path d="M -25 -70 Q 0 -45 25 -70" stroke="#1E293B" stroke-width="4" fill="none" stroke-linecap="round" />
    <!-- 완성된 정답 패드 -->
    <g transform="translate(100, 40)">
      <rect x="-45" y="-55" width="90" height="110" rx="8" fill="#FFFFFF" stroke="#16A34A" stroke-width="3.5" />
      <line x1="-30" y1="-30" x2="30" y2="-30" stroke="#16A34A" stroke-width="3" stroke-linecap="round" />
      <line x1="-30" y1="-5" x2="20" y2="-5" stroke="#16A34A" stroke-width="3" stroke-linecap="round" />
      <line x1="-30" y1="20" x2="10" y2="20" stroke="#16A34A" stroke-width="3" stroke-linecap="round" />
    </g>
  </g>
</svg>`.trim();

    // ========================================================
    // 3. Entity 3: knowledge_library (도서관 서가 및 검색 돋보기 - CORE, Scene 2 도입)
    // ========================================================
    const knowledgeLibrarySvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="580" height="480" viewBox="0 0 580 480">
  <g transform="translate(290, 240)">
    <rect x="-250" y="-170" width="500" height="320" rx="12" fill="#F8FAFC" stroke="#1E293B" stroke-width="4.5" />
    <line x1="-250" y1="-45" x2="250" y2="-45" stroke="#1E293B" stroke-width="4" />
    <line x1="-250" y1="65" x2="250" y2="65" stroke="#1E293B" stroke-width="4" />
    <!-- 1층 서가 -->
    <g transform="translate(-220, -45)">
      <rect x="0" y="-90" width="38" height="90" rx="4" fill="#DBEAFE" stroke="#1E293B" stroke-width="3" />
      <rect x="44" y="-105" width="42" height="105" rx="4" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
      <rect x="92" y="-85" width="36" height="85" rx="4" fill="#E2E8F0" stroke="#1E293B" stroke-width="3" />
      <rect x="134" y="-100" width="44" height="100" rx="4" fill="#FED7AA" stroke="#1E293B" stroke-width="3" />
      <rect x="184" y="-110" width="40" height="110" rx="4" fill="#BBF7D0" stroke="#1E293B" stroke-width="3" />
      <rect x="230" y="-95" width="36" height="95" rx="4" fill="#DBEAFE" stroke="#1E293B" stroke-width="3" />
      <rect x="272" y="-108" width="42" height="108" rx="4" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
      <rect x="320" y="-95" width="46" height="95" rx="4" fill="#E2E8F0" stroke="#1E293B" stroke-width="3" />
      <rect x="372" y="-102" width="40" height="102" rx="4" fill="#BBF7D0" stroke="#1E293B" stroke-width="3" />
    </g>
    <!-- 2층 서가 -->
    <g transform="translate(-220, 65)">
      <rect x="0" y="-90" width="42" height="90" rx="4" fill="#FED7AA" stroke="#1E293B" stroke-width="3" />
      <rect x="48" y="-80" width="34" height="80" rx="4" fill="#DBEAFE" stroke="#1E293B" stroke-width="3" />
      <rect x="88" y="-100" width="44" height="100" rx="4" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
      <rect x="138" y="-95" width="38" height="95" rx="4" fill="#BBF7D0" stroke="#1E293B" stroke-width="3" />
      <rect x="182" y="-105" width="46" height="105" rx="4" fill="#E2E8F0" stroke="#1E293B" stroke-width="3" />
      <rect x="234" y="-85" width="36" height="85" rx="4" fill="#FED7AA" stroke="#1E293B" stroke-width="3" />
      <rect x="276" y="-100" width="42" height="100" rx="4" fill="#DBEAFE" stroke="#1E293B" stroke-width="3" />
      <rect x="324" y="-92" width="40" height="92" rx="4" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
      <rect x="370" y="-100" width="42" height="100" rx="4" fill="#BBF7D0" stroke="#1E293B" stroke-width="3" />
    </g>
    <!-- 대형 돋보기 (검색 액션) -->
    <g transform="translate(130, 20)">
      <circle cx="0" cy="0" r="46" fill="rgba(59, 130, 246, 0.18)" stroke="#2563EB" stroke-width="5" />
      <path d="M -24 -24 A 34 34 0 0 1 12 -30" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" fill="none" />
      <path d="M 32 32 L 70 70" stroke="#1E293B" stroke-width="7" stroke-linecap="round" />
    </g>
  </g>
</svg>`.trim();

    // ========================================================
    // 4. Entity 4: document_tray_01 (증강 컨텍스트 결합 트레이 - CORE, Scene 3 도입)
    // ========================================================
    const documentTraySvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="360" height="300" viewBox="0 0 360 300">
  <g transform="translate(180, 150)">
    <rect x="-110" y="-90" width="220" height="180" rx="14" fill="#FEF08A" stroke="#EA580C" stroke-width="4.5" />
    <line x1="-80" y1="-50" x2="60" y2="-50" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
    <line x1="-80" y1="-20" x2="70" y2="-20" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
    <line x1="-80" y1="10" x2="30" y2="10" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
    <!-- 질문 결합 태그 -->
    <g transform="translate(70, -75)">
      <circle cx="0" cy="0" r="28" fill="#DBEAFE" stroke="#2563EB" stroke-width="3" />
      <text x="0" y="9" font-family="'Noto Sans KR', sans-serif" font-size="24" font-weight="900" fill="#2563EB" text-anchor="middle">?</text>
    </g>
    <!-- 신뢰 보증 도장 -->
    <circle cx="50" cy="45" r="24" fill="#DCFCE7" stroke="#16A34A" stroke-width="2.5" />
    <path d="M 40 45 L 47 52 L 60 38" stroke="#16A34A" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  </g>
</svg>`.trim();

    // ========================================================
    // 5. Entity 5: golden_anchor_01 (최종 신뢰 골든 월계관 앵커 - CORE, Scene 4 도입)
    // ========================================================
    const goldenAnchorSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
  <g transform="translate(150, 150)">
    <circle cx="0" cy="0" r="60" fill="#FEF08A" stroke="#F59E0B" stroke-width="5.5" />
    <path d="M -45 10 C -55 -20 -30 -45 0 -45 C 30 -45 55 -20 45 10" stroke="#16A34A" stroke-width="4" fill="none" />
    <path d="M -25 15 L -20 -15 L 0 0 L 20 -15 L 25 15 Z" fill="#F59E0B" stroke="#1E293B" stroke-width="3" />
    <path d="M 0 -65 L 0 -80 M -55 -45 L -68 -55 M 55 -45 L 68 -55" stroke="#F59E0B" stroke-width="4" stroke-linecap="round" />
  </g>
</svg>`.trim();

    // ========================================================
    // 6. Temporary & Supporting Entities
    // ========================================================
    const tempConfusionSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180">
  <g transform="translate(120, 90)">
    <circle cx="0" cy="0" r="34" fill="#FEF2F2" stroke="#EA580C" stroke-width="3.5" stroke-dasharray="6 4" />
    <text x="0" y="12" font-family="'Noto Sans KR', sans-serif" font-size="34" font-weight="900" fill="#EA580C" text-anchor="middle">?</text>
    <path d="M 48 -18 C 40 -18 36 -5 44 4 C 52 13 60 4 52 -18 Z" fill="#60A5FA" stroke="#1E293B" stroke-width="2.5" />
  </g>
</svg>`.trim();

    const questionBridgeSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="160" viewBox="0 0 460 160">
  <g transform="translate(230, 80)">
    <path d="M -200 30 Q 0 -40 190 20" stroke="#2563EB" stroke-width="4.5" stroke-dasharray="10 8" fill="none" />
    <polygon points="200,24 175,12 182,32" fill="#2563EB" />
  </g>
</svg>`.trim();

    const deliveryArrowSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160" viewBox="0 0 400 160">
  <g transform="translate(200, 80)">
    <path d="M -160 30 Q 0 -30 160 20" stroke="#7C3AED" stroke-width="5" stroke-dasharray="12 8" fill="none" />
    <polygon points="170,24 145,10 152,30" fill="#7C3AED" />
  </g>
</svg>`.trim();

    // ----------------------------------------------------
    // 엔티티 등록 (충돌 방지 Global Occupancy 배정)
    // ----------------------------------------------------
    // 1. user_01: Left Zone (X: 160~540, Y: 300~820)
    this.registerEntity({
      entityId: "user_01",
      semanticRole: "user_character",
      label: "사용자 학생 캐릭터 (질문 주체)",
      persistence: "CORE",
      currentState: "questioning",
      variants: {
        questioning: { stateName: "questioning", label: "질문", width: 380, height: 520, svgContent: userSvgQuestioning },
        satisfied: { stateName: "satisfied", label: "만족", width: 380, height: 520, svgContent: userSvgSatisfied }
      },
      position: { x: 350, y: 560 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 10,
      activeSceneRange: [1, 4],
      bounds: { x: 160, y: 300, width: 380, height: 520 }
    });

    // 2. ai_01: Right Zone (X: 1320~1780, Y: 300~820)
    this.registerEntity({
      entityId: "ai_01",
      semanticRole: "ai_character",
      label: "AI 로봇 (생성 주체)",
      persistence: "CORE",
      currentState: "confused",
      variants: {
        confused: { stateName: "confused", label: "기억 혼란", width: 460, height: 520, svgContent: aiSvgConfused },
        reading: { stateName: "reading", label: "문서 정독", width: 460, height: 520, svgContent: aiSvgReading },
        confident: { stateName: "confident", label: "확신 생성", width: 460, height: 520, svgContent: aiSvgConfident }
      },
      position: { x: 1550, y: 560 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 10,
      activeSceneRange: [1, 4],
      bounds: { x: 1320, y: 300, width: 460, height: 520 }
    });

    // 3. knowledge_library: Top-Center/Right Zone (X: 680~1260, Y: 180~660) - AI와 물리적 분리!
    this.registerEntity({
      entityId: "knowledge_library",
      semanticRole: "knowledge_store",
      label: "지식 도서관 서가 및 검색 돋보기 [R: 검색]",
      persistence: "CORE",
      currentState: "active",
      variants: {
        active: { stateName: "active", label: "도서관 서가", width: 580, height: 480, svgContent: knowledgeLibrarySvg }
      },
      position: { x: 970, y: 420 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 8,
      activeSceneRange: [2, 4],
      bounds: { x: 680, y: 180, width: 580, height: 480 }
    });

    // 4. document_tray_01: Center-Bottom Zone (X: 680~1040, Y: 560~860)
    this.registerEntity({
      entityId: "document_tray_01",
      semanticRole: "augmented_tray",
      label: "질문 + 근거 문서 결합 트레이 [A: 증강]",
      persistence: "CORE",
      currentState: "active",
      variants: {
        active: { stateName: "active", label: "증강 트레이", width: 360, height: 300, svgContent: documentTraySvg }
      },
      position: { x: 860, y: 700 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 9,
      activeSceneRange: [3, 4],
      bounds: { x: 680, y: 550, width: 360, height: 300 }
    });

    // 5. golden_anchor_01: Top-Right Anchor Zone (X: 1500~1800, Y: 140~440)
    this.registerEntity({
      entityId: "golden_anchor_01",
      semanticRole: "recap_badge",
      label: "최종 신뢰 보증 골든 월계관 앵커",
      persistence: "CORE",
      currentState: "active",
      variants: {
        active: { stateName: "active", label: "골든 앵커", width: 300, height: 300, svgContent: goldenAnchorSvg }
      },
      position: { x: 1650, y: 280 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 12,
      activeSceneRange: [4, 4],
      bounds: { x: 1500, y: 130, width: 300, height: 300 }
    });

    // 6. Temporary Entities
    this.registerEntity({
      entityId: "temp_confusion_fx",
      semanticRole: "reaction_accent",
      label: "임시 혼란 땀방울/물음표",
      persistence: "TEMPORARY",
      currentState: "active",
      variants: {
        active: { stateName: "active", label: "물음표 활성", width: 240, height: 180, svgContent: tempConfusionSvg }
      },
      position: { x: 1550, y: 220 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 15,
      activeSceneRange: [1, 1],
      bounds: { x: 1430, y: 130, width: 240, height: 180 }
    });

    this.registerEntity({
      entityId: "question_bridge",
      semanticRole: "interaction_bridge",
      label: "질문 전달 호선",
      persistence: "SUPPORTING",
      currentState: "active",
      variants: {
        active: { stateName: "active", label: "호선 활성", width: 460, height: 160, svgContent: questionBridgeSvg }
      },
      position: { x: 880, y: 480 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 5,
      activeSceneRange: [1, 1],
      bounds: { x: 650, y: 400, width: 460, height: 160 }
    });

    this.registerEntity({
      entityId: "delivery_arrow",
      semanticRole: "delivery_arrow",
      label: "AI에게 참고 자료 전달 화살표",
      persistence: "SUPPORTING",
      currentState: "active",
      variants: {
        active: { stateName: "active", label: "전달 화살표", width: 400, height: 160, svgContent: deliveryArrowSvg }
      },
      position: { x: 1180, y: 620 },
      scale: 1.0,
      opacity: 1.0,
      zIndex: 6,
      activeSceneRange: [3, 3],
      bounds: { x: 980, y: 540, width: 400, height: 160 }
    });

    // ----------------------------------------------------
    // Operations Timeline 구축
    // ----------------------------------------------------
    // [Scene 1: 0.0s ~ 10.3s]
    this.addOperation({ time: 0.2, sceneIndex: 1, opType: "ADD", entityId: "user_01", description: "학생 캐릭터 캔버스 추가" });
    this.addOperation({ time: 0.3, sceneIndex: 1, opType: "DRAW", entityId: "user_01", description: "학생 스케치 (2.8s)", params: { duration: 2.8 } });
    this.addOperation({ time: 3.2, sceneIndex: 1, opType: "ADD", entityId: "question_bridge", description: "질문 호선 추가" });
    this.addOperation({ time: 4.8, sceneIndex: 1, opType: "ADD", entityId: "ai_01", description: "외운 기억 AI 로봇 추가" });
    this.addOperation({ time: 5.0, sceneIndex: 1, opType: "DRAW", entityId: "ai_01", description: "AI 로봇 스케치 (2.8s)", params: { duration: 2.8 } });
    this.addOperation({ time: 8.0, sceneIndex: 1, opType: "ADD", entityId: "temp_confusion_fx", description: "임시 혼란 땀방울 노출" });

    // [Scene 1 -> 2 Transition: 10.3s]
    this.addOperation({ time: 10.3, sceneIndex: 2, opType: "REMOVE", entityId: "temp_confusion_fx", description: "임시 혼란 땀방울 완전 삭제" });
    this.addOperation({ time: 10.3, sceneIndex: 2, opType: "HIDE", entityId: "question_bridge", description: "질문 호선 숨김" });
    this.addOperation({ time: 10.4, sceneIndex: 2, opType: "KEEP", entityId: "user_01", description: "학생 캐릭터 좌측 100% 지속" });
    // AI 로봇을 도서관 영역과 겹치지 않게 우측 가장자리로 부드럽게 MOVE_ASIDE + DEEMPHASIZE!
    this.addOperation({ time: 10.4, sceneIndex: 2, opType: "MOVE_ASIDE", entityId: "ai_01", description: "AI 로봇 우측 가장자리 이동 및 Dim (Ghost Overlap 방지)", params: { x: 1680, y: 560, opacity: 0.25, scale: 0.85 } });

    // [Scene 2: 10.5s ~ 20.8s]
    this.addOperation({ time: 10.6, sceneIndex: 2, opType: "ADD", entityId: "knowledge_library", description: "중앙 지식 도서관 서가 및 검색 돋보기 추가" });
    this.addOperation({ time: 10.8, sceneIndex: 2, opType: "DRAW", entityId: "knowledge_library", description: "도서관 서가 스케치 (5.5s)", params: { duration: 5.5 } });

    // [Scene 2 -> 3 Transition: 20.8s]
    this.addOperation({ time: 20.8, sceneIndex: 3, opType: "KEEP", entityId: "knowledge_library", description: "지식 도서관 서가 상단 우측 유지" });
    this.addOperation({ time: 20.9, sceneIndex: 3, opType: "TRANSFORM", entityId: "ai_01", description: "AI 로봇 원위치 복귀 및 reading 모드로 변환", params: { x: 1550, y: 560, opacity: 1.0, scale: 1.0, targetVariant: "reading" } });

    // [Scene 3: 21.0s ~ 32.0s]
    this.addOperation({ time: 21.0, sceneIndex: 3, opType: "ADD", entityId: "document_tray_01", description: "중앙 하단에 증강 컨텍스트 결합 트레이 추가" });
    this.addOperation({ time: 21.2, sceneIndex: 3, opType: "DRAW", entityId: "document_tray_01", description: "결합 트레이 스케치 (3.5s)", params: { duration: 3.5 } });
    this.addOperation({ time: 25.0, sceneIndex: 3, opType: "ADD", entityId: "delivery_arrow", description: "AI에게 참고 자료 전달 화살표 노출" });
    this.addOperation({ time: 27.0, sceneIndex: 3, opType: "DRAW", entityId: "ai_01", description: "문서를 보며 작성하는 똑똑한 AI 로봇 스케치 (3.5s)", params: { duration: 3.5 } });

    // [Scene 3 -> 4 Transition: 32.0s]
    this.addOperation({ time: 32.0, sceneIndex: 4, opType: "HIDE", entityId: "delivery_arrow", description: "전달 화살표 숨김" });
    this.addOperation({ time: 32.1, sceneIndex: 4, opType: "TRANSFORM", entityId: "user_01", description: "학생 캐릭터 안심/만족(satisfied) 모드로 변환", params: { targetVariant: "satisfied" } });
    this.addOperation({ time: 32.1, sceneIndex: 4, opType: "TRANSFORM", entityId: "ai_01", description: "AI 로봇 100% 확신(confident) 모드로 변환", params: { targetVariant: "confident" } });

    // [Scene 4 Recap: 32.2s ~ 40.8s]
    this.addOperation({ time: 32.5, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "knowledge_library", description: "[R] 검색 도서관 하이라이트" });
    this.addOperation({ time: 34.5, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "document_tray_01", description: "[A] 증강 결합 트레이 하이라이트" });
    this.addOperation({ time: 36.5, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "ai_01", description: "[G] 생성 AI 로봇 하이라이트" });
    this.addOperation({ time: 38.0, sceneIndex: 4, opType: "ADD", entityId: "golden_anchor_01", description: "최종 신뢰 골든 월계관 앵커 추가" });
    this.addOperation({ time: 38.2, sceneIndex: 4, opType: "DRAW", entityId: "golden_anchor_01", description: "골든 앵커 스케치 (2.2s)", params: { duration: 2.2 } });
  }

  /**
   * 점유 맵 (Occupancy Overlay) 생성
   */
  public async generateOccupancyOverlay(outputPath: string): Promise<string> {
    const entities = Object.values(this.state.entities);

    const svgBoxes = entities.map(ent => {
      const b = ent.bounds;
      const color = ent.persistence === "CORE" ? "#2563EB" : ent.persistence === "SUPPORTING" ? "#7C3AED" : "#DC2626";
      return `
        <rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="12"
              fill="${color}" fill-opacity="0.06" stroke="${color}" stroke-width="3" stroke-dasharray="8 6" />
        <g transform="translate(${b.x + 12}, ${b.y + 24})">
          <rect x="0" y="-18" width="${ent.label.length * 15 + 20}" height="32" rx="6" fill="${color}" />
          <text x="10" y="4" fill="#FFFFFF" font-family="'Noto Sans KR', sans-serif" font-size="14" font-weight="900">${ent.entityId} [${ent.persistence}]</text>
        </g>
      `;
    }).join("\n");

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; }
    #overlay-header {
      position: absolute;
      top: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: #FFFFFF;
      border: 3px solid #1E293B;
      border-radius: 14px;
      padding: 10px 32px;
      font-family: 'Noto Sans KR', sans-serif;
      font-size: 22px;
      font-weight: 900;
      color: #1E293B;
      z-index: 100;
    }
  </style>
</head>
<body>
  <div id="overlay-header">🌐 [DEBUG] Full RAG Semantic Scene Graph Occupancy Plan (No Ghost Overlap)</div>
  <svg width="1920" height="1080" viewBox="0 0 1920 1080">
    <defs>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1" opacity="0.4" />
      </pattern>
    </defs>
    <rect width="1920" height="1080" fill="url(#grid)" />
    ${svgBoxes}
  </svg>
</body>
</html>`;

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", "--window-size=1920,1080"]
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      await page.setContent(htmlContent, { waitUntil: "load" });
      await page.screenshot({ path: outputPath, type: "png" });
    } finally {
      await browser.close();
    }

    return outputPath;
  }
}
