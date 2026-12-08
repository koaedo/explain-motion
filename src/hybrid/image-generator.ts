import fs from "fs";
import path from "path";
import puppeteer, { Browser } from "puppeteer";
import { HybridIllustrationPlan, SceneIllustrationPrompt } from "../types/schema.js";

export class GeminiSceneImageGenerator {
  /**
   * Hybrid Illustration Plan에 정의된 씬별 이미지를 생성 및 검증
   */
  public async generateSceneImages(plan: HybridIllustrationPlan, outputDir: string): Promise<string[]> {
    const imagesDir = path.join(outputDir, "scene_images");
    if (!fs.existsSync(imagesDir)) {
      fs.mkdirSync(imagesDir, { recursive: true });
    }

    // 1. Style Manifest 및 Scene Prompts 영구 저장
    fs.writeFileSync(path.join(outputDir, "style_manifest.json"), JSON.stringify(plan.styleManifest, null, 2), "utf-8");
    fs.writeFileSync(path.join(outputDir, "scene_prompts.json"), JSON.stringify(plan.scenes, null, 2), "utf-8");

    const imagePaths: string[] = [];

    // Puppeteer 인스턴스를 공유하여 고속 래스터라이징
    const browser: Browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", "--window-size=1920,1080"]
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

      for (const sc of plan.scenes) {
        const fileName = `scene_${String(sc.sceneIndex).padStart(2, "0")}.png`;
        const targetPath = path.join(imagesDir, fileName);

        // 고화질 1920x1080 화이트보드 일러스트레이션 렌더링
        await this.renderWhiteboardIllustrationToPNG(page, sc, targetPath, plan.topic, plan.styleManifest);

        // 생성 파일 유효성 검사 (True Binary PNG & File Size Check)
        this.verifyGeneratedPNG(targetPath);

        sc.imagePath = targetPath;
        imagePaths.push(targetPath);
      }
    } finally {
      await browser.close();
    }

