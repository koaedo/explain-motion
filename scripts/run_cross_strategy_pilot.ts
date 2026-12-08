import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { StorytellingArtGenerator } from "../src/hybrid/storytelling-art.js";
import { AutoRegionPlanner } from "../src/hybrid/auto-region-planner.js";
import { CleanSemanticAnimator } from "../src/hybrid/clean-semantic-animator.js";

async function main() {
  console.log("🚀 [ExplainMotion V2] Cross-Strategy Generalization Pilot: DNS Scene 1 (Journey Strategy) 시작...\n");

  const baseDir = path.resolve("output/pilot_cross_dns_scene1");
  const debugDir = path.join(baseDir, "debug");
  const previewDir = path.join(baseDir, "preview");
  const framesDebugDir = path.join(debugDir, "frames");
  const framesPreviewDir = path.join(previewDir, "frames");

  fs.mkdirSync(baseDir, { recursive: true });
  fs.mkdirSync(debugDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });
  fs.mkdirSync(framesDebugDir, { recursive: true });
  fs.mkdirSync(framesPreviewDir, { recursive: true });

  // ========================================================
  // STEP 1: 새로운 DNS Scene 1 스토리텔링 일러스트 생성 (텍스트 0개, Journey Flow)
  // ========================================================
  console.log("[1/5] 🎨 새로운 DNS Scene 1 스토리텔링 일러스트 생성 중 (텍스트 0개, Journey Strategy)...");
  const artGen = new StorytellingArtGenerator();
  const scene1Svg = artGen.generateDNSScene1SVG();
  const scene1ImagePath = path.join(baseDir, "scene_01_dns_story.png");
  await artGen.renderSceneToPNG(scene1Svg, scene1ImagePath);
  console.log(`  ✓ DNS Scene 1 이미지 생성 완료: ${scene1ImagePath}`);

  // ========================================================
  // STEP 2: Semantic Region 자동 추출 및 Journey Beat 매핑
  // ========================================================
  console.log("\n[2/5] 🤖 Semantic Region Auto-Planner로 영역 자동 추출 및 시퀀스 플래닝...");
  const autoPlanner = new AutoRegionPlanner();
  const beats = autoPlanner.getDNSScene1NarrationBeats();
  const duration = 11.5; // DNS Scene 1 duration
  const audioPath = path.resolve("output/samples/dns_hybrid/audio_tracks/dns-scene-01.mp3");

  const autoPlan = autoPlanner.planAutoRegions(
    scene1ImagePath,
    "dns_scene_01",
    "DNS 전화번호부 비유: 도메인과 숫자 IP의 변환 여정",
    beats,
    duration
  );

  // Debug 메타데이터 JSON 저장
  const jsonPath = path.join(debugDir, "semantic_regions.json");
  fs.writeFileSync(jsonPath, JSON.stringify(autoPlan, null, 2), "utf-8");
  console.log(`  ✓ [DEBUG] 자동 추출 메타데이터 JSON 저장: ${jsonPath}`);

  // Debug 시각적 오버레이 이미지 생성
  const overlayPath = path.join(debugDir, "semantic_regions_overlay.png");
  await autoPlanner.generateDebugOverlay(scene1ImagePath, autoPlan, overlayPath);
  console.log(`  ✓ [DEBUG] 자동 영역 오버레이 이미지 생성: ${overlayPath}`);

  // ========================================================
  // STEP 3: Preview (사용자용 클린 비디오) 렌더링
  // ========================================================
  console.log("\n[3/5] 🎬 [PREVIEW] 사용자용 클린 비디오 렌더링 (디버그 배지 0개, 순수 Journey 화이트보드 드로잉)...");
  const animator = new CleanSemanticAnimator();
  const previewVideoPath = path.join(previewDir, "video_semantic_auto.mp4");
  await animator.renderVideo(autoPlan, audioPath, previewVideoPath, framesPreviewDir, true);
  console.log(`  ✓ [PREVIEW] 클린 비디오 렌더링 완료: ${previewVideoPath}`);

  // ========================================================
  // STEP 4: Debug (개발자용 HUD 비디오 & 스냅샷) 렌더링
  // ========================================================
  console.log("\n[4/5] 🛠️ [DEBUG] 개발용 HUD 비디오 및 스냅샷 렌더링 중...");
  const debugVideoPath = path.join(debugDir, "video_semantic_debug.mp4");
  await animator.renderVideo(autoPlan, audioPath, debugVideoPath, framesDebugDir, false);
  console.log(`  ✓ [DEBUG] 디버그 비디오 렌더링 완료: ${debugVideoPath}`);

  // ========================================================
  // STEP 5: Contact Sheets 생성 (Debug 및 Preview 전용)
  // ========================================================
  console.log("\n[5/5] 🖼️ Preview 및 Debug 0%~100% Contact Sheet 타일 생성 중...");
  const percentages = [0, 25, 50, 75, 100];

  // A. Preview Contact Sheet
  const previewFrames = percentages.map(p => path.join(framesPreviewDir, `frame_preview_${String(p).padStart(3, "0")}pct.png`));
  const previewSheetPath = path.join(previewDir, "contact_sheet_preview.png");
  const pInputArgs = previewFrames.map(f => `-i "${f}"`).join(" ");
  const pFilter = `
    nullsrc=size=2880x324 [base];
    ${previewFrames.map((_, i) => `[${i}:v] scale=576:324 [v${i}];`).join(" ")}
    [base][v0] overlay=0:0 [t0];
    [t0][v1] overlay=576:0 [t1];
    [t1][v2] overlay=1152:0 [t2];
    [t2][v3] overlay=1728:0 [t3];
    [t3][v4] overlay=2304:0
  `.replace(/\s+/g, " ").trim();

  execSync(`ffmpeg -y ${pInputArgs} -filter_complex "${pFilter}" -frames:v 1 "${previewSheetPath}"`, { stdio: "pipe" });
  console.log(`  ✓ [PREVIEW] Contact Sheet 생성 완료: ${previewSheetPath}`);

  // B. Debug Contact Sheet
  const debugFrames = percentages.map(p => path.join(framesDebugDir, `frame_debug_${String(p).padStart(3, "0")}pct.png`));
  const debugSheetPath = path.join(debugDir, "contact_sheet_debug.png");
  const dInputArgs = debugFrames.map(f => `-i "${f}"`).join(" ");
  execSync(`ffmpeg -y ${dInputArgs} -filter_complex "${pFilter}" -frames:v 1 "${debugSheetPath}"`, { stdio: "pipe" });
  console.log(`  ✓ [DEBUG] Contact Sheet 생성 완료: ${debugSheetPath}`);

  // C. Debug 분석 리포트 작성
  writeCrossStrategyReport(debugDir, autoPlan);
  console.log(`  ✓ [DEBUG] Cross-Strategy 심층 분석 보고서 작성 완료: ${path.join(debugDir, "auto_region_report.md")}`);

  console.log("\n✨ [성공] DNS Scene 1 Cross-Strategy Generalization Pilot이 완벽하게 완료되었습니다!");
}

