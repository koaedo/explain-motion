import fs from "fs";
import path from "path";
import { SemanticEntity, EntityOperation, SemanticSceneGraphState } from "./scene-graph.js";

export class DNSSceneGraph {
  private topic: string;
  private entities: { [id: string]: SemanticEntity } = {};
  private operations: EntityOperation[] = [];

  constructor(topic: string = "DNS(도메인 네임 시스템)란 무엇인가?") {
    this.topic = topic;
  }

  public buildFullDNSGraph(assetsDir: string): void {
    fs.mkdirSync(assetsDir, { recursive: true });

    // ========================================================
    // 1. Core Entity 1: user_browser (질문 주체 브라우저/컴퓨터 탐험가)
    // ========================================================
    const browserQuestioningSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="500" viewBox="0 0 420 500">
  <g transform="translate(210, 250)">
    <!-- 컴퓨터 모니터 본체 -->
    <rect x="-160" y="-180" width="320" height="230" rx="14" fill="#FEF08A" stroke="#1E293B" stroke-width="4.5" />
    <!-- 모니터 상단 탭 및 주소창 -->
    <rect x="-140" y="-160" width="280" height="40" rx="8" fill="#DBEAFE" stroke="#2563EB" stroke-width="3" />
    <circle cx="-115" cy="-140" r="6" fill="#EF4444" />
    <circle cx="-95" cy="-140" r="6" fill="#F59E0B" />
    <circle cx="-75" cy="-140" r="6" fill="#10B981" />
    <rect x="-55" y="-152" width="180" height="24" rx="4" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" />
    <!-- 주소창 텍스트 비유 (영문 도메인 검색) -->
    <line x1="-40" y1="-140" x2="30" y2="-140" stroke="#2563EB" stroke-width="3.5" stroke-linecap="round" />
    <!-- 모니터 화면 내부 질문 캐릭터 -->
    <circle cx="0" cy="-20" r="45" fill="#DBEAFE" stroke="#1E293B" stroke-width="3.5" />
    <circle cx="-15" cy="-25" r="5" fill="#1E293B" />
    <circle cx="15" cy="-25" r="5" fill="#1E293B" />
    <path d="M -12 -5 Q 0 8 12 -5" stroke="#1E293B" stroke-width="3" fill="none" stroke-linecap="round" />
    <!-- 모니터 받침대 -->
    <rect x="-25" y="50" width="50" height="50" fill="#E2E8F0" stroke="#1E293B" stroke-width="4" />
    <ellipse cx="0" cy="100" rx="90" ry="20" fill="#CBD5E1" stroke="#1E293B" stroke-width="4" />
    <!-- 키보드 -->
    <rect x="-130" y="115" width="260" height="60" rx="8" fill="#DBEAFE" stroke="#1E293B" stroke-width="3.5" />
    <line x1="-100" y1="135" x2="100" y2="135" stroke="#94A3B8" stroke-width="3" stroke-dasharray="8 6" />
    <line x1="-100" y1="155" x2="100" y2="155" stroke="#94A3B8" stroke-width="3" stroke-dasharray="8 6" />
  </g>
</svg>`.trim();

    const browserConnectedSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="500" viewBox="0 0 420 500">
  <g transform="translate(210, 250)">
    <!-- 컴퓨터 모니터 본체 (연결 성공) -->
    <rect x="-160" y="-180" width="320" height="230" rx="14" fill="#DCFCE7" stroke="#16A34A" stroke-width="4.5" />
    <rect x="-140" y="-160" width="280" height="40" rx="8" fill="#BBF7D0" stroke="#16A34A" stroke-width="3" />
    <circle cx="-115" cy="-140" r="6" fill="#16A34A" />
    <circle cx="-95" cy="-140" r="6" fill="#16A34A" />
    <circle cx="-75" cy="-140" r="6" fill="#16A34A" />
    <rect x="-55" y="-152" width="180" height="24" rx="4" fill="#FFFFFF" stroke="#16A34A" stroke-width="2" />
    <!-- 화면 내부 웹페이지 완성 -->
    <rect x="-120" y="-100" width="240" height="130" rx="8" fill="#FFFFFF" stroke="#16A34A" stroke-width="2.5" />
    <circle cx="-70" cy="-40" r="28" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
    <path d="M -15 -60 L 80 -60 M -15 -35 L 50 -35 M -15 -10 L 70 -10" stroke="#16A34A" stroke-width="3.5" stroke-linecap="round" />
    <!-- 모니터 받침대 -->
    <rect x="-25" y="50" width="50" height="50" fill="#E2E8F0" stroke="#1E293B" stroke-width="4" />
    <ellipse cx="0" cy="100" rx="90" ry="20" fill="#CBD5E1" stroke="#1E293B" stroke-width="4" />
    <!-- 키보드 -->
    <rect x="-130" y="115" width="260" height="60" rx="8" fill="#DBEAFE" stroke="#1E293B" stroke-width="3.5" />
  </g>
</svg>`.trim();

    // ========================================================
    // 2. Core Entity 2: dns_phonebook (인터넷의 거대한 주소록 / 안내원)
    // ========================================================
    const dnsPhonebookSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="460" viewBox="0 0 560 460">
  <g transform="translate(280, 230)">
    <!-- 두꺼운 주소록 본체 -->
    <rect x="-230" y="-160" width="460" height="310" rx="14" fill="#FEF3C7" stroke="#D97706" stroke-width="4.5" />
    <!-- 중앙 책등 분할선 -->
    <line x1="0" y1="-160" x2="0" y2="150" stroke="#D97706" stroke-width="4" />
    <!-- 좌측 페이지: 사람이 쓰는 도메인 이름 목록 -->
    <g transform="translate(-115, -20)">
      <rect x="-85" y="-110" width="170" height="220" rx="8" fill="#FFFFFF" stroke="#D97706" stroke-width="2.5" />
      <circle cx="-50" cy="-75" r="14" fill="#DBEAFE" stroke="#2563EB" stroke-width="2" />
      <line x1="-25" y1="-75" x2="55" y2="-75" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="-50" cy="-25" r="14" fill="#DBEAFE" stroke="#2563EB" stroke-width="2" />
      <line x1="-25" y1="-25" x2="45" y2="-25" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="-50" cy="25" r="14" fill="#DBEAFE" stroke="#2563EB" stroke-width="2" />
      <line x1="-25" y1="25" x2="60" y2="25" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="-50" cy="75" r="14" fill="#DBEAFE" stroke="#2563EB" stroke-width="2" />
      <line x1="-25" y1="75" x2="35" y2="75" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round" />
    </g>
    <!-- 우측 페이지: 매칭된 숫자 IP 목록 -->
    <g transform="translate(115, -20)">
      <rect x="-85" y="-110" width="170" height="220" rx="8" fill="#FFFFFF" stroke="#D97706" stroke-width="2.5" />
      <rect x="-65" y="-88" width="130" height="24" rx="4" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />
      <rect x="-65" y="-38" width="130" height="24" rx="4" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />
      <rect x="-65" y="12" width="130" height="24" rx="4" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />
      <rect x="-65" y="62" width="130" height="24" rx="4" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />
    </g>
    <!-- 안내원 돋보기 검색 배지 -->
    <g transform="translate(160, 90)">
      <circle cx="0" cy="0" r="42" fill="rgba(245, 158, 11, 0.2)" stroke="#D97706" stroke-width="4.5" />
      <path d="M 28 28 L 56 56" stroke="#1E293B" stroke-width="6" stroke-linecap="round" />
    </g>
  </g>
</svg>`.trim();

    // ========================================================
    // 3. Core Entity 3: ip_route_sign (변환된 숫자 IP 표지판 및 연결 루트)
    // ========================================================
    const ipRouteSignSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="260" viewBox="0 0 480 260">
  <g transform="translate(240, 130)">
    <!-- 황금색 디지털 IP 주소 카드 -->
    <rect x="-190" y="-70" width="380" height="140" rx="14" fill="#FEF08A" stroke="#EA580C" stroke-width="4.5" />
    <!-- 4자리 IP 블록 비유 -->
    <g transform="translate(-130, 0)">
      <rect x="-35" y="-30" width="70" height="60" rx="6" fill="#FFFFFF" stroke="#EA580C" stroke-width="3" />
      <circle cx="45" cy="15" r="4" fill="#EA580C" />
    </g>
    <g transform="translate(-45, 0)">
      <rect x="-35" y="-30" width="70" height="60" rx="6" fill="#FFFFFF" stroke="#EA580C" stroke-width="3" />
      <circle cx="45" cy="15" r="4" fill="#EA580C" />
    </g>
    <g transform="translate(40, 0)">
      <rect x="-35" y="-30" width="70" height="60" rx="6" fill="#FFFFFF" stroke="#EA580C" stroke-width="3" />
      <circle cx="45" cy="15" r="4" fill="#EA580C" />
    </g>
    <g transform="translate(125, 0)">
      <rect x="-35" y="-30" width="70" height="60" rx="6" fill="#FFFFFF" stroke="#EA580C" stroke-width="3" />
    </g>
    <!-- 신속 확인 체크 태그 -->
    <circle cx="160" cy="-50" r="20" fill="#DCFCE7" stroke="#16A34A" stroke-width="2.5" />
    <path d="M 152 -50 L 158 -44 L 168 -56" stroke="#16A34A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  </g>
</svg>`.trim();

    // ========================================================
    // 4. Core Entity 4: target_web_server (목적지 데이터센터 웹 서버 타워)
    // ========================================================
    const targetServerSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="520" viewBox="0 0 480 520">
  <g transform="translate(240, 260)">
    <!-- 서버 랙 본체 -->
    <rect x="-150" y="-190" width="300" height="380" rx="14" fill="#DBEAFE" stroke="#1E293B" stroke-width="4.5" />
    <!-- 1층 서버 유닛 -->
    <rect x="-125" y="-160" width="250" height="65" rx="6" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
    <circle cx="-90" cy="-127" r="8" fill="#10B981" />
    <circle cx="-65" cy="-127" r="8" fill="#10B981" />
    <line x1="-35" y1="-127" x2="80" y2="-127" stroke="#94A3B8" stroke-width="4" stroke-linecap="round" />
    <!-- 2층 서버 유닛 -->
    <rect x="-125" y="-75" width="250" height="65" rx="6" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
    <circle cx="-90" cy="-42" r="8" fill="#10B981" />
    <circle cx="-65" cy="-42" r="8" fill="#10B981" />
    <line x1="-35" y1="-42" x2="80" y2="-42" stroke="#94A3B8" stroke-width="4" stroke-linecap="round" />
    <!-- 3층 서버 유닛 -->
    <rect x="-125" y="10" width="250" height="65" rx="6" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
    <circle cx="-90" cy="43" r="8" fill="#10B981" />
    <circle cx="-65" cy="43" r="8" fill="#10B981" />
    <line x1="-35" y1="43" x2="80" y2="43" stroke="#94A3B8" stroke-width="4" stroke-linecap="round" />
    <!-- 4층 서버 유닛 -->
    <rect x="-125" y="95" width="250" height="65" rx="6" fill="#FEF08A" stroke="#1E293B" stroke-width="3" />
    <circle cx="-90" cy="128" r="8" fill="#10B981" />
    <circle cx="-65" cy="128" r="8" fill="#10B981" />
    <line x1="-35" y1="128" x2="80" y2="128" stroke="#94A3B8" stroke-width="4" stroke-linecap="round" />
  </g>
</svg>`.trim();

    // ========================================================
    // 5. Temporary Entities (Scene 1 당황 FX)
    // ========================================================
    const tempConfusionSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="220" height="180" viewBox="0 0 220 180">
  <g transform="translate(110, 90)">
    <circle cx="0" cy="0" r="36" fill="#FEF2F2" stroke="#EA580C" stroke-width="3.5" stroke-dasharray="6 4" />
    <text x="0" y="12" font-family="'Noto Sans KR', sans-serif" font-size="36" font-weight="900" fill="#EA580C" text-anchor="middle">?</text>
  </g>
</svg>`.trim();

    // ========================================================
    // Register Entities with Bounding Boxes
    // ========================================================
    this.entities = {
      user_browser: {
        entityId: "user_browser",
        label: "질문 주체 브라우저/컴퓨터",
        semanticRole: "user",
        persistence: "CORE",
        currentState: "questioning",
        bounds: { x: 140, y: 270, width: 420, height: 500 },
        position: { x: 350, y: 520 },
        scale: 1.0,
        opacity: 1.0,
        zIndex: 10,
        activeSceneRange: [1, 4],
        variants: {
          questioning: { stateName: "questioning", label: "도메인 입력 상태", svgContent: browserQuestioningSvg, width: 420, height: 500 },
          connected: { stateName: "connected", label: "웹 연결 완료 상태", svgContent: browserConnectedSvg, width: 420, height: 500 }
        }
      },
      dns_phonebook: {
        entityId: "dns_phonebook",
        label: "인터넷 주소록 DNS",
        semanticRole: "concept",
        persistence: "CORE",
        currentState: "active",
        bounds: { x: 680, y: 170, width: 560, height: 460 },
        position: { x: 960, y: 400 },
        scale: 1.0,
        opacity: 1.0,
        zIndex: 15,
        activeSceneRange: [2, 4],
        variants: {
          active: { stateName: "active", label: "주소록 안내원", svgContent: dnsPhonebookSvg, width: 560, height: 460 }
        }
      },
      ip_route_sign: {
        entityId: "ip_route_sign",
        label: "변환된 숫자 IP 표지판",
        semanticRole: "augmentation",
        persistence: "CORE",
        currentState: "active",
        bounds: { x: 720, y: 610, width: 480, height: 260 },
        position: { x: 960, y: 740 },
        scale: 1.0,
        opacity: 1.0,
        zIndex: 20,
        activeSceneRange: [3, 4],
        variants: {
          active: { stateName: "active", label: "IP 주소 카드", svgContent: ipRouteSignSvg, width: 480, height: 260 }
        }
      },
      target_web_server: {
        entityId: "target_web_server",
        label: "목적지 웹 서버 데이터센터",
        semanticRole: "system",
        persistence: "CORE",
        currentState: "active",
        bounds: { x: 1340, y: 160, width: 480, height: 520 },
        position: { x: 1580, y: 420 },
        scale: 1.0,
        opacity: 1.0,
        zIndex: 10,
        activeSceneRange: [4, 4],
        variants: {
          active: { stateName: "active", label: "웹 서버 타워", svgContent: targetServerSvg, width: 480, height: 520 }
        }
      },
      temp_confusion_fx: {
        entityId: "temp_confusion_fx",
        label: "도메인과 IP 목적지 경로 물음표",
        semanticRole: "temporary",
        persistence: "TEMPORARY",
        currentState: "active",
        bounds: { x: 590, y: 230, width: 220, height: 180 },
        position: { x: 700, y: 320 },
        scale: 1.0,
        opacity: 1.0,
        zIndex: 25,
        activeSceneRange: [1, 1],
        variants: {
          active: { stateName: "active", label: "물음표 FX", svgContent: tempConfusionSvg, width: 220, height: 180 }
        }
      }
    };

    // ========================================================
    // Entity Operations Timeline (14 Operations)
    // ========================================================
    this.operations = [
      // Scene 1: 0.0s ~ 10.0s (주소창 입력과 통신을 위한 IP 주소 필요성)
      { time: 0.0, sceneIndex: 1, opType: "ADD", entityId: "user_browser", description: "브라우저 탐험가 준비 (투명)" },
      { time: 0.2, sceneIndex: 1, opType: "DRAW", entityId: "user_browser", params: { duration: 3.0 }, description: "브라우저 및 주소창 순차 스케치" },
      { time: 6.0, sceneIndex: 1, opType: "ADD", entityId: "temp_confusion_fx", description: "통신 목적지 경로 물음표 등장" },
      { time: 9.8, sceneIndex: 1, opType: "REMOVE", entityId: "temp_confusion_fx", description: "임시 물음표 정리" },

      // Scene 2: 10.0s ~ 20.5s (인터넷의 거대한 주소록 DNS 도입)
      { time: 10.0, sceneIndex: 2, opType: "DEEMPHASIZE", entityId: "user_browser", params: { opacity: 0.85 }, description: "브라우저 포커스 조정" },
      { time: 10.2, sceneIndex: 2, opType: "ADD", entityId: "dns_phonebook", description: "DNS 주소록 엔티티 준비" },
      { time: 10.5, sceneIndex: 2, opType: "DRAW", entityId: "dns_phonebook", params: { duration: 5.3 }, description: "DNS 주소록 두꺼운 책 및 목록 스케치" },

      // Scene 3: 20.5s ~ 30.5s (주소록 확인 및 정확한 IP 주소 반환)
      { time: 20.6, sceneIndex: 3, opType: "DEEMPHASIZE", entityId: "dns_phonebook", params: { opacity: 0.9 }, description: "주소록 배경 유지" },
      { time: 20.8, sceneIndex: 3, opType: "ADD", entityId: "ip_route_sign", description: "숫자 IP 표지판 준비" },
      { time: 21.0, sceneIndex: 3, opType: "DRAW", entityId: "ip_route_sign", params: { duration: 3.5 }, description: "변환된 4자리 IP 주소 카드 스케치" },

      // Scene 4: 30.5s ~ 41.5s (목적지 웹 서버 연결 및 4대 Core Entity 순차 Highlight Recap)
      { time: 30.6, sceneIndex: 4, opType: "ADD", entityId: "target_web_server", description: "목적지 웹 서버 타워 준비" },
      { time: 31.0, sceneIndex: 4, opType: "DRAW", entityId: "target_web_server", params: { duration: 4.5 }, description: "웹 서버 데이터센터 랙 스케치" },
      { time: 35.8, sceneIndex: 4, opType: "TRANSFORM", entityId: "user_browser", params: { targetVariant: "connected" }, description: "브라우저 웹페이지 로딩 성공 상태로 전환" },
      { time: 36.5, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "user_browser", description: "[Recap Step 1] 도메인 요청 브라우저 재조명" },
      { time: 37.8, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "dns_phonebook", description: "[Recap Step 2] DNS 주소록 조회 재조명" },
      { time: 39.0, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "ip_route_sign", description: "[Recap Step 3] IP 주소 반환 재조명" },
      { time: 40.2, sceneIndex: 4, opType: "HIGHLIGHT", entityId: "target_web_server", description: "[Recap Step 4] 목적지 서버 최종 연결 재조명" }
    ];
  }

  public getState(): SemanticSceneGraphState {
    return {
      topic: this.topic,
      globalCanvas: {
        width: 1920,
        height: 1080,
        backgroundColor: "#FDFBF7"
      },
      entities: this.entities,
      operationsTimeline: this.operations
    };
  }
}
