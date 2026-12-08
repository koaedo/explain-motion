import fs from "fs";
import path from "path";
import { InkEngine, InkPoint, InkStroke } from "./ink-engine.js";

export interface SemanticRegion {
  regionId: string;
  semanticRole: string;
  label: string;
  sequence: number;
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  narrationBeat: string;
  persistence: "permanent" | "transient" | "deemphasized";
  drawDurationRatio: number; // 전체 드로잉 시간 중 비율
  estimatedDrawDuration: number; // 초 단위 시간
  colorAccent: string; // 오버레이 시각화용 색상
}

export interface RegionWithStrokes extends SemanticRegion {
  strokes: InkStroke[];
  totalStrokeLength: number;
}

export interface SemanticPlanData {
  sceneId: string;
  imagePath: string;
  totalDuration: number;
  totalDrawDuration: number;
  regions: RegionWithStrokes[];
}

export class SemanticRegionEngine {
  private inkEngine: InkEngine;

  constructor() {
    this.inkEngine = new InkEngine();
  }

  /**
   * RAG Scene 1의 표준 Semantic Region 설계 데이터 반환
   */
  public getRAGScene1Regions(totalDuration: number = 10.3): SemanticRegion[] {
    const totalDrawDuration = totalDuration * 0.85; // 8.75초

    const rawRegions: Omit<SemanticRegion, "estimatedDrawDuration">[] = [
      {
        regionId: "reg_01_user",
        semanticRole: "user_character",
        label: "1. 질문하는 사용자 캐릭터",
        sequence: 1,
        bounds: { x: 360, y: 330, width: 340, height: 460 },
        narrationBeat: "인공지능에게 최신 전문 지식을 물어보면,",
        persistence: "permanent",
        drawDurationRatio: 0.28, // 28% (~2.45초)
        colorAccent: "#2563EB" // Blue
      },
      {
        regionId: "reg_02_question_bridge",
        semanticRole: "question_interaction",
        label: "2. 질문 말풍선 및 전달 호선",
        sequence: 2,
        bounds: { x: 570, y: 220, width: 600, height: 280 },
        narrationBeat: "사용자의 질문이 AI에게 전달되는 과정",
        persistence: "permanent",
        drawDurationRatio: 0.16, // 16% (~1.40초)
        colorAccent: "#0D9488" // Teal
      },
      {
        regionId: "reg_03_ai_robot",
        semanticRole: "ai_character",
        label: "3. 외운 기억에 의존하는 AI 로봇",
        sequence: 3,
        bounds: { x: 1300, y: 310, width: 330, height: 370 },
        narrationBeat: "가끔 자신 있게 엉뚱한 대답을 내놓습니다.",
        persistence: "permanent",
        drawDurationRatio: 0.28, // 28% (~2.45초)
        colorAccent: "#7C3AED" // Purple
      },
      {
        regionId: "reg_04_desk_books",
        semanticRole: "support_objects",
        label: "4. 책상 및 낡은 기억 책 (한계 소품)",
        sequence: 4,
        bounds: { x: 1160, y: 580, width: 540, height: 220 },
        narrationBeat: "과거에 외워둔 한정된 기억 책에만 의존하는 상황",
        persistence: "permanent",
        drawDurationRatio: 0.14, // 14% (~1.22초)
        colorAccent: "#D97706" // Amber
      },
      {
        regionId: "reg_05_confusion_reaction",
        semanticRole: "reaction_accent",
        label: "5. 혼란 물음표 / 땀방울 / 안테나 스파크",
        sequence: 5,
        bounds: { x: 1250, y: 140, width: 350, height: 220 },
        narrationBeat: "확신하지 못하고 소설(환각)을 쓰는 반응",
        persistence: "transient",
        drawDurationRatio: 0.14, // 14% (~1.22초)
        colorAccent: "#DC2626" // Red
      }
    ];

    return rawRegions.map(r => ({
      ...r,
      estimatedDrawDuration: parseFloat((totalDrawDuration * r.drawDurationRatio).toFixed(2))
    }));
  }