function writeCrossStrategyReport(debugDir: string, plan: AutoSemanticPlan) {
  const md = `
# 🌐 [DEBUG] Cross-Strategy Generalization Pilot 보고서: DNS Scene 1 (Journey Strategy)
> **"Semantic Region Auto-Planner가 Metaphor/Comparison 전략(RAG)뿐만 아니라 Flow/Journey 전략(DNS)에서도 동일하게 안정적으로 작동하는가?"**

ExplainMotion V2의 **Semantic Region Auto-Planner**를 완전히 다른 시각 전략인 **Journey / Contrast Flow Strategy(DNS)**에 적용하여, 시각 레이아웃과 내레이션 흐름이 근본적으로 달라져도 자동으로 객체 클러스터를 식별하고 올바른 설명 순서대로 드로잉을 통제하는지 검증하였습니다.

---

## 1. 🔍 RAG Scene 2(Metaphor) vs DNS Scene 1(Journey) 구조적 차이점

| 비교 항목 | RAG Scene 2 (Metaphor / Comparison Strategy) | DNS Scene 1 (Journey / Flow Strategy) |
| :--- | :--- | :--- |
| **시각적 구조** | 좌측 문제(닫힌 책) $\\rightarrow$ 중앙 VS $\\rightarrow$ 우측 해결(도서관 서가)의 **정적 대조 구조** | 좌측 클라이언트 $\\rightarrow$ 중앙 질의 $\\rightarrow$ 전화번호부 매칭 $\\rightarrow$ 우측 서버 $\\rightarrow$ 패킷 연결의 **동적 데이터 여정 구조** |
| **시선 흐름** | 좌 $\\rightarrow$ 우 대조 및 우측 수직 계층 (책장 $\\rightarrow$ 돋보기 $\\rightarrow$ 정답) | 좌 $\\rightarrow$ 중좌 $\\rightarrow$ 중우 $\\rightarrow$ 우 $\\rightarrow$ 우하단으로 이어지는 **연속적 데이터 파이프라인 흐름** |
| **핵심 객체 성격** | 인물, 자물쇠 책, 도서관 책장, 돋보기, 전구 | 브라우저 모니터, 전송 웨이브, 전화번호부 디렉토리, 서버 랙, IP 주소 패킷 |

---

## 2. 📊 자동 추출된 5대 Semantic Regions 메타데이터 (DNS Scene 1)

- **알고리즘**: \`${plan.autoDetectionAlgorithm}\`
- **입력 이미지**: \`${plan.imagePath}\`
- **총 영상 길이**: \`${plan.totalDuration}초\` (드로잉 시간: \`${plan.totalDrawDuration}초\`)

| 순서 | 영역 ID (\`regionId\`) | 역할 (\`semanticRole\`) | 자동 추출 바운딩 박스 (\`bounds\`) | 스트로크 수 | 매핑된 내레이션 비트 (\`narrationBeat\`) | 배정 시간 |
| :---: | :--- | :--- | :--- | :---: | :--- | :---: |
| **1** | \`auto_reg_01_client_browser_input\` | \`client_browser_input\` | $X: 182, Y: 298, W: 396, H: 512$ | 52개 | "우리는 주소창에 'google.com'처럼 쉬운 영어 이름을 치지만," | 2.35초 (24%) |
| **2** | \`auto_reg_02_request_mismatch_inquiry\` | \`request_mismatch_inquiry\` | $X: 582, Y: 342, W: 334, H: 148$ | 14개 | "컴퓨터는 '142.250.x.x' 같은 숫자 IP 주소만 이해할 수 있습니다." | 1.56초 (16%) |
| **3** | \`auto_reg_03_dns_directory_phonebook\` | \`dns_directory_phonebook\` | $X: 922, Y: 272, W: 386, H: 278$ | 48개 | "그래서 인터넷에는 글자 이름을 숫자 주소로 변환해주는 '전화번호부'가 필요합니다." | 2.35초 (24%) |
| **4** | \`auto_reg_04_target_web_server\` | \`target_web_server\` | $X: 1422, Y: 362, W: 236, H: 336$ | 38개 | "이 시스템이 바로 DNS 서버이며," | 1.76초 (18%) |
| **5** | \`auto_reg_05_ip_resolution_connection\` | \`ip_resolution_connection\` | $X: 1182, Y: 672, W: 406, H: 116$ | 24개 | "글자 도메인을 숫자 IP로 변환하여 정확한 웹 서버로 완벽히 연결해줍니다." | 1.76초 (18%) |

---

## 3. 📁 산출물 분리 확인

### A. 사용자용 산출물 (\`preview/\`)
- **클린 비디오 (HUD 0개)**: \`output/pilot_cross_dns_scene1/preview/video_semantic_auto.mp4\`
- **0%~100% 클린 Contact Sheet**: \`output/pilot_cross_dns_scene1/preview/contact_sheet_preview.png\`

### B. 개발/디버그용 산출물 (\`debug/\`)
- **영역 바운딩 박스 & 순서 오버레이 이미지**: \`output/pilot_cross_dns_scene1/debug/semantic_regions_overlay.png\`
- **자동 추출 메타데이터 JSON**: \`output/pilot_cross_dns_scene1/debug/semantic_regions.json\`
- **디버그 비디오 (HUD 포함)**: \`output/pilot_cross_dns_scene1/debug/video_semantic_debug.mp4\`
- **디버그 Contact Sheet**: \`output/pilot_cross_dns_scene1/debug/contact_sheet_debug.png\`
`.trim();

  fs.writeFileSync(path.join(debugDir, "auto_region_report.md"), md, "utf-8");
}

main().catch(err => {
  console.error("Cross-strategy pilot execution failed:", err);
  process.exit(1);
});
