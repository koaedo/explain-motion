import fs from "fs";
import path from "path";
import { InkEngine, InkStroke, InkPoint } from "./ink-engine.js";

export interface AutoDetectedRegion {
  regionId: string;
  semanticRole: string;
  label: string;
  autoDetectionMethod: "spatial_density_clustering" | "connected_contour_grouping";
  sequence: number;
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  narrationBeat: string;
  persistence: "permanent" | "transient" | "deemphasized";
  drawDurationRatio: number;
  estimatedDrawDuration: number;
  colorAccent: string;
  clusterMetrics: {
    strokeCount: number;
    totalPoints: number;
    totalStrokeLength: number;
    centroid: { x: number; y: number };
  };
  strokes: InkStroke[];
}

export interface AutoSemanticPlan {
  sceneId: string;
  sceneTitle: string;
  imagePath: string;
  totalDuration: number;
  totalDrawDuration: number;
  autoDetectionAlgorithm: string;
  regions: AutoDetectedRegion[];
}

export interface NarrationBeatSpec {
  beatIndex: number;
  semanticRole: string;
  label: string;
  narrationBeat: string;
  preferredSpatialZone: "left" | "center" | "right_top" | "right_center" | "right_bottom";
  weight: number;
  colorAccent: string;
}

export class AutoRegionPlanner {
  private inkEngine: InkEngine;

  constructor() {
    this.inkEngine = new InkEngine();
  }

  /**
   * 이미지와 내레이션 비트 스펙을 입력받아 Semantic Region을 자동 추출하고 시퀀스를 부여
   */
  public planAutoRegions(
    imagePngPath: string,
    sceneId: string,
    sceneTitle: string,
    narrationBeats: NarrationBeatSpec[],
    totalDuration: number = 10.3
  ): AutoSemanticPlan {
    // 1. 이미지에서 모든 잉크 스트로크 분석
    const inkData = this.inkEngine.analyzeInk(imagePngPath);
    const totalDrawDuration = totalDuration * 0.85;

    // 2. 스트로크 공간 클러스터링 (Spatial Proximity Clustering)
    const rawClusters = this.clusterStrokesByProximity(inkData.contourStrokes);

    // 3. 내레이션 비트의 의미/공간 역할과 클러스터 자동 매핑
    const mappedRegions = this.mapClustersToNarrationBeats(rawClusters, narrationBeats, totalDrawDuration);

    return {
      sceneId,
      sceneTitle,
      imagePath: imagePngPath,
      totalDuration,
      totalDrawDuration,
      autoDetectionAlgorithm: "Spatial Proximity Density Clustering + Pedagogical Beat Assignment",
      regions: mappedRegions
    };
  }