  /**
   * 이미지와 Semantic Regions를 결합하여 영역별 독립 Skeleton Ink Path 생성
   */
  public planSemanticDrawing(imagePngPath: string, totalDuration: number = 10.3): SemanticPlanData {
    const rawInkData = this.inkEngine.analyzeInk(imagePngPath);
    const regions = this.getRAGScene1Regions(totalDuration);
    const totalDrawDuration = totalDuration * 0.85;

    // 각 Region 내부에 속하는 스트로크 필터링 및 할당
    const regionsWithStrokes: RegionWithStrokes[] = regions.map(reg => {
      const b = reg.bounds;
      const matchingStrokes: InkStroke[] = [];
      let totalLength = 0;

      for (const stroke of rawInkData.contourStrokes) {
        // 스트로크의 시작점 또는 중심점이 바운딩 박스 안에 들어가는지 판정
        const pt = stroke.points[0];
        if (pt.x >= b.x && pt.x <= (b.x + b.width) && pt.y >= b.y && pt.y <= (b.y + b.height)) {
          matchingStrokes.push(stroke);
          totalLength += stroke.length;
        }
      }

      // Region 내부 스트로크를 자연스러운 스케치 순서(y 위->아래 또는 x 좌->우)로 정렬
      matchingStrokes.sort((a, b) => {
        const ptA = a.points[0];
        const ptB = b.points[0];
        return (ptA.y * 1.5 + ptA.x) - (ptB.y * 1.5 + ptB.x);
      });

      return {
        ...reg,
        strokes: matchingStrokes,
        totalStrokeLength: totalLength
      };
    });

    return {
      sceneId: "rag_scene_01",
      imagePath: imagePngPath,
      totalDuration,
      totalDrawDuration,
      regions: regionsWithStrokes
    };
  }

  /**
   * Semantic Region 메타데이터 JSON 저장
   */
  public exportMetadataJSON(planData: SemanticPlanData, outputPath: string): void {
    const cleanData = {
      sceneId: planData.sceneId,
      imagePath: planData.imagePath,
      totalDurationSeconds: planData.totalDuration,
      totalDrawDurationSeconds: planData.totalDrawDuration,
      explanationFlow: "사용자 질문(1) -> 전달 호선(2) -> AI 로봇(3) -> 낡은 기억 책(4) -> 혼란 반응(5)",
      regions: planData.regions.map(r => ({
        regionId: r.regionId,
        semanticRole: r.semanticRole,
        label: r.label,
        sequence: r.sequence,
        bounds: r.bounds,
        narrationBeat: r.narrationBeat,
        persistence: r.persistence,
        drawDurationRatio: r.drawDurationRatio,
        estimatedDrawDuration: r.estimatedDrawDuration,
        totalStrokesCount: r.strokes.length
      }))
    };

    fs.writeFileSync(outputPath, JSON.stringify(cleanData, null, 2), "utf-8");
  }

  /**
   * 원본 이미지 위에 Semantic Region 바운딩 박스, 시퀀스 배지(1~5), 라벨을 렌더링한 Overlay 이미지 생성
   */
  public async generateOverlayImage(imagePngPath: string, planData: SemanticPlanData, outputPath: string): Promise<string> {
    const puppeteer = (await import("puppeteer")).default;
    const imgBuffer = fs.readFileSync(imagePngPath);
    const base64Data = `data:image/png;base64,${imgBuffer.toString("base64")}`;

    const svgOverlays = planData.regions.map(r => {
      const b = r.bounds;
      const badgeX = b.x + 16;
      const badgeY = b.y + 20;

      return `
        <!-- Region Box -->
        <rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="14"
              fill="${r.colorAccent}" fill-opacity="0.08"
              stroke="${r.colorAccent}" stroke-width="4" stroke-dasharray="10 6" />

        <!-- Sequence Badge -->
        <g transform="translate(${badgeX}, ${badgeY})">
          <rect x="0" y="0" width="48" height="48" rx="10" fill="${r.colorAccent}" filter="drop-shadow(0 4px 8px rgba(0,0,0,0.3))" />
          <text x="24" y="33" fill="#FFFFFF" font-family="'Noto Sans KR', sans-serif" font-size="26" font-weight="900" text-anchor="middle">${r.sequence}</text>
          
          <!-- Label Card -->
          <rect x="58" y="4" width="${r.label.length * 18 + 24}" height="40" rx="8" fill="#1E293B" />
          <text x="70" y="30" fill="#F8FAFC" font-family="'Noto Sans KR', sans-serif" font-size="18" font-weight="800">${r.label}</text>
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
    #stage { position: relative; width: 1920px; height: 1080px; }
    #base-img { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; }
    #overlay-svg { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; }
    .title-card {
      position: absolute;
      top: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: #FFFFFF;
      border: 3px solid #1E293B;
      border-radius: 16px;
      padding: 12px 36px;
      font-family: 'Noto Sans KR', sans-serif;
      font-size: 24px;
      font-weight: 900;
      color: #1E293B;
      box-shadow: 0 8px 20px rgba(0,0,0,0.12);
      z-index: 100;
    }
  </style>
</head>
<body>
  <div id="stage">
    <div class="title-card">🎯 ExplainMotion Semantic Drawing Sequence Overlay (5단계 의미 영역 분할)</div>
    <img id="base-img" src="${base64Data}" />
    <svg id="overlay-svg" width="1920" height="1080" viewBox="0 0 1920 1080">
      ${svgOverlays}
    </svg>
  </div>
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
      await page.evaluate(() => (document as any).fonts?.ready);
      await page.screenshot({ path: outputPath, type: "png" });
    } finally {
      await browser.close();
    }

    return outputPath;
  }
}
