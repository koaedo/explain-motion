import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { SemanticSceneGraph } from "../src/hybrid/scene-graph.js";
import { SceneGraphAnimator } from "../src/hybrid/scene-graph-animator.js";
import { ClutterQAEngine } from "../src/hybrid/clutter-qa.js";
import { DeterministicQAEngine } from "../src/hybrid/deterministic-qa.js";

async function main() {
  console.log("🚀 [ExplainMotion V2.2] Full RAG Continuous Semantic Scene Graph E2E 시작...\n");

  const finalDir = path.resolve("output/final/rag_v22");
  const debugDir = path.join(finalDir, "debug");
  const framesDir = path.join(debugDir, "frames");
  const assetsDir = path.join(debugDir, "assets");

  fs.mkdirSync(finalDir, { recursive: true });
  fs.mkdirSync(debugDir, { recursive: true });
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  // ========================================================
  // STEP 1: Full RAG Semantic Scene Graph 구축 (No Ghost Overlap)
  // ========================================================
  console.log("[1/6] 🌐 4개 씬 Full Semantic Scene Graph 및 Entity Operations 타임라인 구축 중...");
  const sceneGraph = new SemanticSceneGraph("RAG(검색 증강 생성)란 무엇인가?");
  sceneGraph.buildFullRAGGraph(assetsDir);

  const graphState = sceneGraph.getState();

  // Debug JSON 저장
  fs.writeFileSync(path.join(debugDir, "semantic_scene_graph.json"), JSON.stringify(graphState, null, 2), "utf-8");
  fs.writeFileSync(path.join(debugDir, "entity_operations.json"), JSON.stringify(graphState.operationsTimeline, null, 2), "utf-8");
  console.log(`  ✓ [DEBUG] semantic_scene_graph.json 저장 완료`);
  console.log(`  ✓ [DEBUG] entity_operations.json 저장 완료 (${graphState.operationsTimeline.length}개 Entity Operations)`);

  // 시각적 점유 오버레이 이미지 생성
  const occupancyOverlayPath = path.join(debugDir, "occupancy_overlay.png");
  await sceneGraph.generateOccupancyOverlay(occupancyOverlayPath);
  console.log(`  ✓ [DEBUG] occupancy_overlay.png 생성 완료: ${occupancyOverlayPath}`);

  // ========================================================
  // STEP 2: Clutter & Duplication QA Engine 감사 (Zero Ghost Overlap)
  // ========================================================
  console.log("\n[2/6] 🛡️ Clutter & Duplication QA Engine 감사 실행...");
  const clutterQA = new ClutterQAEngine();
  const clutterResult = clutterQA.auditSceneGraph(graphState);

  fs.writeFileSync(path.join(debugDir, "duplication_qa_report.json"), JSON.stringify(clutterResult, null, 2), "utf-8");
  console.log(`  ✓ [DEBUG] duplication_qa_report.json 저장 완료`);
  console.log(`  📊 중복 Entity 발생: ${clutterResult.metrics.duplicateEntityIncidents}건, 과도한 바운딩박스 겹침: ${clutterResult.metrics.excessiveOverlapIncidents}건`);
  console.log(`  📊 Clutter QA 판정: ${clutterResult.status} (통과: ${clutterResult.passedAudits}/${clutterResult.totalAudits})`);

  if (!clutterResult.passed) {
    console.error("❌ [QA 실패] Clutter QA 검증 실패:", clutterResult.failedAudits);
    process.exit(1);
  }

  // ========================================================
  // STEP 3: 4개 씬 마스터 오디오 병합 및 자막 동기화
  // ========================================================
  console.log("\n[3/6] 🎙️ 4개 씬 마스터 오디오 병합 및 자막(subtitles.srt) 동기화...");
  const masterAudioPath = path.join(debugDir, "master_narration.mp3");
  const audioTracks = [
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-01.mp3"),
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-02.mp3"),
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-03.mp3"),
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-04.mp3")
  ];

  const concatList = audioTracks.map(a => `file '${a.replace(/\\/g, "/")}'`).join("\n");
  const concatListPath = path.join(debugDir, "audio_concat.txt");
  fs.writeFileSync(concatListPath, concatList, "utf-8");
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatListPath}" -c copy "${masterAudioPath}"`, { stdio: "pipe" });
  console.log(`  ✓ Master 오디오 병합 완료: ${masterAudioPath}`);

  // Subtitles.srt 복사
  const subtitlesSrc = path.resolve("output/final/rag_continuous/subtitles.srt");
  const subtitlesDst = path.join(finalDir, "subtitles.srt");
  fs.copyFileSync(subtitlesSrc, subtitlesDst);
  console.log(`  ✓ Subtitles.srt 동기화 완료: ${subtitlesDst}`);

  // Storyboard.json 저장
  const storyboard = {
    title: "RAG(검색 증강 생성)란 무엇인가? - V2.2 Semantic Scene Graph Edition",
    architecture: "Semantic Scene Graph + Entity Operations (No Image Stacking, Zero Ghost Overlap)",
    scenes: [
      {
        sceneIndex: 1,
        title: "1. AI의 환각 한계 (닫힌 기억에 의존)",
        timeRange: "0.0s ~ 10.3s",
        activeEntities: ["user_01 [questioning]", "ai_01 [confused]", "temp_confusion_fx"],
        narration: "인공지능에게 최신 전문 지식을 물어보면, 과거에 외워둔 한정된 기억에만 의존해 엉뚱한 대답(환각)을 내놓습니다."
      },
      {
        sceneIndex: 2,
        title: "2. 오픈북 시험 비유 (지식 도서관 검색)",
        timeRange: "10.3s ~ 20.8s",
        activeEntities: ["user_01 [KEEP]", "knowledge_library [ADD&DRAW]", "ai_01 [MOVE_ASIDE & DEEMPHASIZE]"],
        narration: "RAG는 먼저 질문에 맞는 정답이 들어있는 최신 지식 문서를 찾아옵니다. 머리로만 풀지 않고 관련 책을 찾아보는 '오픈북 시험'과 같은 원리입니다."
      },
      {
        sceneIndex: 3,
        title: "3. RAG 물리적 결합 메커니즘 (지식+질문 -> AI 전달)",
        timeRange: "20.8s ~ 32.0s",
        activeEntities: ["knowledge_library [KEEP]", "document_tray_01 [ADD&DRAW]", "ai_01 [TRANSFORM: reading]"],
        narration: "찾아낸 신뢰할 수 있는 문서를 질문과 함께 묶어서 AI에게 건네주면, AI는 상상하지 않고 건네받은 문서를 보며 정확하게 요약하고 답변합니다."
      },
      {
        sceneIndex: 4,
        title: "4. 핵심 요약 및 완전한 멘탈 모델 (R-A-G 3대 기둥 수렴)",
        timeRange: "32.0s ~ 40.83s",
        activeEntities: ["user_01 [TRANSFORM: satisfied]", "knowledge_library [HIGHLIGHT: R]", "document_tray_01 [HIGHLIGHT: A]", "ai_01 [TRANSFORM: confident, HIGHLIGHT: G]", "golden_anchor_01 [ADD&DRAW]"],
        narration: "정리하자면, RAG는 검색하고(R), 근거를 더해(A), 답변을 생성하는(G) 기술입니다. AI에게 믿을 수 있는 최신 오픈북 백과사전을 쥐어주는 셈입니다."
      }
    ]
  };
  fs.writeFileSync(path.join(finalDir, "storyboard.json"), JSON.stringify(storyboard, null, 2), "utf-8");
  console.log(`  ✓ Storyboard 메타데이터 저장: ${path.join(finalDir, "storyboard.json")}`);

  // ========================================================
  // STEP 4: Full RAG V2.2 마스터 MP4 렌더링
  // ========================================================
  console.log("\n[4/6] 🎬 Full RAG V2.2 마스터 MP4 렌더링 (Zero Canvas Clear, Pure Entity Orchestration)...");
  const animator = new SceneGraphAnimator();
  const outputMp4Path = path.join(finalDir, "output.mp4");
  await animator.renderFullRAGVideo(sceneGraph, masterAudioPath, outputMp4Path, framesDir);
  console.log(`  ✓ 마스터 MP4 렌더링 완료: ${outputMp4Path}`);

  // ========================================================
  // STEP 5: Contact Sheets 생성 (Overview & Transition 전용)
  // ========================================================
  console.log("\n[5/6] 🖼️ Final Overview 및 Transition Contact Sheet 생성 중...");
  const allFramesDir = path.join(framesDir, "all_1sec_frames");
  const transFramesDir = path.join(framesDir, "transition_frames");

  // A. Final 8-Tile Contact Sheet
  const contactSheetPath = path.join(finalDir, "final_contact_sheet.png");
  const sampleSecs = [2, 8, 14, 20, 26, 30, 35, 40];
  const sampleFramePaths = sampleSecs.map(s => path.join(allFramesDir, `frame_sec_${String(s).padStart(3, "0")}.png`));

  const cInputArgs = sampleFramePaths.map(f => `-i "${f}"`).join(" ");
  const cFilter = `
    nullsrc=size=3840x1080 [base];
    ${sampleFramePaths.map((_, i) => `[${i}:v] scale=960:540 [v${i}];`).join(" ")}
    [base][v0] overlay=0:0 [t0];
    [t0][v1] overlay=960:0 [t1];
    [t1][v2] overlay=1920:0 [t2];
    [t2][v3] overlay=2880:0 [t3];
    [t3][v4] overlay=0:540 [t4];
    [t4][v5] overlay=960:540 [t5];
    [t5][v6] overlay=1920:540 [t6];
    [t6][v7] overlay=2880:540
  `.replace(/\s+/g, " ").trim();

  execSync(`ffmpeg -y ${cInputArgs} -filter_complex "${cFilter}" -frames:v 1 "${contactSheetPath}"`, { stdio: "pipe" });
  console.log(`  ✓ Final Contact Sheet 생성 완료: ${contactSheetPath}`);

  // B. Transition Persistence Contact Sheet
  const transSheetPath = path.join(finalDir, "transition_contact_sheet.png");
  const transFiles = fs.readdirSync(transFramesDir).filter(f => f.endsWith(".png")).sort();
  const selectedTrans = [
    transFiles[0] || transFiles[0],
    transFiles[Math.floor(transFiles.length * 0.2)] || transFiles[0],
    transFiles[Math.floor(transFiles.length * 0.4)] || transFiles[0],
    transFiles[Math.floor(transFiles.length * 0.6)] || transFiles[0],
    transFiles[Math.floor(transFiles.length * 0.8)] || transFiles[0],
    transFiles[transFiles.length - 1] || transFiles[0]
  ].map(f => path.join(transFramesDir, f));

  const tInputArgs = selectedTrans.map(f => `-i "${f}"`).join(" ");
  const tFilter = `
    nullsrc=size=2880x720 [base];
    ${selectedTrans.map((_, i) => `[${i}:v] scale=960:360 [v${i}];`).join(" ")}
    [base][v0] overlay=0:0 [t0];
    [t0][v1] overlay=960:0 [t1];
    [t1][v2] overlay=1920:0 [t2];
    [t2][v3] overlay=0:360 [t3];
    [t3][v4] overlay=960:360 [t4];
    [t4][v5] overlay=1920:360
  `.replace(/\s+/g, " ").trim();

  execSync(`ffmpeg -y ${tInputArgs} -filter_complex "${tFilter}" -frames:v 1 "${transSheetPath}"`, { stdio: "pipe" });
  console.log(`  ✓ Transition Persistence Contact Sheet 생성 완료: ${transSheetPath}`);

  // ========================================================
  // STEP 6: Deterministic QA Gate (실제 ffprobe 계측 기반)
  // ========================================================
  console.log("\n[6/6] 🛡️ Deterministic QA Gate (Main Content ROI 및 실제 ffprobe 계측) 실행...");
  const qaEngine = new DeterministicQAEngine();
  const qaResult = qaEngine.auditFullVideo(
    outputMp4Path,
    masterAudioPath,
    subtitlesDst,
    allFramesDir,
    transFramesDir,
    []
  );

  fs.writeFileSync(path.join(debugDir, "deterministic_qa_report.json"), JSON.stringify(qaResult, null, 2), "utf-8");
  console.log(`  ✓ Deterministic QA 리포트 저장: ${path.join(debugDir, "deterministic_qa_report.json")}`);
  console.log(`  📊 실제 비디오 스트림 길이: ${qaResult.metrics.videoDurationSeconds}초 (ffprobe 실측)`);
  console.log(`  📊 실제 오디오 스트림 길이: ${qaResult.metrics.audioDurationSeconds}초 (ffprobe 실측)`);
  console.log(`  📊 Main Content ROI 평균 밀도: ${qaResult.metrics.averageMainContentRoiDensityPct}% (최소: ${qaResult.metrics.minMainContentRoiDensityPct}%)`);
  console.log(`  📊 씬 전환 중 Blank 지속시간: ${qaResult.metrics.maxNearBlankGapDurationSeconds}초 (기준 < 0.25s)`);
  console.log(`  📊 QA 판정: ${qaResult.status} (통과: ${qaResult.passedChecks}/${qaResult.totalChecks})`);

  if (!qaResult.passed) {
    console.error("❌ [QA 실패] Deterministic QA 검증 실패:", qaResult.failedChecks);
    process.exit(1);
  }

  console.log("\n✨ [성공] Full RAG V2.2 Semantic Scene Graph E2E 파이프라인이 완벽하게 완료되었습니다!");
}

main().catch(err => {
  console.error("Full RAG V2.2 execution failed:", err);
  process.exit(1);
});