  /**
   * 스트로크 중심점 및 거리를 기반으로 자연스러운 객체 클러스터 그룹핑
   */
  private clusterStrokesByProximity(strokes: InkStroke[]): { strokes: InkStroke[]; centroid: InkPoint }[] {
    const strokeMetas = strokes.map(st => {
      let sumX = 0;
      let sumY = 0;
      st.points.forEach(p => { sumX += p.x; sumY += p.y; });
      return {
        stroke: st,
        centroid: { x: sumX / st.points.length, y: sumY / st.points.length }
      };
    });

    // 5대 범용 공간 영역으로 분할 클러스터링 (Left, Center-Left, Center-Right, Right-Top, Right-Bottom)
    const clusters: { strokes: InkStroke[]; sumX: number; sumY: number }[] = [
      { strokes: [], sumX: 0, sumY: 0 }, // 0: Left (User / Client)
      { strokes: [], sumX: 0, sumY: 0 }, // 1: Center-Left (Request / Mismatch / Bridge)
      { strokes: [], sumX: 0, sumY: 0 }, // 2: Center-Right / Directory (DNS Phonebook / Bookshelf)
      { strokes: [], sumX: 0, sumY: 0 }, // 3: Right (Target Server / Magnifier)
      { strokes: [], sumX: 0, sumY: 0 }  // 4: Bottom / Result (IP Packet / Solution)
    ];

    for (const sm of strokeMetas) {
      const x = sm.centroid.x;
      const y = sm.centroid.y;

      let clusterIdx = 0;
      if (x < 620) {
        clusterIdx = 0; // Left zone
      } else if (x >= 620 && x < 940) {
        clusterIdx = 1; // Center-Left transition / inquiry
      } else if (x >= 940 && x < 1340 && y < 650) {
        clusterIdx = 2; // Center-Right (Phonebook directory or Bookshelf)
      } else if (x >= 1340 && y < 650) {
        clusterIdx = 3; // Right (Target Server or Magnifier)
      } else {
        clusterIdx = 4; // Bottom-Right (IP packet / Openbook result)
      }

      clusters[clusterIdx].strokes.push(sm.stroke);
      clusters[clusterIdx].sumX += sm.centroid.x;
      clusters[clusterIdx].sumY += sm.centroid.y;
    }

    return clusters.map(c => ({
      strokes: c.strokes,
      centroid: {
        x: c.strokes.length > 0 ? c.sumX / c.strokes.length : 960,
        y: c.strokes.length > 0 ? c.sumY / c.strokes.length : 540
      }
    }));
  }

  /**
   * 클러스터에 내레이션 비트 및 메타데이터 자동 부여
   */
  private mapClustersToNarrationBeats(
    clusters: { strokes: InkStroke[]; centroid: InkPoint }[],
    beats: NarrationBeatSpec[],
    totalDrawDuration: number
  ): AutoDetectedRegion[] {
    const totalWeight = beats.reduce((sum, b) => sum + b.weight, 0);

    return beats.map((beat, idx) => {
      const cluster = clusters[idx] || { strokes: [], centroid: { x: 960, y: 540 } };
      const strokes = cluster.strokes;

      // 바운딩 박스 자동 계산
      let minX = 1920, minY = 1080, maxX = 0, maxY = 0;
      let totalPts = 0;
      let totalLen = 0;

      for (const st of strokes) {
        totalLen += st.length;
        totalPts += st.points.length;
        for (const p of st.points) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
      }

      // 여백(Padding) 16px 부여
      const pad = 18;
      const bX = Math.max(0, minX - pad);
      const bY = Math.max(0, minY - pad);
      const bW = Math.min(1920 - bX, (maxX - minX) + pad * 2);
      const bH = Math.min(1080 - bY, (maxY - minY) + pad * 2);

      const durationRatio = beat.weight / totalWeight;
      const estDuration = parseFloat((totalDrawDuration * durationRatio).toFixed(2));

      // 스트로크를 자연스러운 스케치 순서로 정렬 (상->하 및 좌->우)
      strokes.sort((a, b) => {
        const ptA = a.points[0];
        const ptB = b.points[0];
        return (ptA.y * 1.4 + ptA.x) - (ptB.y * 1.4 + ptB.x);
      });

      return {
        regionId: `auto_reg_0${beat.beatIndex}_${beat.semanticRole}`,
        semanticRole: beat.semanticRole,
        label: beat.label,
        autoDetectionMethod: "spatial_density_clustering",
        sequence: beat.beatIndex,
        bounds: {
          x: Math.round(bX),
          y: Math.round(bY),
          width: Math.round(bW),
          height: Math.round(bH)
        },
        narrationBeat: beat.narrationBeat,
        persistence: "permanent",
        drawDurationRatio: parseFloat(durationRatio.toFixed(3)),
        estimatedDrawDuration: estDuration,
        colorAccent: beat.colorAccent,
        clusterMetrics: {
          strokeCount: strokes.length,
          totalPoints: totalPts,
          totalStrokeLength: Math.round(totalLen),
          centroid: {
            x: Math.round(cluster.centroid.x),
            y: Math.round(cluster.centroid.y)
          }
        },
        strokes
      };
    });
  }

