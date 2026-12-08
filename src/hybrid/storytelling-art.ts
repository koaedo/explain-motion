import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";

/**
 * Storytelling Scene Illustration Generator
 * 텍스트 0개, 박스/다이어그램 배제, 인간/상황 중심의 순수 스토리텔링 화이트보드 펜 스케치
 */
export class StorytellingArtGenerator {
  /**
   * RAG Scene 1: "사용자가 최신 정보를 묻지만, 외운 기억만 있는 AI가 곤란해하는 물리적 상황"
   */
  public generateRAGScene1SVG(): string {
    const bg = "#FDFBF7";
    const ink = "#1E293B";
    const blue = "#2563EB";
    const orange = "#EA580C";

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <pattern id="paper-grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1" opacity="0.4" />
    </pattern>
    <filter id="hand-ink" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>

  <rect width="1920" height="1080" fill="${bg}" />
  <rect width="1920" height="1080" fill="url(#paper-grid)" />

  <path d="M 120 780 Q 960 775 1800 780" stroke="${ink}" stroke-width="3" fill="none" filter="url(#hand-ink)" stroke-dasharray="16 8" />

  <!-- 1. 좌측: 질문하는 인물 캐릭터 -->
  <g id="user-character" filter="url(#hand-ink)" transform="translate(480, 520)">
    <path d="M -70 140 C -80 60 -60 -10 -40 -30 L 40 -30 C 60 -10 80 60 70 140 Z" 
          fill="#DBEAFE" stroke="${ink}" stroke-width="4.5" stroke-linejoin="round" />
    <path d="M -20 -30 L 0 10 L 20 -30" stroke="${ink}" stroke-width="3.5" fill="none" />
    <path d="M 40 0 Q 110 20 160 -10" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <path d="M 160 -10 Q 185 -20 195 -15 Q 185 -5 165 5" stroke="${ink}" stroke-width="4" fill="#FEE2E2" stroke-linecap="round" />

    <circle cx="0" cy="-110" r="65" fill="#FEF3C7" stroke="${ink}" stroke-width="4.5" />
    <path d="M -65 -120 C -70 -180 20 -190 65 -130 C 40 -160 -40 -165 -50 -110 Z" fill="${ink}" />
    <circle cx="-22" cy="-105" r="18" fill="none" stroke="${ink}" stroke-width="3.5" />
    <circle cx="22" cy="-105" r="18" fill="none" stroke="${ink}" stroke-width="3.5" />
    <line x1="-4" y1="-105" x2="4" y2="-105" stroke="${ink}" stroke-width="3.5" />
    <circle cx="-18" cy="-105" r="5" fill="${ink}" />
    <circle cx="26" cy="-105" r="5" fill="${ink}" />
    <path d="M -12 -70 Q 2 -55 16 -70" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round" />

    <g transform="translate(180, -210)">
      <path d="M -80 -60 C -120 -60 -130 -10 -130 20 C -130 60 -80 80 -40 80 L -50 115 L -10 80 C 40 80 80 50 80 10 C 80 -40 30 -60 -80 -60 Z"
            fill="#FFFFFF" stroke="${blue}" stroke-width="4" />
      <path d="M -35 -25 C -35 -45 -5 -45 -5 -25 C -5 -10 -20 -5 -20 10" stroke="${blue}" stroke-width="6" fill="none" stroke-linecap="round" />
      <circle cx="-20" cy="28" r="4" fill="${blue}" />
      <path d="M 25 -25 L 35 -15 M 40 -35 L 40 -20 M 45 -25 L 55 -35" stroke="${orange}" stroke-width="3.5" stroke-linecap="round" />
    </g>
  </g>

  <!-- 2. 중앙: 질문 인터랙션 호선 -->
  <g id="interaction-bridge" filter="url(#hand-ink)">
    <path d="M 760 460 Q 960 400 1140 460" stroke="${ink}" stroke-width="4" stroke-dasharray="10 8" fill="none" />
    <polygon points="1145,460 1125,450 1130,465" fill="${ink}" />
  </g>

  <!-- 3. 우측: 곤란해하는 AI 로봇 -->
  <g id="ai-character" filter="url(#hand-ink)" transform="translate(1420, 500)">
    <rect x="-240" y="160" width="460" height="30" rx="8" fill="#FDE68A" stroke="${ink}" stroke-width="4" />
    <line x1="-200" y1="190" x2="-200" y2="280" stroke="${ink}" stroke-width="5" />
    <line x1="180" y1="190" x2="180" y2="280" stroke="${ink}" stroke-width="5" />

    <g transform="translate(-110, 120)">
      <path d="M -80 30 L -80 -10 Q 0 -25 80 -10 L 80 30 Q 0 15 -80 30 Z" fill="#F1F5F9" stroke="${ink}" stroke-width="3.5" />
      <path d="M 0 -20 L 0 20" stroke="${ink}" stroke-width="3" />
      <path d="M 0 20 Q 20 45 40 35" stroke="${orange}" stroke-width="3" fill="none" />
    </g>

    <rect x="-85" y="-15" width="170" height="175" rx="30" fill="#FEF3C7" stroke="${ink}" stroke-width="4.5" />
    
    <rect x="-95" y="-180" width="190" height="145" rx="35" fill="#FFFFFF" stroke="${ink}" stroke-width="5" />
    <line x1="0" y1="-180" x2="0" y2="-225" stroke="${ink}" stroke-width="4.5" />
    <circle cx="0" cy="-235" r="14" fill="${orange}" stroke="${ink}" stroke-width="4" />
    <path d="M -25 -245 L -15 -235 L -22 -225 M 25 -245 L 15 -235 L 22 -225" stroke="${orange}" stroke-width="3.5" stroke-linecap="round" />

    <circle cx="-42" cy="-115" r="24" fill="#F8FAFC" stroke="${ink}" stroke-width="3.5" />
    <path d="M -42 -115 m -12 0 a 12 12 0 1 0 24 0 a 8 8 0 1 0 -16 0 a 4 4 0 1 0 8 0" stroke="${ink}" stroke-width="3" fill="none" />
    
    <circle cx="42" cy="-115" r="24" fill="#F8FAFC" stroke="${ink}" stroke-width="3.5" />
    <path d="M 42 -115 m -12 0 a 12 12 0 1 0 24 0 a 8 8 0 1 0 -16 0 a 4 4 0 1 0 8 0" stroke="${ink}" stroke-width="3" fill="none" />

    <path d="M -30 -60 Q -10 -40 10 -65 Q 25 -50 35 -60" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />

    <path d="M 85 -50 Q 150 -100 120 -155 Q 95 -165 65 -150" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <circle cx="65" cy="-150" r="10" fill="#FEE2E2" stroke="${ink}" stroke-width="3.5" />

    <path d="M -85 40 Q -140 80 -100 130" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round" />

    <path d="M -115 -140 C -125 -140 -135 -125 -125 -115 C -115 -105 -105 -115 -115 -140 Z" fill="#60A5FA" stroke="${ink}" stroke-width="2.5" />
    <path d="M 125 -100 C 115 -100 105 -85 115 -75 C 125 -65 135 -75 125 -100 Z" fill="#60A5FA" stroke="${ink}" stroke-width="2.5" />

    <g transform="translate(0, -280)">
      <path d="M -50 0 C -70 -30 -30 -50 0 -40 C 30 -50 70 -30 50 0 C 60 25 20 40 0 30 C -20 40 -60 25 -50 0 Z"
            fill="#FEF2F2" stroke="${orange}" stroke-width="3.5" stroke-dasharray="6 4" />
      <path d="M -25 -5 Q -15 -25 0 -5 Q 15 -25 25 -5" stroke="${orange}" stroke-width="4" fill="none" stroke-linecap="round" />
    </g>
  </g>
</svg>
    `.trim();
  }

  /**
   * RAG Scene 2: "닫힌 책 시험(암기 한계) vs 오픈북 도서관 검색(지식 문서 검색)"
   * 텍스트 0개, 순수 상황/비유 중심의 스토리텔링 화이트보드 펜 스케치
   */
  public generateRAGScene2SVG(): string {
    const bg = "#FDFBF7";
    const ink = "#1E293B";
    const blue = "#2563EB";
    const orange = "#EA580C";
    const green = "#16A34A";
    const red = "#DC2626";

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <pattern id="paper-grid-2" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1" opacity="0.4" />
    </pattern>
    <filter id="hand-ink-2" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>

  <!-- 배경 -->
  <rect width="1920" height="1080" fill="${bg}" />
  <rect width="1920" height="1080" fill="url(#paper-grid-2)" />

  <!-- 바닥선 -->
  <path d="M 100 820 Q 960 815 1820 820" stroke="${ink}" stroke-width="3" fill="none" filter="url(#hand-ink-2)" stroke-dasharray="16 8" />

  <!-- ======================================================== -->
  <!-- CLUSTER 1: 좌측 - 닫힌 책을 앞에 두고 끙끙 앓는 학생 (암기 한계) -->
  <!-- ======================================================== -->
  <g id="cluster-closed-book-struggle" filter="url(#hand-ink-2)" transform="translate(380, 560)">
    <!-- 책상 -->
    <rect x="-180" y="120" width="360" height="24" rx="6" fill="#FDE68A" stroke="${ink}" stroke-width="4" />
    <line x1="-140" y1="144" x2="-140" y2="260" stroke="${ink}" stroke-width="4.5" />
    <line x1="140" y1="144" x2="140" y2="260" stroke="${ink}" stroke-width="4.5" />

    <!-- 책상 위 굳게 닫힌 자물쇠 책 -->
    <g transform="translate(20, 80)">
      <rect x="-60" y="-30" width="120" height="60" rx="8" fill="#FEE2E2" stroke="${ink}" stroke-width="3.5" />
      <line x1="-60" y1="0" x2="60" y2="0" stroke="${ink}" stroke-width="2.5" />
      <!-- 자물쇠 아이콘 스케치 -->
      <rect x="-14" y="-8" width="28" height="24" rx="4" fill="#FEF08A" stroke="${ink}" stroke-width="2.5" />
      <path d="M -8 -8 L -8 -18 C -8 -26 8 -26 8 -18 L 8 -8" fill="none" stroke="${ink}" stroke-width="2.5" />
    </g>

    <!-- 끙끙 앓는 인물 캐릭터 -->
    <g transform="translate(-60, -40)">
      <!-- 몸통 (오렌지 셔츠) -->
      <path d="M -50 150 C -60 70 -45 10 -25 -10 L 35 -10 C 55 10 65 70 55 150 Z" 
            fill="#FFEDD5" stroke="${ink}" stroke-width="4" />
      <!-- 턱을 괴고 괴로워하는 팔 -->
      <path d="M -25 30 Q -65 60 -40 100 Q -10 110 5 80" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />
      <!-- 연필 쥐고 멈칫한 다른 팔 -->
      <path d="M 35 30 Q 70 80 50 110" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />
      
      <!-- 머리 -->
      <circle cx="5" cy="-80" r="55" fill="#FEF3C7" stroke="${ink}" stroke-width="4.5" />
      <!-- 헤어 -->
      <path d="M -50 -90 C -55 -140 20 -150 55 -95 C 30 -130 -30 -130 -40 -85 Z" fill="${ink}" />
      <!-- 곤란한 눈동자 (> < 표정) -->
      <path d="M -22 -85 L -10 -75 L -22 -65" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round" />
      <path d="M 32 -85 L 20 -75 L 32 -65" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round" />
      <!-- 삐질 땀방울 -->
      <path d="M 50 -110 C 40 -110 35 -95 45 -85 C 55 -75 65 -85 55 -110 Z" fill="#60A5FA" stroke="${ink}" stroke-width="2.5" />
    </g>

    <!-- 머리 위 붉은색 X 실패 뱃지 (암기 불가 비유) -->
    <g transform="translate(-55, -240)">
      <circle cx="0" cy="0" r="32" fill="#FEE2E2" stroke="${red}" stroke-width="3.5" />
      <line x1="-16" y1="-16" x2="16" y2="16" stroke="${red}" stroke-width="5" stroke-linecap="round" />
      <line x1="16" y1="-16" x2="-16" y2="16" stroke="${red}" stroke-width="5" stroke-linecap="round" />
    </g>
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 2: 중앙 - 전환 및 비교 역동적 화살표 브릿지 -->
  <!-- ======================================================== -->
  <g id="cluster-versus-bridge" filter="url(#hand-ink-2)">
    <path d="M 680 500 Q 860 410 1040 480" stroke="${blue}" stroke-width="6" stroke-dasharray="14 10" fill="none" />
    <polygon points="1050,480 1025,465 1032,485" fill="${blue}" />
    <!-- 반짝이 액센트 -->
    <path d="M 860 380 L 860 350 M 845 365 L 875 365" stroke="${orange}" stroke-width="3.5" stroke-linecap="round" />
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 3: 우측 상단 - 거대한 지식 도서관 책장 (Knowledge Store) -->
  <!-- ======================================================== -->
  <g id="cluster-library-bookshelf" filter="url(#hand-ink-2)" transform="translate(1420, 420)">
    <!-- 책장 프레임 -->
    <rect x="-240" y="-180" width="480" height="340" rx="12" fill="#F8FAFC" stroke="${ink}" stroke-width="4.5" />
    <line x1="-240" y1="-60" x2="240" y2="-60" stroke="${ink}" stroke-width="4" />
    <line x1="-240" y1="60" x2="240" y2="60" stroke="${ink}" stroke-width="4" />
    <line x1="-240" y1="160" x2="240" y2="160" stroke="${ink}" stroke-width="4" />

    <!-- 책장에 꽂힌 책들 (1층) -->
    <g transform="translate(-210, -60)">
      <rect x="0" y="-100" width="36" height="100" rx="4" fill="#DBEAFE" stroke="${ink}" stroke-width="3" />
      <rect x="42" y="-115" width="40" height="115" rx="4" fill="#FEF08A" stroke="${ink}" stroke-width="3" />
      <rect x="88" y="-95" width="34" height="95" rx="4" fill="#E2E8F0" stroke="${ink}" stroke-width="3" />
      <rect x="128" y="-110" width="44" height="110" rx="4" fill="#FED7AA" stroke="${ink}" stroke-width="3" />
      <rect x="178" y="-105" width="38" height="105" rx="4" fill="#DBEAFE" stroke="${ink}" stroke-width="3" />
      <rect x="222" y="-120" width="42" height="120" rx="4" fill="#BBF7D0" stroke="${ink}" stroke-width="3" />
      <rect x="270" y="-98" width="35" height="98" rx="4" fill="#FEF08A" stroke="${ink}" stroke-width="3" />
      <rect x="312" y="-112" width="42" height="112" rx="4" fill="#E2E8F0" stroke="${ink}" stroke-width="3" />
      <rect x="360" y="-105" width="48" height="105" rx="4" fill="#DBEAFE" stroke="${ink}" stroke-width="3" />
    </g>

    <!-- 책장에 꽂힌 책들 (2층) -->
    <g transform="translate(-210, 60)">
      <rect x="0" y="-100" width="40" height="100" rx="4" fill="#FED7AA" stroke="${ink}" stroke-width="3" />
      <rect x="46" y="-90" width="34" height="90" rx="4" fill="#DBEAFE" stroke="${ink}" stroke-width="3" />
      <rect x="86" y="-110" width="44" height="110" rx="4" fill="#FEF08A" stroke="${ink}" stroke-width="3" />
      <rect x="136" y="-105" width="38" height="105" rx="4" fill="#BBF7D0" stroke="${ink}" stroke-width="3" />
      <rect x="180" y="-115" width="46" height="115" rx="4" fill="#E2E8F0" stroke="${ink}" stroke-width="3" />
      <rect x="232" y="-95" width="36" height="95" rx="4" fill="#FED7AA" stroke="${ink}" stroke-width="3" />
      <rect x="274" y="-110" width="42" height="110" rx="4" fill="#DBEAFE" stroke="${ink}" stroke-width="3" />
      <rect x="322" y="-102" width="40" height="102" rx="4" fill="#FEF08A" stroke="${ink}" stroke-width="3" />
      <rect x="368" y="-110" width="42" height="110" rx="4" fill="#BBF7D0" stroke="${ink}" stroke-width="3" />
    </g>
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 4: 우측 중앙 - 돋보기로 정확한 문서 추출 (Retrieval) -->
  <!-- ======================================================== -->
  <g id="cluster-retrieval-magnifier" filter="url(#hand-ink-2)" transform="translate(1360, 470)">
    <!-- 추출되어 뽑혀 나오는 핵심 책 문서 (황금색 하이라이트) -->
    <g transform="translate(0, -30)">
      <rect x="-55" y="-75" width="110" height="150" rx="8" fill="#FEF08A" stroke="${orange}" stroke-width="4.5" />
      <line x1="-35" y1="-45" x2="35" y2="-45" stroke="${ink}" stroke-width="3" />
      <line x1="-35" y1="-20" x2="35" y2="-20" stroke="${ink}" stroke-width="3" />
      <line x1="-35" y1="5" x2="15" y2="5" stroke="${ink}" stroke-width="3" />
      <line x1="-35" y1="30" x2="25" y2="30" stroke="${ink}" stroke-width="3" />
      <!-- 뽑힘 모션 스피드 라인 -->
      <path d="M -75 -40 L -95 -40 M -75 0 L -105 0 M -75 40 L -90 40" stroke="${orange}" stroke-width="3.5" stroke-linecap="round" />
    </g>

    <!-- 대형 돋보기 -->
    <g transform="translate(60, 40)">
      <circle cx="0" cy="0" r="55" fill="rgba(59, 130, 246, 0.15)" stroke="${blue}" stroke-width="5" />
      <!-- 렌즈 반사광 -->
      <path d="M -30 -30 A 42 42 0 0 1 15 -40" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" fill="none" />
      <!-- 손잡이 -->
      <path d="M 38 38 L 85 85" stroke="${ink}" stroke-width="8" stroke-linecap="round" />
    </g>
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 5: 우측 하단 - 오픈북 시험 성공 & 100% 정답 전구/체크마크 -->
  <!-- ======================================================== -->
  <g id="cluster-openbook-solution" filter="url(#hand-ink-2)" transform="translate(1520, 740)">
    <!-- 책상 위 활짝 펼쳐진 오픈북 -->
    <g transform="translate(-100, 0)">
      <path d="M -110 30 Q -60 10 0 30 Q 60 10 110 30 L 110 -20 Q 60 -40 0 -20 Q -60 -40 -110 -20 Z" 
            fill="#FFFFFF" stroke="${ink}" stroke-width="4" />
      <line x1="0" y1="-20" x2="0" y2="30" stroke="${ink}" stroke-width="3" />
      <!-- 글줄 스케치 -->
      <line x1="-90" y1="-8" x2="-20" y2="-8" stroke="${blue}" stroke-width="2.5" />
      <line x1="-90" y1="8" x2="-30" y2="8" stroke="${blue}" stroke-width="2.5" />
      <line x1="20" y1="-8" x2="90" y2="-8" stroke="${blue}" stroke-width="2.5" />
      <line x1="30" y1="8" x2="90" y2="8" stroke="${blue}" stroke-width="2.5" />
    </g>

    <!-- 밝게 빛나는 아이디어 전구 -->
    <g transform="translate(80, -90)">
      <circle cx="0" cy="0" r="28" fill="#FEF08A" stroke="${orange}" stroke-width="3.5" />
      <path d="M -12 24 L 12 24 L 8 36 L -8 36 Z" fill="#94A3B8" stroke="${ink}" stroke-width="2.5" />
      <!-- 전구 반짝임 빛살 -->
      <path d="M 0 -42 L 0 -52 M -32 -22 L -40 -28 M 32 -22 L 40 -28 M -32 22 L -40 28 M 32 22 L 40 28" 
            stroke="${orange}" stroke-width="3.5" stroke-linecap="round" />
    </g>

    <!-- 녹색 성공 체크마크 뱃지 -->
    <g transform="translate(80, 10)">
      <circle cx="0" cy="0" r="34" fill="#DCFCE7" stroke="${green}" stroke-width="4" />
      <path d="M -16 2 L -4 14 L 18 -10" stroke="${green}" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    </g>
  </g>
</svg>
    `.trim();
  }