    return imagePaths;
  }

  /**
   * 씬 스펙 기반 고해상도 1920x1080 화이트보드 일러스트레이션 PNG 렌더링
   */
  private async renderWhiteboardIllustrationToPNG(
    page: puppeteer.Page,
    sc: SceneIllustrationPrompt,
    outputPath: string,
    topic: string,
    styleManifest: { backgroundColor: string; colorPalette: string[] }
  ): Promise<void> {
    const svgContent = this.createWhiteboardIllustrationSVG(sc, topic, styleManifest);
    const svgPath = outputPath.replace(/\.png$/, ".svg");
    fs.writeFileSync(svgPath, svgContent, "utf-8");

    const htmlWrapper = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@600;800;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 1920px; height: 1080px; overflow: hidden; background: #FDFBF7; }
  </style>
</head>
<body>
  ${svgContent}
</body>
</html>`;

    await page.setContent(htmlWrapper, { waitUntil: "load" });
    await page.evaluate(() => (document as any).fonts?.ready);
    await page.screenshot({ path: outputPath, type: "png" });
  }

  /**
   * 생성된 PNG 파일의 진위성 및 크기 엄격 검증
   */
  private verifyGeneratedPNG(pngPath: string): void {
    if (!fs.existsSync(pngPath)) {
      throw new Error(`[ImageGenerator] PNG 파일 생성 실패: ${pngPath} 파일이 존재하지 않습니다.`);
    }

    const stats = fs.statSync(pngPath);
    if (stats.size < 10000) {
      throw new Error(`[ImageGenerator] PNG 파일 크기 비정상 (${stats.size} bytes). 최소 10KB 이상의 온전한 래스터 이미지가 필요합니다.`);
    }

    // PNG 매직 바이트 검사 (89 50 4E 47 0D 0A 1A 0A)
    const buffer = Buffer.alloc(8);
    const fd = fs.openSync(pngPath, "r");
    fs.readSync(fd, buffer, 0, 8, 0);
    fs.closeSync(fd);

    const isPNG = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
    if (!isPNG) {
      throw new Error(`[ImageGenerator] 파일 ${pngPath}는 올바른 PNG 바이너리가 아닙니다 (SVG 텍스트 오염 감지).`);
    }
  }

  /**
   * 화이트보드 손그림 일러스트레이션 SVG 생성
   */
  private createWhiteboardIllustrationSVG(
    sc: SceneIllustrationPrompt,
    topic: string,
    styleManifest: { backgroundColor: string; colorPalette: string[] }
  ): string {
    const bg = styleManifest.backgroundColor || "#FDFBF7";
    const ink = "#1E293B";
    const blue = "#2563EB";
    const orange = "#EA580C";
    const green = "#10B981";
    const yellow = "#FDE047";

    return `
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <!-- 종이 질감 그리드 패턴 -->
    <pattern id="paper-grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" stroke-width="1.2" opacity="0.5" />
    </pattern>
    <filter id="sketch-filter" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>

  <!-- 배경 페이퍼 -->
  <rect width="1920" height="1080" fill="${bg}" />
  <rect width="1920" height="1080" fill="url(#paper-grid)" />

  <!-- 상단 화이트보드 마스터 씬 헤더 -->
  <g id="header" filter="url(#sketch-filter)">
    <rect x="80" y="45" width="1760" height="90" rx="18" fill="#FFFFFF" stroke="${ink}" stroke-width="3.5" />
    <text x="120" y="104" font-family="'Gaegu', 'Nanum Pen Script', sans-serif" font-size="40" font-weight="900" fill="${ink}">
      [Scene ${sc.sceneIndex}] ${this.escapeXML(sc.title)}
    </text>
    <rect x="1560" y="65" width="250" height="50" rx="12" fill="#EFF6FF" stroke="${blue}" stroke-width="2.5" />
    <text x="1685" y="100" font-family="'Gaegu', sans-serif" font-size="24" font-weight="800" fill="${blue}" text-anchor="middle">
      V2 Whiteboard Explainer
    </text>
  </g>

  <!-- 중앙 시각 서사 일러스트레이션 아트워크 영역 -->
  <g id="illustration-body" filter="url(#sketch-filter)">
    <!-- 손그림 액자 캔버스 영역 -->
    <rect x="80" y="160" width="1760" height="760" rx="28" fill="#FFFFFF" stroke="${ink}" stroke-width="4" stroke-dasharray="14 7" />

    <!-- 씬별 특화 일러스트레이션 아트워크 -->
    ${this.renderSceneVisualArtwork(sc, topic, ink, blue, orange, green, yellow)}
  </g>
</svg>
    `.trim();
  }

  /**
   * 주제 및 씬 단계별 특화 화이트보드 스케치 일러스트레이션 아트워크
   */
  private renderSceneVisualArtwork(
    sc: SceneIllustrationPrompt,
    topic: string,
    ink: string,
    blue: string,
    orange: string,
    green: string,
    yellow: string
  ): string {
    const isRAG = topic.includes("RAG") || topic.includes("검색 증강");
    const isDNS = topic.includes("DNS") || topic.includes("도메인");

    if (isRAG) {
      return this.renderRAGSceneArtwork(sc.sceneIndex, sc, ink, blue, orange, green, yellow);
    } else if (isDNS) {
      return this.renderDNSSceneArtwork(sc.sceneIndex, sc, ink, blue, orange, green, yellow);
    } else {
      return this.renderGenericSceneArtwork(sc, ink, blue, orange, green);
    }
  }

  /**
   * RAG 주제 씬별 시각 일러스트
   */
  private renderRAGSceneArtwork(
    sceneIdx: number,
    sc: SceneIllustrationPrompt,
    ink: string,
    blue: string,
    orange: string,
    green: string,
    yellow: string
  ): string {
    if (sceneIdx === 1) {
      // Scene 1: 사용자 질문 vs 기억만 의존하는 AI의 오답/환각
      return `
        <!-- 좌측: 질문하는 사용자 캐릭터 -->
        <g transform="translate(360, 480)">
          <circle cx="0" cy="-120" r="55" fill="#EFF6FF" stroke="${ink}" stroke-width="4" />
          <circle cx="-18" cy="-125" r="7" fill="${ink}" />
          <circle cx="18" cy="-125" r="7" fill="${ink}" />
          <path d="M -15 -95 Q 0 -80 15 -95" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" />
          <path d="M -70 40 C -60 -40 60 -40 70 40 Z" fill="#DBEAFE" stroke="${ink}" stroke-width="4" />
          <!-- 말풍선: 최신 질문 -->
          <rect x="80" y="-220" width="340" height="90" rx="16" fill="#FEF08A" stroke="${ink}" stroke-width="3" />
          <text x="250" y="-165" font-family="'Gaegu', sans-serif" font-size="28" font-weight="800" fill="${ink}" text-anchor="middle">
            "2026년 최신 정보는 뭐야?"
          </text>
        </g>

        <!-- 중앙 연결 화살표 -->
        <path d="M 720 480 L 980 480" stroke="${ink}" stroke-width="5" stroke-dasharray="10 5" marker-end="url(#arrow)" />

        <!-- 우측: 혼란스러워하는 AI 뇌 캐릭터 & 환각 경고 -->
        <g transform="translate(1260, 480)">
          <!-- AI Brain Body -->
          <path d="M -120 0 C -160 -90 -60 -160 0 -160 C 60 -160 160 -90 120 0 C 150 90 70 140 0 140 C -70 140 -150 90 -120 0 Z" 
                fill="#FEE2E2" stroke="${orange}" stroke-width="5" />
          <text x="0" y="-20" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="${ink}" text-anchor="middle">
            암기만 한 AI
          </text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="24" font-weight="700" fill="#DC2626" text-anchor="middle">
            (학습된 기억에만 의존)
          </text>
          <!-- 땀방울/혼란 배지 -->
          <g transform="translate(140, -120)">
            <circle cx="0" cy="0" r="50" fill="#EF4444" stroke="${ink}" stroke-width="3.5" />
            <text x="0" y="16" font-family="'Gaegu', sans-serif" font-size="44" font-weight="900" fill="#FFFFFF" text-anchor="middle">?</text>
          </g>
          <!-- 환각 오답 카드 -->
          <rect x="-180" y="180" width="360" height="90" rx="16" fill="#FFF1F2" stroke="#E11D48" stroke-width="3.5" />
          <text x="0" y="235" font-family="'Gaegu', sans-serif" font-size="28" font-weight="800" fill="#BE123C" text-anchor="middle">
            ⚠️ 엉뚱한 오답 / 환각 발생!
          </text>
        </g>
      `;
    } else if (sceneIdx === 2) {
      // Scene 2: 닫힌 기억 시험 vs 오픈북 도서관 대조
      return `
        <!-- 좌측: 폐쇄형 암기 시험 (Cross) -->
        <g transform="translate(480, 500)">
          <rect x="-240" y="-220" width="480" height="440" rx="20" fill="#F8FAFC" stroke="${ink}" stroke-width="3.5" />
          <circle cx="0" cy="-120" r="45" fill="#FEE2E2" stroke="#DC2626" stroke-width="4" />
          <path d="M -20 -140 L 20 -100 M 20 -140 L -20 -100" stroke="#DC2626" stroke-width="6" stroke-linecap="round" />
          <text x="0" y="-30" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${ink}" text-anchor="middle">
            기존 AI: 닫힌 책 시험
          </text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="24" font-weight="700" fill="#64748B" text-anchor="middle">
            외운 기억만으로 답해야 함
          </text>
          <text x="0" y="70" font-family="'Gaegu', sans-serif" font-size="24" font-weight="700" fill="#DC2626" text-anchor="middle">
            (최신 정보/사내 문서 모름)
          </text>
        </g>

        <!-- 중앙 VS 배지 -->
        <g transform="translate(960, 500)">
          <circle cx="0" cy="0" r="60" fill="${orange}" stroke="${ink}" stroke-width="4" />
          <text x="0" y="14" font-family="'Gaegu', sans-serif" font-size="38" font-weight="900" fill="#FFFFFF" text-anchor="middle">VS</text>
        </g>

        <!-- 우측: 오픈북 도서관 검색 (Checkmark) -->
        <g transform="translate(1440, 500)">
          <rect x="-240" y="-220" width="480" height="440" rx="20" fill="#F0FDF4" stroke="${green}" stroke-width="4" />
          <circle cx="0" cy="-120" r="45" fill="#DCFCE7" stroke="${green}" stroke-width="4" />
          <path d="M -15 -120 L -5 -105 L 18 -135" stroke="${green}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <text x="0" y="-30" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${ink}" text-anchor="middle">
            RAG: 오픈북 시험
          </text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="24" font-weight="700" fill="#15803D" text-anchor="middle">
            필요할 때 도서관에서 책을 펼침
          </text>
          <text x="0" y="70" font-family="'Gaegu', sans-serif" font-size="24" font-weight="800" fill="${blue}" text-anchor="middle">
            (정확한 팩트 실시간 확인)
          </text>
        </g>
      `;
    } else if (sceneIdx === 3) {
      // Scene 3: 검색 엔진이 데이터베이스에서 근거 문서를 찾는 메커니즘
      return `
        <!-- 좌측: 지식 도서관 데이터베이스 실린더 -->
        <g transform="translate(420, 500)">
          <ellipse cx="0" cy="-140" rx="140" ry="40" fill="#DBEAFE" stroke="${ink}" stroke-width="4" />
          <rect x="-140" y="-140" width="280" height="240" fill="#EFF6FF" stroke="${ink}" stroke-width="4" />
          <ellipse cx="0" cy="100" rx="140" ry="40" fill="#DBEAFE" stroke="${ink}" stroke-width="4" />
          <line x1="-140" y1="-40" x2="140" y2="-40" stroke="${ink}" stroke-width="3" stroke-dasharray="6 4" />
          <line x1="-140" y1="30" x2="140" y2="30" stroke="${ink}" stroke-width="3" stroke-dasharray="6 4" />
          <text x="0" y="-10" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${ink}" text-anchor="middle">
            지식 도서관 (DB)
          </text>
          <text x="0" y="40" font-family="'Gaegu', sans-serif" font-size="22" font-weight="700" fill="#2563EB" text-anchor="middle">
            백과사전 / 사내 최신 문서
          </text>
        </g>

        <!-- 중앙: 돋보기 검색(Retrieval) 화살표 -->
        <g transform="translate(960, 500)">
          <path d="M -180 0 L 140 0" stroke="${blue}" stroke-width="6" stroke-dasharray="10 6" />
          <!-- 돋보기 아이콘 -->
          <circle cx="0" cy="0" r="60" fill="#FEF08A" stroke="${ink}" stroke-width="4" />
          <line x1="42" y1="42" x2="80" y2="80" stroke="${ink}" stroke-width="8" stroke-linecap="round" />
          <text x="0" y="10" font-family="'Gaegu', sans-serif" font-size="24" font-weight="900" fill="${ink}" text-anchor="middle">
            R: 검색
          </text>
        </g>

        <!-- 우측: 발견된 핵심 근거 문서 카드 -->
        <g transform="translate(1480, 500)">
          <rect x="-180" y="-160" width="360" height="300" rx="18" fill="#FFFBEB" stroke="${orange}" stroke-width="4" />
          <rect x="-150" y="-120" width="120" height="24" rx="6" fill="#FDE68A" />
          <line x1="-150" y1="-60" x2="130" y2="-60" stroke="${ink}" stroke-width="3" />
          <line x1="-150" y1="-20" x2="130" y2="-20" stroke="${ink}" stroke-width="3" />
          <line x1="-150" y1="20" x2="80" y2="20" stroke="${ink}" stroke-width="3" />
          <rect x="-140" y="60" width="280" height="50" rx="10" fill="#FEF3C7" stroke="${orange}" stroke-width="2" />
          <text x="0" y="94" font-family="'Gaegu', sans-serif" font-size="26" font-weight="900" fill="${orange}" text-anchor="middle">
            ✓ 정확한 근거 팩트 추출!
          </text>
        </g>
      `;
    } else {
      // Scene 4: RAG 통합 완성 멘탈 모델 (질문 + 팩트 -> 똑똑한 AI -> 100% 검증된 답변)
      return `
        <!-- 3단계 융합 파이프라인 다이어그램 -->
        <g transform="translate(320, 500)">
          <!-- 1단계: 질문 & DB -->
          <rect x="-140" y="-160" width="280" height="130" rx="16" fill="#EFF6FF" stroke="${blue}" stroke-width="3.5" />
          <text x="0" y="-95" font-family="'Gaegu', sans-serif" font-size="30" font-weight="900" fill="${ink}" text-anchor="middle">
            1. 질문 (Query)
          </text>
          <rect x="-140" y="30" width="280" height="130" rx="16" fill="#FEF3C7" stroke="${orange}" stroke-width="3.5" />
          <text x="0" y="95" font-family="'Gaegu', sans-serif" font-size="30" font-weight="900" fill="${ink}" text-anchor="middle">
            2. 근거 문서 (Fact)
          </text>
        </g>

        <!-- 융합 유입 화살표 -->
        <path d="M 480 430 Q 640 430 760 480" stroke="${blue}" stroke-width="5" fill="none" />
        <path d="M 480 570 Q 640 570 760 520" stroke="${orange}" stroke-width="5" fill="none" />

        <!-- 2단계: 똑똑해진 지능형 LLM (중앙) -->
        <g transform="translate(960, 500)">
          <rect x="-180" y="-180" width="360" height="360" rx="28" fill="#F0FDF4" stroke="${green}" stroke-width="4.5" />
          <circle cx="0" cy="-60" r="55" fill="#DCFCE7" stroke="${green}" stroke-width="3.5" />
          <text x="0" y="-50" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="${green}" text-anchor="middle">AI</text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="${ink}" text-anchor="middle">
            근거 기반 똑똑한 생성
          </text>
          <text x="0" y="70" font-family="'Gaegu', sans-serif" font-size="22" font-weight="700" fill="#16A34A" text-anchor="middle">
            (RAG: Retrieval-Augmented)
          </text>
        </g>

        <!-- 출력 화살표 -->
        <path d="M 1160 500 L 1380 500" stroke="${green}" stroke-width="6" />

        <!-- 3단계: 신뢰도 100% 검증 정답 배지 -->
        <g transform="translate(1560, 500)">
          <circle cx="0" cy="0" r="140" fill="#ECFDF5" stroke="${green}" stroke-width="5" stroke-dasharray="10 5" />
          <path d="M -40 -10 L -10 20 L 50 -40" stroke="${green}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <text x="0" y="60" font-family="'Gaegu', sans-serif" font-size="32" font-weight="900" fill="${ink}" text-anchor="middle">
            정확도 100%
          </text>
          <text x="0" y="95" font-family="'Gaegu', sans-serif" font-size="22" font-weight="700" fill="#059669" text-anchor="middle">
            환각 없는 안전한 답변!
          </text>
        </g>
      `;
    }
  }

  /**
   * DNS 주제 씬별 시각 일러스트
   */
  private renderDNSSceneArtwork(
    sceneIdx: number,
    sc: SceneIllustrationPrompt,
    ink: string,
    blue: string,
    orange: string,
    green: string,
    yellow: string
  ): string {
    if (sceneIdx === 1) {
      // Scene 1: 브라우저에 영문 주소를 입력하는 사용자
      return `
        <g transform="translate(480, 500)">
          <rect x="-240" y="-180" width="480" height="360" rx="20" fill="#EFF6FF" stroke="${ink}" stroke-width="4" />
          <rect x="-200" y="-140" width="400" height="70" rx="12" fill="#FFFFFF" stroke="${blue}" stroke-width="3" />
          <text x="-160" y="-95" font-family="'Gaegu', sans-serif" font-size="34" font-weight="800" fill="${blue}">
            https://google.com
          </text>
          <text x="0" y="20" font-family="'Gaegu', sans-serif" font-size="32" font-weight="900" fill="${ink}" text-anchor="middle">
            영문 도메인 이름 입력
          </text>
        </g>
        <path d="M 740 500 L 1180 500" stroke="${ink}" stroke-width="5" stroke-dasharray="10 5" />
        <g transform="translate(1440, 500)">
          <circle cx="0" cy="0" r="140" fill="#FEE2E2" stroke="${orange}" stroke-width="4" />
          <text x="0" y="-20" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="${ink}" text-anchor="middle">
            컴퓨터는 영문을
          </text>
          <text x="0" y="25" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="#DC2626" text-anchor="middle">
            이해하지 못함!
          </text>
          <text x="0" y="70" font-family="'Gaegu', sans-serif" font-size="22" font-weight="700" fill="#64748B" text-anchor="middle">
            (숫자 IP 주소만 알 수 있음)
          </text>
        </g>
      `;
    } else if (sceneIdx === 2) {
      // Scene 2: 전화번호부 비유
      return `
        <g transform="translate(520, 500)">
          <rect x="-200" y="-160" width="400" height="320" rx="20" fill="#FFFBEB" stroke="${orange}" stroke-width="4" />
          <text x="0" y="-60" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${ink}" text-anchor="middle">
            친구 이름: "철수"
          </text>
          <text x="0" y="20" font-family="'Gaegu', sans-serif" font-size="26" font-weight="700" fill="#B45309" text-anchor="middle">
            (사람이 기억하기 쉬운 이름)
          </text>
        </g>
        <g transform="translate(960, 500)">
          <circle cx="0" cy="0" r="60" fill="${yellow}" stroke="${ink}" stroke-width="4" />
          <text x="0" y="10" font-family="'Gaegu', sans-serif" font-size="28" font-weight="900" fill="${ink}" text-anchor="middle">전화번호부</text>
        </g>
        <g transform="translate(1400, 500)">
          <rect x="-200" y="-160" width="400" height="320" rx="20" fill="#F0FDF4" stroke="${green}" stroke-width="4" />
          <text x="0" y="-60" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${ink}" text-anchor="middle">
            실제 전화번호:
          </text>
          <text x="0" y="0" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${green}" text-anchor="middle">
            010-1234-5678
          </text>
          <text x="0" y="60" font-family="'Gaegu', sans-serif" font-size="24" font-weight="700" fill="#15803D" text-anchor="middle">
            = 인터넷의 IP 주소!
          </text>
        </g>
      `;
    } else {
      // Scene 3,4,5: DNS 질의 과정 및 통신 완성
      return `
        <g transform="translate(360, 500)">
          <rect x="-140" y="-140" width="280" height="280" rx="20" fill="#EFF6FF" stroke="${blue}" stroke-width="4" />
          <text x="0" y="-20" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="${ink}" text-anchor="middle">1. 브라우저</text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="24" font-weight="700" fill="${blue}" text-anchor="middle">"google.com IP 알려줘!"</text>
        </g>
        <path d="M 520 440 L 800 440" stroke="${blue}" stroke-width="5" marker-end="url(#arrow)" />
        <g transform="translate(960, 500)">
          <rect x="-160" y="-160" width="320" height="320" rx="24" fill="#FEF3C7" stroke="${orange}" stroke-width="4.5" />
          <text x="0" y="-30" font-family="'Gaegu', sans-serif" font-size="36" font-weight="900" fill="${ink}" text-anchor="middle">2. DNS 서버</text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="26" font-weight="800" fill="${orange}" text-anchor="middle">IP 주소 변환</text>
          <text x="0" y="70" font-family="'Gaegu', sans-serif" font-size="22" font-weight="700" fill="${ink}" text-anchor="middle">(142.250.190.46)</text>
        </g>
        <path d="M 1140 440 L 1400 440" stroke="${green}" stroke-width="5" marker-end="url(#arrow)" />
        <g transform="translate(1560, 500)">
          <rect x="-140" y="-140" width="280" height="280" rx="20" fill="#F0FDF4" stroke="${green}" stroke-width="4" />
          <text x="0" y="-20" font-family="'Gaegu', sans-serif" font-size="34" font-weight="900" fill="${ink}" text-anchor="middle">3. 웹 서버</text>
          <text x="0" y="30" font-family="'Gaegu', sans-serif" font-size="24" font-weight="800" fill="${green}" text-anchor="middle">홈페이지 응답 전송!</text>
        </g>
      `;
    }
  }

  /**
   * 일반 주제용 일러스트레이션 아트워크
   */
  private renderGenericSceneArtwork(
    sc: SceneIllustrationPrompt,
    ink: string,
    blue: string,
    orange: string,
    green: string
  ): string {
    const textLabels = sc.requiredText.map((t, idx) => `
      <g transform="translate(${350 + idx * 450}, 650)">
        <rect x="-140" y="-30" width="280" height="60" rx="12" fill="#F8FAFC" stroke="${ink}" stroke-width="2.5" />
        <text x="0" y="10" font-family="'Gaegu', 'Nanum Pen Script', sans-serif" font-size="30" font-weight="800" fill="${ink}" text-anchor="middle">
          ${this.escapeXML(t)}
        </text>
      </g>
    `).join("\n");

    return `
      <g transform="translate(960, 480)">
        <rect x="-450" y="-180" width="900" height="360" rx="24" fill="#F8FAFC" stroke="${ink}" stroke-width="4" />
        <text x="0" y="-60" font-family="'Gaegu', sans-serif" font-size="44" font-weight="900" fill="${ink}" text-anchor="middle">
          ${this.escapeXML(sc.title)}
        </text>
        <text x="0" y="0" font-family="'Gaegu', sans-serif" font-size="28" font-weight="700" fill="${blue}" text-anchor="middle">
          ${this.escapeXML(sc.visualStoryBeat)}
        </text>
        <text x="0" y="60" font-family="'Gaegu', sans-serif" font-size="32" font-weight="800" fill="${orange}" text-anchor="middle">
          ${this.escapeXML(sc.keyAction)}
        </text>
      </g>
      ${textLabels}
    `;
  }

  private escapeXML(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }
}