  /**
   * RAG Scene 1 표준 내레이션 비트 스펙 반환
   */
  public getRAGScene1NarrationBeats(): NarrationBeatSpec[] {
    return [
      {
        beatIndex: 1,
        semanticRole: "user_character",
        label: "1. 질문하는 사용자 캐릭터",
        narrationBeat: "인공지능에게 최신 전문 지식을 물어보면,",
        preferredSpatialZone: "left",
        weight: 28,
        colorAccent: "#2563EB"
      },
      {
        beatIndex: 2,
        semanticRole: "question_interaction",
        label: "2. 질문 말풍선 및 전달 호선",
        narrationBeat: "사용자의 질문이 AI에게 전달되지만,",
        preferredSpatialZone: "center",
        weight: 16,
        colorAccent: "#3B82F6"
      },
      {
        beatIndex: 3,
        semanticRole: "ai_character",
        label: "3. 외운 기억에 의존하는 AI 로봇",
        narrationBeat: "가끔 자신 있게 엉뚱한 대답을 내놓습니다.",
        preferredSpatialZone: "right_top",
        weight: 28,
        colorAccent: "#EA580C"
      },
      {
        beatIndex: 4,
        semanticRole: "support_objects",
        label: "4. 책상 및 낡은 기억 책",
        narrationBeat: "과거에 외워둔 한정된 기억 책에만 의존하기 때문입니다.",
        preferredSpatialZone: "right_center",
        weight: 14,
        colorAccent: "#64748B"
      },
      {
        beatIndex: 5,
        semanticRole: "reaction_accent",
        label: "5. 혼란 물음표 / 땀방울 / 안테나 스파크",
        narrationBeat: "확신하지 못하고 소설(환각)을 쓰는 현상입니다.",
        preferredSpatialZone: "right_bottom",
        weight: 14,
        colorAccent: "#DC2626"
      }
    ];
  }

  /**
   * RAG Scene 2 표준 내레이션 비트 스펙 반환
   */
  public getRAGScene2NarrationBeats(): NarrationBeatSpec[] {
    return [
      {
        beatIndex: 1,
        semanticRole: "closed_book_struggle",
        label: "1. 닫힌 책 시험(암기 한계)",
        narrationBeat: "시험을 볼 때 머리로만 외워서 풀려고 하면 한계가 발생하지만,",
        preferredSpatialZone: "left",
        weight: 26,
        colorAccent: "#DC2626" // Red
      },
      {
        beatIndex: 2,
        semanticRole: "versus_transition_bridge",
        label: "2. 오픈북 시험 비유 전환",
        narrationBeat: "RAG는 관련 지식 책을 직접 찾아보는 '오픈북 시험'과 같은 원리입니다.",
        preferredSpatialZone: "center",
        weight: 16,
        colorAccent: "#2563EB" // Blue
      },
      {
        beatIndex: 3,
        semanticRole: "knowledge_bookshelf_store",
        label: "3. 지식 도서관 (최신 문서 저장소)",
        narrationBeat: "방대한 최신 지식이 보관된 도서관에서",
        preferredSpatialZone: "right_top",
        weight: 22,
        colorAccent: "#7C3AED" // Purple
      },
      {
        beatIndex: 4,
        semanticRole: "retrieval_magnifier_extract",
        label: "4. 검색(R): 돋보기로 정답 문서 추출",
        narrationBeat: "질문에 딱 맞는 핵심 근거 문서를 정확하게 돋보기로 찾아내어",
        preferredSpatialZone: "right_center",
        weight: 18,
        colorAccent: "#EA580C" // Orange
      },
      {
        beatIndex: 5,
        semanticRole: "openbook_solution_verified",
        label: "5. 펼쳐진 책 & 100% 정답 도출",
        narrationBeat: "오픈북을 펼쳐 보듯 확실한 근거를 바탕으로 완벽한 정답을 완성합니다.",
        preferredSpatialZone: "right_bottom",
        weight: 18,
        colorAccent: "#16A34A" // Green
      }
    ];
  }