  /**
   * DNS Scene 1: "인간의 쉬운 영어 이름(google.com) vs 컴퓨터의 숫자 IP 주소 (인터넷 전화번호부)"
   * 텍스트 0개, Journey / Contrast Strategy 중심의 스토리텔링 화이트보드 펜 스케치
   */
  public generateDNSScene1SVG(): string {
    const bg = "#FDFBF7";
    const ink = "#1E293B";
    const blue = "#2563EB";
    const orange = "#EA580C";
    const green = "#16A34A";
    const purple = "#7C3AED";

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <pattern id="paper-grid-dns" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1" opacity="0.4" />
    </pattern>
    <filter id="hand-ink-dns" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>

  <rect width="1920" height="1080" fill="${bg}" />
  <rect width="1920" height="1080" fill="url(#paper-grid-dns)" />

  <!-- 마루 바닥 손그림 지평선 -->
  <path d="M 100 800 Q 960 795 1820 800" stroke="${ink}" stroke-width="3" fill="none" filter="url(#hand-ink-dns)" stroke-dasharray="16 8" />

  <!-- ======================================================== -->
  <!-- CLUSTER 1: 좌측 - 브라우저 주소창에 글자를 입력하는 사용자 (Client Input) -->
  <!-- ======================================================== -->
  <g id="dns-user-browser" filter="url(#hand-ink-dns)" transform="translate(360, 520)">
    <!-- 책상 -->
    <rect x="-160" y="160" width="340" height="24" rx="6" fill="#FDE68A" stroke="${ink}" stroke-width="4" />
    <line x1="-120" y1="184" x2="-120" y2="280" stroke="${ink}" stroke-width="4.5" />
    <line x1="120" y1="184" x2="120" y2="280" stroke="${ink}" stroke-width="4.5" />

    <!-- 컴퓨터 모니터 & 브라우저 창 -->
    <g transform="translate(40, 40)">
      <rect x="-100" y="-120" width="200" height="150" rx="10" fill="#FFFFFF" stroke="${ink}" stroke-width="4.5" />
      <!-- 모니터 받침대 -->
      <path d="M -25 30 L 25 30 L 35 70 L -35 70 Z" fill="#E2E8F0" stroke="${ink}" stroke-width="3.5" />
      <!-- 브라우저 상단 탭 & URL 주소창 -->
      <rect x="-90" y="-110" width="180" height="32" rx="6" fill="#EFF6FF" stroke="${blue}" stroke-width="2.5" />
      <!-- 주소창 내부 지구본 & 글자 심볼 -->
      <circle cx="-70" cy="-94" r="9" fill="none" stroke="${blue}" stroke-width="2" />
      <line x1="-54" y1="-94" x2="10" y2="-94" stroke="${blue}" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="24" cy="-94" r="3" fill="${blue}" />
      <circle cx="34" cy="-94" r="3" fill="${blue}" />
      <!-- 키보드 -->
      <rect x="-70" y="80" width="140" height="25" rx="4" fill="#F1F5F9" stroke="${ink}" stroke-width="3" />
    </g>

    <!-- 사용자 캐릭터 -->
    <g transform="translate(-100, 30)">
      <path d="M -45 130 C -55 60 -40 0 -20 -20 L 30 -20 C 50 0 60 60 50 130 Z" fill="#DBEAFE" stroke="${ink}" stroke-width="4" />
      <!-- 타이핑하는 팔 -->
      <path d="M 25 20 Q 60 50 75 75" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />
      <circle cx="0" cy="-75" r="50" fill="#FEF3C7" stroke="${ink}" stroke-width="4" />
      <path d="M -45 -85 C -50 -130 15 -140 45 -90 C 25 -120 -25 -120 -35 -80 Z" fill="${ink}" />
      <circle cx="-15" cy="-75" r="14" fill="none" stroke="${ink}" stroke-width="3" />
      <circle cx="15" cy="-75" r="14" fill="none" stroke="${ink}" stroke-width="3" />
      <line x1="-1" y1="-75" x2="1" y2="-75" stroke="${ink}" stroke-width="3" />
      <path d="M -8 -50 Q 2 -38 12 -50" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round" />
    </g>
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 2: 중앙 좌측 - 질의 전송 및 불일치 의문 (Request & Mismatch) -->
  <!-- ======================================================== -->
  <g id="dns-request-mismatch" filter="url(#hand-ink-dns)">
    <!-- 점선 전송 데이터 웨이브 -->
    <path d="M 600 480 Q 750 380 900 450" stroke="${blue}" stroke-width="5" stroke-dasharray="12 8" fill="none" />
    <polygon points="908,454 885,438 894,458" fill="${blue}" />
    <!-- 의문/불일치 반짝이 구름 -->
    <g transform="translate(750, 360)">
      <circle cx="0" cy="0" r="28" fill="#FEF2F2" stroke="${orange}" stroke-width="3.5" />
      <text x="0" y="9" font-family="'Noto Sans KR', sans-serif" font-size="28" font-weight="900" fill="${orange}" text-anchor="middle">?</text>
    </g>
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 3: 중앙 우측 - 인터넷 전화번호부 도서관 (DNS Directory Metaphor) -->
  <!-- ======================================================== -->
  <g id="dns-directory-phonebook" filter="url(#hand-ink-dns)" transform="translate(1080, 420)">
    <!-- 거대한 오픈 전화번호부 책 -->
    <rect x="-140" y="-120" width="280" height="220" rx="14" fill="#FFFFFF" stroke="${ink}" stroke-width="4.5" />
    <line x1="0" y1="-120" x2="0" y2="100" stroke="${ink}" stroke-width="3.5" />
    <!-- 좌측 이름 인덱스 탭 (ABC 알파벳 탭) -->
    <g transform="translate(-110, -80)">
      <rect x="0" y="0" width="90" height="24" rx="4" fill="#DBEAFE" stroke="${blue}" stroke-width="2" />
      <line x1="12" y1="12" x2="78" y2="12" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
      <rect x="0" y="36" width="90" height="24" rx="4" fill="#DBEAFE" stroke="${blue}" stroke-width="2" />
      <line x1="12" y1="48" x2="68" y2="48" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
      <rect x="0" y="72" width="90" height="24" rx="4" fill="#DBEAFE" stroke="${blue}" stroke-width="2" />
      <line x1="12" y1="84" x2="74" y2="84" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
      <rect x="0" y="108" width="90" height="24" rx="4" fill="#DBEAFE" stroke="${blue}" stroke-width="2" />
      <line x1="12" y1="120" x2="60" y2="120" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
    </g>
    <!-- 우측 숫자 IP 인덱스 매칭 (숫자 주소 탭) -->
    <g transform="translate(20, -80)">
      <rect x="0" y="0" width="90" height="24" rx="4" fill="#FEF08A" stroke="${orange}" stroke-width="2" />
      <circle cx="20" cy="12" r="3" fill="${orange}" /><circle cx="40" cy="12" r="3" fill="${orange}" /><circle cx="60" cy="12" r="3" fill="${orange}" />
      <rect x="0" y="36" width="90" height="24" rx="4" fill="#FEF08A" stroke="${orange}" stroke-width="2" />
      <circle cx="20" cy="48" r="3" fill="${orange}" /><circle cx="40" cy="48" r="3" fill="${orange}" /><circle cx="60" cy="48" r="3" fill="${orange}" />
      <rect x="0" y="72" width="90" height="24" rx="4" fill="#FEF08A" stroke="${orange}" stroke-width="2" />
      <circle cx="20" cy="84" r="3" fill="${orange}" /><circle cx="40" cy="84" r="3" fill="${orange}" /><circle cx="60" cy="84" r="3" fill="${orange}" />
      <rect x="0" y="108" width="90" height="24" rx="4" fill="#FEF08A" stroke="${orange}" stroke-width="2" />
      <circle cx="20" cy="120" r="3" fill="${orange}" /><circle cx="40" cy="120" r="3" fill="${orange}" /><circle cx="60" cy="120" r="3" fill="${orange}" />
    </g>
    <!-- 매칭 돋보기 & 화살표 -->
    <path d="M -15 -140 Q 0 -170 15 -140" stroke="${purple}" stroke-width="4" fill="none" />
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 4: 우측 - 목적지 웹 서버 랙 캐비닛 (Target Web Server) -->
  <!-- ======================================================== -->
  <g id="dns-target-server" filter="url(#hand-ink-dns)" transform="translate(1540, 520)">
    <!-- 서버 랙 타워 -->
    <rect x="-100" y="-140" width="200" height="300" rx="14" fill="#F8FAFC" stroke="${ink}" stroke-width="5" />
    <line x1="-100" y1="-40" x2="100" y2="-40" stroke="${ink}" stroke-width="4" />
    <line x1="-100" y1="60" x2="100" y2="60" stroke="${ink}" stroke-width="4" />
    <line x1="-100" y1="160" x2="100" y2="160" stroke="${ink}" stroke-width="4" />

    <!-- 1층 슬롯 & LED -->
    <rect x="-80" y="-120" width="160" height="60" rx="6" fill="#EDE9FE" stroke="${purple}" stroke-width="2.5" />
    <circle cx="-60" cy="-90" r="5" fill="${green}" /><circle cx="-45" cy="-90" r="5" fill="${green}" /><circle cx="-30" cy="-90" r="5" fill="${blue}" />
    <line x1="0" y1="-90" x2="60" y2="-90" stroke="${purple}" stroke-width="3" stroke-linecap="round" />

    <!-- 2층 슬롯 & LED -->
    <rect x="-80" y="-20" width="160" height="60" rx="6" fill="#EDE9FE" stroke="${purple}" stroke-width="2.5" />
    <circle cx="-60" cy="10" r="5" fill="${green}" /><circle cx="-45" cy="10" r="5" fill="${green}" /><circle cx="-30" cy="10" r="5" fill="${blue}" />
    <line x1="0" y1="10" x2="60" y2="10" stroke="${purple}" stroke-width="3" stroke-linecap="round" />

    <!-- 3층 슬롯 & LED -->
    <rect x="-80" y="80" width="160" height="60" rx="6" fill="#EDE9FE" stroke="${purple}" stroke-width="2.5" />
    <circle cx="-60" cy="110" r="5" fill="${green}" /><circle cx="-45" cy="110" r="5" fill="${green}" /><circle cx="-30" cy="110" r="5" fill="${blue}" />
    <line x1="0" y1="110" x2="60" y2="110" stroke="${purple}" stroke-width="3" stroke-linecap="round" />
  </g>

  <!-- ======================================================== -->
  <!-- CLUSTER 5: 하단 중앙 - 변환된 IP 주소 패킷 & 통신 연결 완성 -->
  <!-- ======================================================== -->
  <g id="dns-resolution-packet" filter="url(#hand-ink-dns)" transform="translate(1320, 720)">
    <!-- 황금색 디지털 IP 주소 패킷 카드 -->
    <rect x="-120" y="-30" width="240" height="60" rx="10" fill="#FEF08A" stroke="${orange}" stroke-width="4" />
    <!-- 4개 숫자 블록 심볼 (IP 포맷: 142.250.x.x 형상화) -->
    <rect x="-100" y="-15" width="40" height="30" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-width="2" />
    <circle cx="-50" cy="0" r="3" fill="${ink}" />
    <rect x="-40" y="-15" width="40" height="30" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-width="2" />
    <circle cx="10" cy="0" r="3" fill="${ink}" />
    <rect x="20" y="-15" width="40" height="30" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-width="2" />
    <circle cx="70" cy="0" r="3" fill="${ink}" />
    <rect x="80" y="-15" width="24" height="30" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-width="2" />

    <!-- 연결 성공 녹색 체크 뱃지 -->
    <g transform="translate(140, 0)">
      <circle cx="0" cy="0" r="28" fill="#DCFCE7" stroke="${green}" stroke-width="3.5" />
      <path d="M -12 2 L -3 11 L 14 -7" stroke="${green}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    </g>
  </g>
</svg>
    `.trim();
  }

  /**
   * RAG Scene 3: "지식 DB에서 찾은 문서를 질문과 결합하여 AI에게 건네주고, AI가 문서를 직접 보며 정확한 답변을 생성하는 물리적 메커니즘"
   */
  public generateRAGScene3SVG(): string {
    const bg = "#FDFBF7";
    const ink = "#1E293B";
    const blue = "#2563EB";
    const orange = "#EA580C";
    const green = "#16A34A";
    const purple = "#7C3AED";

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <pattern id="paper-grid-3" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1" opacity="0.4" />
    </pattern>
    <filter id="hand-ink-3" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>

  <rect width="1920" height="1080" fill="${bg}" />
  <rect width="1920" height="1080" fill="url(#paper-grid-3)" />
  <path d="M 100 820 Q 960 815 1820 820" stroke="${ink}" stroke-width="3" fill="none" filter="url(#hand-ink-3)" stroke-dasharray="16 8" />

  <!-- 1. 좌측: 지식 데이터베이스 실린더 저장소 (Knowledge DB) -->
  <g id="rag-knowledge-db" filter="url(#hand-ink-3)" transform="translate(340, 520)">
    <ellipse cx="0" cy="-120" rx="100" ry="32" fill="#DBEAFE" stroke="${ink}" stroke-width="4.5" />
    <path d="M -100 -120 L -100 120 A 100 32 0 0 0 100 120 L 100 -120" fill="#EFF6FF" stroke="${ink}" stroke-width="4.5" />
    <ellipse cx="0" cy="-40" rx="100" ry="32" fill="none" stroke="${blue}" stroke-width="3" stroke-dasharray="6 4" />
    <ellipse cx="0" cy="40" rx="100" ry="32" fill="none" stroke="${blue}" stroke-width="3" stroke-dasharray="6 4" />
    <ellipse cx="0" cy="120" rx="100" ry="32" fill="#DBEAFE" stroke="${ink}" stroke-width="4.5" />
    <!-- 데이터 반짝이 LED -->
    <circle cx="-50" cy="40" r="6" fill="${green}" /><circle cx="-20" cy="40" r="6" fill="${blue}" /><circle cx="10" cy="40" r="6" fill="${orange}" />
  </g>

  <!-- 2. 중앙 좌측: 질문 + 검색된 근거 문서 결합 트레이 (Augmented Context Tray) -->
  <g id="rag-augmented-tray" filter="url(#hand-ink-3)" transform="translate(740, 480)">
    <!-- 황금색 팩트 문서 카드 -->
    <rect x="-90" y="-100" width="180" height="220" rx="12" fill="#FEF08A" stroke="${orange}" stroke-width="4.5" />
    <line x1="-60" y1="-60" x2="60" y2="-60" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" />
    <line x1="-60" y1="-30" x2="60" y2="-30" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" />
    <line x1="-60" y1="0" x2="30" y2="0" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" />
    <!-- 결합된 질문 말풍선 태그 -->
    <g transform="translate(60, -90)">
      <circle cx="0" cy="0" r="32" fill="#DBEAFE" stroke="${blue}" stroke-width="3.5" />
      <text x="0" y="10" font-family="'Noto Sans KR', sans-serif" font-size="28" font-weight="900" fill="${blue}" text-anchor="middle">?</text>
    </g>
    <!-- 신뢰 보증 도장 (Verified Stamp) -->
    <circle cx="40" cy="60" r="26" fill="#DCFCE7" stroke="${green}" stroke-width="3" />
    <path d="M 28 60 L 37 68 L 52 52" stroke="${green}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  </g>

  <!-- 3. 중앙: 전달 화살표 (Hand-over to AI) -->
  <g id="rag-delivery-arrow" filter="url(#hand-ink-3)">
    <path d="M 860 480 Q 1020 420 1180 470" stroke="${purple}" stroke-width="6" stroke-dasharray="14 10" fill="none" />
    <polygon points="1190,472 1165,458 1172,478" fill="${purple}" />
  </g>

  <!-- 4. 우측: 문서를 직접 보며 답변을 작성하는 똑똑한 AI 로봇 -->
  <g id="rag-smart-ai" filter="url(#hand-ink-3)" transform="translate(1440, 520)">
    <!-- 책상 -->
    <rect x="-220" y="140" width="440" height="26" rx="6" fill="#FDE68A" stroke="${ink}" stroke-width="4.5" />
    <line x1="-180" y1="166" x2="-180" y2="280" stroke="${ink}" stroke-width="4.5" />
    <line x1="180" y1="166" x2="180" y2="280" stroke="${ink}" stroke-width="4.5" />

    <!-- 책상 위 놓인 근거 문서 패드 -->
    <rect x="-140" y="80" width="120" height="70" rx="6" fill="#FEF08A" stroke="${ink}" stroke-width="3" />
    <line x1="-120" y1="105" x2="-40" y2="105" stroke="${orange}" stroke-width="2.5" stroke-linecap="round" />
    <line x1="-120" y1="125" x2="-60" y2="125" stroke="${orange}" stroke-width="2.5" stroke-linecap="round" />

    <!-- AI 로봇 몸체 -->
    <rect x="-85" y="-30" width="170" height="175" rx="30" fill="#FEF3C7" stroke="${ink}" stroke-width="4.5" />
    <!-- AI 로봇 머리 -->
    <rect x="-95" y="-195" width="190" height="145" rx="35" fill="#FFFFFF" stroke="${ink}" stroke-width="5" />
    <!-- 초록색 작동 안테나 (안정된 상태) -->
    <line x1="0" y1="-195" x2="0" y2="-240" stroke="${ink}" stroke-width="4.5" />
    <circle cx="0" cy="-250" r="14" fill="${green}" stroke="${ink}" stroke-width="4" />
    <path d="M -15 -250 A 15 15 0 0 1 15 -250" stroke="${green}" stroke-width="3.5" fill="none" />

    <!-- 자신감 있는 웃는 눈 (^ ^) -->
    <path d="M -55 -125 Q -40 -145 -25 -125" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <path d="M 25 -125 Q 40 -145 55 -125" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <!-- 미소 짓는 입 -->
    <path d="M -20 -80 Q 0 -60 20 -80" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />

    <!-- 팔: 펜을 쥐고 정확한 답변을 적는 동작 -->
    <path d="M 85 -10 Q 130 40 90 90" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <!-- 펜 -->
    <line x1="90" y1="90" x2="60" y2="130" stroke="${blue}" stroke-width="6" stroke-linecap="round" />
  </g>

  <!-- 5. 우측 상단: 100% 정확한 답변 출력물 (Grounded Response Card) -->
  <g id="rag-accurate-output" filter="url(#hand-ink-3)" transform="translate(1620, 260)">
    <rect x="-80" y="-70" width="160" height="140" rx="10" fill="#FFFFFF" stroke="${green}" stroke-width="4" />
    <line x1="-55" y1="-40" x2="35" y2="-40" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
    <line x1="-55" y1="-15" x2="45" y2="-15" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
    <line x1="-55" y1="10" x2="15" y2="10" stroke="${blue}" stroke-width="3" stroke-linecap="round" />
    <!-- 녹색 정답 체크 심볼 -->
    <circle cx="45" cy="35" r="18" fill="#DCFCE7" stroke="${green}" stroke-width="2.5" />
    <path d="M 37 35 L 43 41 L 53 29" stroke="${green}" stroke-width="3" fill="none" stroke-linecap="round" />
  </g>
</svg>
    `.trim();
  }