  /**
   * RAG Scene 3 표준 내레이션 비트 스펙 반환
   */
  public getRAGScene3NarrationBeats(): NarrationBeatSpec[] {
    return [
      {
        beatIndex: 1,
        semanticRole: "knowledge_database",
        label: "1. 지식 데이터베이스 실린더",
        narrationBeat: "찾아낸 신뢰할 수 있는 지식 문서와",
        preferredSpatialZone: "left",
        weight: 22,
        colorAccent: "#2563EB"
      },
      {
        beatIndex: 2,
        semanticRole: "augmented_context_tray",
        label: "2. 질문 + 근거 문서 결합 트레이",
        narrationBeat: "사용자의 질문을 하나의 트레이로 묶어서",
        preferredSpatialZone: "center",
        weight: 22,
        colorAccent: "#F59E0B"
      },
      {
        beatIndex: 3,
        semanticRole: "delivery_interaction",
        label: "3. AI에게 참고 자료 전달",
        narrationBeat: "AI에게 참고 자료로 직접 건네주면,",
        preferredSpatialZone: "right_top",
        weight: 16,
        colorAccent: "#7C3AED"
      },
      {
        beatIndex: 4,
        semanticRole: "smart_ai_reading",
        label: "4. 문서를 보며 작성하는 AI",
        narrationBeat: "AI는 상상하지 않고 문서를 보며 답변을 작성하여",
        preferredSpatialZone: "right_center",
        weight: 22,
        colorAccent: "#16A34A"
      },
      {
        beatIndex: 5,
        semanticRole: "accurate_output_card",
        label: "5. 100% 검증된 정확한 답변 출력",
        narrationBeat: "100% 검증된 정확한 최종 답변을 생성합니다.",
        preferredSpatialZone: "right_bottom",
        weight: 18,
        colorAccent: "#10B981"
      }
    ];
  }

  /**
   * RAG Scene 4 표준 내레이션 비트 스펙 반환
   */
  public getRAGScene4NarrationBeats(): NarrationBeatSpec[] {
    return [
      {
        beatIndex: 1,
        semanticRole: "recap_satisfied_user",
        label: "1. 안심하는 사용자",
        narrationBeat: "정리하자면, RAG는 안심하고 질문할 수 있도록",
        preferredSpatialZone: "left",
        weight: 20,
        colorAccent: "#2563EB"
      },
      {
        beatIndex: 2,
        semanticRole: "recap_retrieval_pillar",
        label: "2. [R] 검색 (Retrieval)",
        narrationBeat: "첫째, 최신 지식을 검색하고(Retrieval),",
        preferredSpatialZone: "center",
        weight: 20,
        colorAccent: "#3B82F6"
      },
      {
        beatIndex: 3,
        semanticRole: "recap_augmentation_pillar",
        label: "3. [A] 증강 (Augmentation)",
        narrationBeat: "둘째, 질문과 근거를 결합 증강하여(Augmented),",
        preferredSpatialZone: "right_top",
        weight: 20,
        colorAccent: "#F59E0B"
      },
      {
        beatIndex: 4,
        semanticRole: "recap_generation_pillar",
        label: "4. [G] 생성 (Generation)",
        narrationBeat: "셋째, 신뢰할 수 있는 답변을 생성하는(Generation) 기술입니다.",
        preferredSpatialZone: "right_center",
        weight: 20,
        colorAccent: "#16A34A"
      },
      {
        beatIndex: 5,
        semanticRole: "recap_golden_anchor",
        label: "5. 신뢰 보증 골든 앵커",
        narrationBeat: "AI에게 최신 오픈북 백과사전을 쥐어주는 셈입니다.",
        preferredSpatialZone: "right_bottom",
        weight: 20,
        colorAccent: "#D97706"
      }
    ];
  }

  /**
   * DNS Scene 1 (Journey Strategy) 표준 내레이션 비트 스펙 반환
   */
  public getDNSScene1NarrationBeats(): NarrationBeatSpec[] {
    return [
      {
        beatIndex: 1,
        semanticRole: "client_browser_input",
        label: "1. 사용자 주소창 글자 입력",
        narrationBeat: "우리는 주소창에 'google.com'처럼 쉬운 영어 이름을 치지만,",
        preferredSpatialZone: "left",
        weight: 24,
        colorAccent: "#2563EB" // Blue
      },
      {
        beatIndex: 2,
        semanticRole: "request_mismatch_inquiry",
        label: "2. 질의 전송 및 불일치 의문",
        narrationBeat: "컴퓨터는 '142.250.x.x' 같은 숫자 IP 주소만 이해할 수 있습니다.",
        preferredSpatialZone: "center",
        weight: 16,
        colorAccent: "#EA580C" // Orange
      },
      {
        beatIndex: 3,
        semanticRole: "dns_directory_phonebook",
        label: "3. 인터넷 전화번호부(DNS Metaphor)",
        narrationBeat: "그래서 인터넷에는 글자 이름을 숫자 주소로 변환해주는 '전화번호부'가 필요합니다.",
        preferredSpatialZone: "right_top",
        weight: 24,
        colorAccent: "#7C3AED" // Purple
      },
      {
        beatIndex: 4,
        semanticRole: "target_web_server",
        label: "4. 목적지 웹 서버 데이터 타워",
        narrationBeat: "이 시스템이 바로 DNS 서버이며,",
        preferredSpatialZone: "right_center",
        weight: 18,
        colorAccent: "#4F46E5" // Indigo
      },
      {
        beatIndex: 5,
        semanticRole: "ip_resolution_connection",
        label: "5. 숫자 IP 변환 및 통신 연결",
        narrationBeat: "글자 도메인을 숫자 IP로 변환하여 정확한 웹 서버로 완벽히 연결해줍니다.",
        preferredSpatialZone: "right_bottom",
        weight: 18,
        colorAccent: "#16A34A" // Green
      }
    ];
  }

  /**
   * 디버그 오버레이 이미지 생성
   */
  public async generateDebugOverlay(imagePngPath: string, plan: AutoSemanticPlan, outputPath: string): Promise<string> {
    const puppeteer = (await import("puppeteer")).default;
    const imgBuffer = fs.readFileSync(imagePngPath);
    const base64Data = `data:image/png;base64,${imgBuffer.toString("base64")}`;

    const svgOverlays = plan.regions.map(r => {
      const b = r.bounds;
      const badgeX = b.x + 14;
      const badgeY = b.y + 16;

      return `
        <rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="12"
              fill="${r.colorAccent}" fill-opacity="0.08"
              stroke="${r.colorAccent}" stroke-width="3.5" stroke-dasharray="8 6" />

        <g transform="translate(${badgeX}, ${badgeY})">
          <rect x="0" y="0" width="42" height="42" rx="8" fill="${r.colorAccent}" />
          <text x="21" y="29" fill="#FFFFFF" font-family="'Noto Sans KR', sans-serif" font-size="22" font-weight="900" text-anchor="middle">${r.sequence}</text>
          
          <rect x="50" y="3" width="${r.label.length * 16 + 20}" height="36" rx="6" fill="#1E293B" />
          <text x="60" y="26" fill="#F8FAFC" font-family="'Noto Sans KR', sans-serif" font-size="16" font-weight="800">${r.label}</text>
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
    .header-tag {
      position: absolute;
      top: 20px;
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
  <div id="stage">
    <div class="header-tag">🤖 [DEBUG] Semantic Region Auto-Planner (자동 감지 5단계 영역)</div>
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
      await page.screenshot({ path: outputPath, type: "png" });
    } finally {
      await browser.close();
    }

    return outputPath;
  }
}