  /**
   * RAG Scene 4: "RAG의 핵심 요약 (검색 R + 증강 A + 생성 G) -> 최신 오픈북 백과사전을 가진 완전한 멘탈 모델"
   */
  public generateRAGScene4SVG(): string {
    const bg = "#FDFBF7";
    const ink = "#1E293B";
    const blue = "#2563EB";
    const orange = "#EA580C";
    const green = "#16A34A";
    const gold = "#F59E0B";

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <pattern id="paper-grid-4" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1" opacity="0.4" />
    </pattern>
    <filter id="hand-ink-4" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>

  <rect width="1920" height="1080" fill="${bg}" />
  <rect width="1920" height="1080" fill="url(#paper-grid-4)" />
  <path d="M 100 820 Q 960 815 1820 820" stroke="${ink}" stroke-width="3" fill="none" filter="url(#hand-ink-4)" stroke-dasharray="16 8" />

  <!-- 1. 좌측: 안심하고 질문하는 사용자 캐릭터 (만족스러운 표정) -->
  <g id="rag-recap-user" filter="url(#hand-ink-4)" transform="translate(380, 520)">
    <path d="M -60 140 C -70 60 -50 -10 -30 -30 L 50 -30 C 70 -10 90 60 80 140 Z" fill="#DBEAFE" stroke="${ink}" stroke-width="4.5" />
    <!-- 엄지 척 손동작 -->
    <path d="M 50 10 Q 110 0 140 -20 Q 155 -15 150 5 Q 130 25 80 35" stroke="${ink}" stroke-width="4" fill="#FEE2E2" stroke-linecap="round" />
    <circle cx="10" cy="-110" r="60" fill="#FEF3C7" stroke="${ink}" stroke-width="4.5" />
    <path d="M -50 -120 C -55 -170 30 -180 70 -120 C 50 -150 -30 -150 -40 -100 Z" fill="${ink}" />
    <circle cx="-12" cy="-105" r="16" fill="none" stroke="${ink}" stroke-width="3.5" />
    <circle cx="32" cy="-105" r="16" fill="none" stroke="${ink}" stroke-width="3.5" />
    <line x1="4" y1="-105" x2="16" y2="-105" stroke="${ink}" stroke-width="3.5" />
    <circle cx="-8" cy="-105" r="4.5" fill="${ink}" />
    <circle cx="36" cy="-105" r="4.5" fill="${ink}" />
    <!-- 환한 미소 -->
    <path d="M -2 -70 Q 14 -50 30 -70" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round" />
  </g>

  <!-- 2. 중앙 상단: 3대 핵심 기둥 1 - [R] 검색 (Retrieval 돋보기 & 오픈북 백과사전) -->
  <g id="rag-recap-retrieval" filter="url(#hand-ink-4)" transform="translate(760, 360)">
    <rect x="-80" y="-70" width="160" height="140" rx="14" fill="#EFF6FF" stroke="${blue}" stroke-width="4.5" />
    <!-- 오픈북 형상 -->
    <path d="M -50 20 Q -25 0 0 20 Q 25 0 50 20 L 50 -20 Q 25 -40 0 -20 Q -25 -40 -50 -20 Z" fill="#FFFFFF" stroke="${blue}" stroke-width="3" />
    <!-- 돋보기 심볼 -->
    <circle cx="25" cy="-25" r="22" fill="none" stroke="${orange}" stroke-width="4" />
    <line x1="40" y1="-10" x2="60" y2="10" stroke="${orange}" stroke-width="5" stroke-linecap="round" />
  </g>

  <!-- 3. 중앙 하단: 3대 핵심 기둥 2 - [A] 증강 (Augmentation 결합 화살표 융합 루프) -->
  <g id="rag-recap-augmentation" filter="url(#hand-ink-4)" transform="translate(960, 560)">
    <rect x="-90" y="-60" width="180" height="120" rx="14" fill="#FEF08A" stroke="${gold}" stroke-width="4.5" />
    <!-- 융합 플러스 및 화살표 -->
    <line x1="-40" y1="0" x2="40" y2="0" stroke="${ink}" stroke-width="5" stroke-linecap="round" />
    <line x1="0" y1="-40" x2="0" y2="40" stroke="${ink}" stroke-width="5" stroke-linecap="round" />
    <!-- 순환 화살표 궤도 -->
    <path d="M -65 -30 Q 0 -60 65 -30" stroke="${orange}" stroke-width="3.5" stroke-dasharray="6 4" fill="none" />
  </g>

  <!-- 4. 우측 중앙: 3대 핵심 기둥 3 - [G] 생성 (Confident AI Robot Master) -->
  <g id="rag-recap-generation" filter="url(#hand-ink-4)" transform="translate(1320, 500)">
    <!-- AI 로봇 -->
    <rect x="-85" y="-15" width="170" height="175" rx="30" fill="#FEF3C7" stroke="${ink}" stroke-width="4.5" />
    <rect x="-95" y="-180" width="190" height="145" rx="35" fill="#FFFFFF" stroke="${ink}" stroke-width="5" />
    <line x1="0" y1="-180" x2="0" y2="-225" stroke="${ink}" stroke-width="4.5" />
    <circle cx="0" cy="-235" r="14" fill="${green}" stroke="${ink}" stroke-width="4" />
    
    <!-- 빛나는 별 눈빛 (* *) -->
    <path d="M -45 -115 L -35 -115 M -40 -120 L -40 -110 M -44 -119 L -36 -111 M -44 -111 L -36 -119" stroke="${orange}" stroke-width="3" stroke-linecap="round" />
    <path d="M 35 -115 L 45 -115 M 40 -120 L 40 -110 M 36 -119 L 44 -111 M 36 -111 L 44 -119" stroke="${orange}" stroke-width="3" stroke-linecap="round" />
    <!-- 환한 웃는 입 -->
    <path d="M -25 -70 Q 0 -45 25 -70" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />
    <!-- 들고 있는 완벽한 생성 답변 패드 -->
    <rect x="70" y="10" width="90" height="110" rx="8" fill="#FFFFFF" stroke="${green}" stroke-width="3.5" />
    <line x1="85" y1="35" x2="145" y2="35" stroke="${green}" stroke-width="3" stroke-linecap="round" />
    <line x1="85" y1="60" x2="135" y2="60" stroke="${green}" stroke-width="3" stroke-linecap="round" />
    <line x1="85" y1="85" x2="120" y2="85" stroke="${green}" stroke-width="3" stroke-linecap="round" />
  </g>

  <!-- 5. 우측 최상단: 100% 신뢰성 검증 골든 월계관 뱃지 (Final Mental Model Anchor) -->
  <g id="rag-recap-golden-badge" filter="url(#hand-ink-4)" transform="translate(1620, 320)">
    <circle cx="0" cy="0" r="60" fill="#FEF08A" stroke="${gold}" stroke-width="5.5" />
    <!-- 월계관 잎사귀 스케치 -->
    <path d="M -45 10 C -55 -20 -30 -45 0 -45 C 30 -45 55 -20 45 10" stroke="${green}" stroke-width="4" fill="none" />
    <!-- 왕관 심볼 -->
    <path d="M -25 15 L -20 -15 L 0 0 L 20 -15 L 25 15 Z" fill="#F59E0B" stroke="${ink}" stroke-width="3" />
    <!-- 빛나는 반짝이 -->
    <path d="M 0 -65 L 0 -80 M -55 -45 L -68 -55 M 55 -45 L 68 -55" stroke="${gold}" stroke-width="4" stroke-linecap="round" />
  </g>
</svg>
    `.trim();
  }

  /**
   * 고해상도 1920x1080 True PNG 파일로 렌더링
   */
  public async renderSceneToPNG(svgString: string, outputPath: string): Promise<string> {
    const svgPath = outputPath.replace(/\.png$/, ".svg");
    fs.writeFileSync(svgPath, svgString, "utf-8");

    const htmlWrapper = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; }
  </style>
</head>
<body>
  ${svgString}
</body>
</html>`;

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", "--window-size=1920,1080"]
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      await page.setContent(htmlWrapper, { waitUntil: "load" });
      await page.screenshot({ path: outputPath, type: "png" });
    } finally {
      await browser.close();
    }

    return outputPath;
  }
}
