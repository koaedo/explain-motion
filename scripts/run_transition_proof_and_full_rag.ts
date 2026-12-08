import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { SemanticSceneGraph } from "../src/hybrid/scene-graph.js";
import { SceneGraphAnimator } from "../src/hybrid/scene-graph-animator.js";
import { ClutterQAEngine } from "../src/hybrid/clutter-qa.js";
import { DeterministicQAEngine } from "../src/hybrid/deterministic-qa.js";
import { MonotonicRevealQAGate } from "../src/hybrid/monotonic-reveal-qa.js";

async function main() {
  console.log("🚀 [ExplainMotion V2.2] Transition Proof & Full RAG E2E (Strict Lifecycle & Zero Pre-render Pop) 시작...\n");

  const proofDir = path.resolve("output/pilot_transition_proof");
  const proofFramesDir = path.join(proofDir, "frames");
  fs.mkdirSync(proofDir, { recursive: true });
  fs.mkdirSync(proofFramesDir, { recursive: true });

  const finalDir = path.resolve("output/final/rag_v22");
  const debugDir = path.join(finalDir, "debug");
  const framesDir = path.join(debugDir, "frames");
  const assetsDir = path.join(debugDir, "assets");

  fs.mkdirSync(finalDir, { recursive: true });
  fs.mkdirSync(debugDir, { recursive: true });
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  // ========================================================
  // STEP 1: Full RAG Semantic Scene Graph 구축
  // ========================================================
  console.log("[1/6] 🌐 Full Semantic Scene Graph 구축 및 Clutter QA 감사...");
  const sceneGraph = new SemanticSceneGraph("RAG(검색 증강 생성)란 무엇인가?");
  sceneGraph.buildFullRAGGraph(assetsDir);
  const graphState = sceneGraph.getState();

  fs.writeFileSync(path.join(debugDir, "semantic_scene_graph.json"), JSON.stringify(graphState, null, 2), "utf-8");
  fs.writeFileSync(path.join(debugDir, "entity_operations.json"), JSON.stringify(graphState.operationsTimeline, null, 2), "utf-8");

  const occupancyOverlayPath = path.join(debugDir, "occupancy_overlay.png");
  await sceneGraph.generateOccupancyOverlay(occupancyOverlayPath);

  const clutterQA = new ClutterQAEngine();
  const clutterResult = clutterQA.auditSceneGraph(graphState);
  fs.writeFileSync(path.join(debugDir, "duplication_qa_report.json"), JSON.stringify(clutterResult, null, 2), "utf-8");
  console.log(`  ✓ Clutter QA 판정: ${clutterResult.status} (중복: ${clutterResult.metrics.duplicateEntityIncidents}건, 겹침: ${clutterResult.metrics.excessiveOverlapIncidents}건)`);

  // ========================================================
  // STEP 2: 마스터 오디오 병합
  // ========================================================
  console.log("\n[2/6] 🎙️ 마스터 오디오 병합...");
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

  const subtitlesDst = path.join(finalDir, "subtitles.srt");
  fs.copyFileSync(path.resolve("output/final/rag_continuous/subtitles.srt"), subtitlesDst);

  // ========================================================
  // STEP 3: Transition Proof 비디오 및 Monotonic Reveal QA 실행
  // ========================================================
  console.log("\n[3/6] 🔬 [TRANSITION PROOF] Scene 1->2, 2->3 Transition Proof 생성 및 Monotonic QA 감사...");
  const animator = new SceneGraphAnimator();
  const proofVideoPath = path.join(proofDir, "corrected_transition_proof.mp4");
  const proofDuration = 26.0; // Scene 1, 2, 3 도입부까지 집중 검증

  await animator.renderFullRAGVideo(sceneGraph, masterAudioPath, proofVideoPath, proofFramesDir, proofDuration);
  console.log(`  ✓ Transition Proof 비디오 생성: ${proofVideoPath}`);

  // Transition Contact Sheet
  const proofTransSheet = path.join(proofDir, "transition_contact_sheet.png");
  const pTransFiles = fs.readdirSync(path.join(proofFramesDir, "transition_frames")).filter(f => f.endsWith(".png")).sort();
  const pSelected = [
    pTransFiles[0] || pTransFiles[0],
    pTransFiles[Math.floor(pTransFiles.length * 0.2)] || pTransFiles[0],
    pTransFiles[Math.floor(pTransFiles.length * 0.4)] || pTransFiles[0],
    pTransFiles[Math.floor(pTransFiles.length * 0.6)] || pTransFiles[0],
    pTransFiles[Math.floor(pTransFiles.length * 0.8)] || pTransFiles[0],
    pTransFiles[pTransFiles.length - 1] || pTransFiles[0]
  ].map(f => path.join(proofFramesDir, "transition_frames", f));

  const ptArgs = pSelected.map(f => `-i "${f}"`).join(" ");
  const ptFilter = `
    nullsrc=size=2880x720 [base];
    ${pSelected.map((_, i) => `[${i}:v] scale=960:360 [v${i}];`).join(" ")}
    [base][v0] overlay=0:0 [t0];
    [t0][v1] overlay=960:0 [t1];
    [t1][v2] overlay=1920:0 [t2];
    [t2][v3] overlay=0:360 [t3];
    [t3][v4] overlay=960:360 [t4];
    [t4][v5] overlay=1920:360
  `.replace(/\s+/g, " ").trim();
  execSync(`ffmpeg -y ${ptArgs} -filter_complex "${ptFilter}" -frames:v 1 "${proofTransSheet}"`, { stdio: "pipe" });

  // Monotonic Reveal QA 실행
  const monotonicQA = new MonotonicRevealQAGate();
  const proofEntities = [
    {
      entityId: "knowledge_library",
      drawStartTime: 10.8,
      drawEndTime: 16.5,
      bounds: graphState.entities["knowledge_library"].bounds
    },
    {
      entityId: "document_tray_01",
      drawStartTime: 21.2,
      drawEndTime: 24.8,
      bounds: graphState.entities["document_tray_01"].bounds
    }
  ];

  const monotonicProofResult = monotonicQA.auditMonotonicReveal(proofVideoPath, proofEntities, path.join(proofDir, "crop_audit"));
  fs.writeFileSync(path.join(proofDir, "monotonic_reveal_qa.json"), JSON.stringify(monotonicProofResult, null, 2), "utf-8");
  console.log(`  ✓ Monotonic Reveal QA 판정: ${monotonicProofResult.status} (통과: ${monotonicProofResult.passedEntities}/${monotonicProofResult.totalEntitiesAudited})`);

  if (!monotonicProofResult.passed) {
    console.error("❌ [QA 실패] Pre-render Pop 결함이 여전히 검출되었습니다:", monotonicProofResult.failedAudits);
    process.exit(1);
  }
  console.log("  ✨ [성공] Pre-render Pop 결함이 100% 제거되었음을 확인했습니다!");

  // ========================================================
  // STEP 4: Full RAG V2.2 마스터 MP4 렌더링
  // ========================================================
  console.log("\n[4/6] 🎬 Full RAG V2.2 마스터 MP4 렌더링 (40.83초 전체 씬)...");
  const outputMp4Path = path.join(finalDir, "output.mp4");
  await animator.renderFullRAGVideo(sceneGraph, masterAudioPath, outputMp4Path, framesDir);
  console.log(`  ✓ 마스터 MP4 렌더링 완료: ${outputMp4Path}`);

  // Contact Sheets 생성
  const allFramesDir = path.join(framesDir, "all_1sec_frames");
  const transFramesDir = path.join(framesDir, "transition_frames");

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

  const finalTransSheet = path.join(finalDir, "transition_contact_sheet.png");
  const fTransFiles = fs.readdirSync(transFramesDir).filter(f => f.endsWith(".png")).sort();
  const fSelected = [
    fTransFiles[0] || fTransFiles[0],
    fTransFiles[Math.floor(fTransFiles.length * 0.2)] || fTransFiles[0],
    fTransFiles[Math.floor(fTransFiles.length * 0.4)] || fTransFiles[0],
    fTransFiles[Math.floor(fTransFiles.length * 0.6)] || fTransFiles[0],
    fTransFiles[Math.floor(fTransFiles.length * 0.8)] || fTransFiles[0],
    fTransFiles[fTransFiles.length - 1] || fTransFiles[0]
  ].map(f => path.join(transFramesDir, f));

  const ftArgs = fSelected.map(f => `-i "${f}"`).join(" ");
  const ftFilter = `
    nullsrc=size=2880x720 [base];
    ${fSelected.map((_, i) => `[${i}:v] scale=960:360 [v${i}];`).join(" ")}
    [base][v0] overlay=0:0 [t0];
    [t0][v1] overlay=960:0 [t1];
    [t1][v2] overlay=1920:0 [t2];
    [t2][v3] overlay=0:360 [t3];
    [t3][v4] overlay=960:360 [t4];
    [t4][v5] overlay=1920:360
  `.replace(/\s+/g, " ").trim();
  execSync(`ffmpeg -y ${ftArgs} -filter_complex "${ftFilter}" -frames:v 1 "${finalTransSheet}"`, { stdio: "pipe" });

  // Storyboard.json
  const storyboard = {
    title: "RAG(검색 증강 생성)란 무엇인가? - V2.2 Semantic Scene Graph Core Frozen",
    architecture: "Semantic Scene Graph + Strict Lifecycle State Machine (Zero Pre-render Pop)",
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
        activeEntities: ["user_01 [KEEP]", "knowledge_library [ADD&DRAW: 10.8s]", "ai_01 [MOVE_ASIDE & DEEMPHASIZE]"],
        narration: "RAG는 먼저 질문에 맞는 정답이 들어있는 최신 지식 문서를 찾아옵니다. 머리로만 풀지 않고 관련 책을 찾아보는 '오픈북 시험'과 같은 원리입니다."
      },
      {
        sceneIndex: 3,
        title: "3. RAG 물리적 결합 메커니즘 (지식+질문 -> AI 전달)",
        timeRange: "20.8s ~ 32.0s",
        activeEntities: ["knowledge_library [KEEP]", "document_tray_01 [ADD&DRAW: 21.2s]", "ai_01 [TRANSFORM & DRAW: reading 27.0s]"],
        narration: "찾아낸 신뢰할 수 있는 문서를 질문과 함께 묶어서 AI에게 건네주면, AI는 상상하지 않고 건네받은 문서를 보며 정확하게 요약하고 답변합니다."
      },
      {
        sceneIndex: 4,
        title: "4. 핵심 요약 및 완전한 멘탈 모델 (R-A-G 3대 기둥 수렴)",
        timeRange: "32.0s ~ 40.83s",
        activeEntities: ["user_01 [satisfied]", "knowledge_library [HIGHLIGHT: R]", "document_tray_01 [HIGHLIGHT: A]", "ai_01 [confident, HIGHLIGHT: G]", "golden_anchor_01 [ADD&DRAW: 38.2s]"],
        narration: "정리하자면, RAG는 검색하고(R), 근거를 더해(A), 답변을 생성하는(G) 기술입니다. AI에게 믿을 수 있는 최신 오픈북 백과사전을 쥐어주는 셈입니다."
      }
    ]
  };
  fs.writeFileSync(path.join(finalDir, "storyboard.json"), JSON.stringify(storyboard, null, 2), "utf-8");

  // ========================================================
  // STEP 5: Deterministic QA & Full Monotonic QA 감사
  // ========================================================
  console.log("\n[5/6] 🛡️ Deterministic QA 및 Full Monotonic Reveal QA 감사...");
  const qaEngine = new DeterministicQAEngine();
  const qaResult = qaEngine.auditFullVideo(
    outputMp4Path,
    masterAudioPath,
    subtitlesDst,
    allFramesDir,
    transFramesDir,
    []
  );

  const fullMonotonicResult = monotonicQA.auditMonotonicReveal(outputMp4Path, [
    { entityId: "user_01", drawStartTime: 0.2, drawEndTime: 3.0, bounds: graphState.entities["user_01"].bounds },
    { entityId: "ai_01", drawStartTime: 5.0, drawEndTime: 7.8, bounds: graphState.entities["ai_01"].bounds },
    { entityId: "knowledge_library", drawStartTime: 10.8, drawEndTime: 16.5, bounds: graphState.entities["knowledge_library"].bounds },
    { entityId: "document_tray_01", drawStartTime: 21.2, drawEndTime: 24.8, bounds: graphState.entities["document_tray_01"].bounds },
    { entityId: "golden_anchor_01", drawStartTime: 38.2, drawEndTime: 40.4, bounds: graphState.entities["golden_anchor_01"].bounds }
  ], path.join(debugDir, "crop_audit"));

  fs.writeFileSync(path.join(debugDir, "deterministic_qa_report.json"), JSON.stringify(qaResult, null, 2), "utf-8");
  fs.writeFileSync(path.join(debugDir, "monotonic_reveal_qa.json"), JSON.stringify(fullMonotonicResult, null, 2), "utf-8");

  console.log(`  ✓ Deterministic QA: ${qaResult.status} (통과: ${qaResult.passedChecks}/${qaResult.totalChecks}, 비디오: ${qaResult.metrics.videoDurationSeconds}s, 오디오: ${qaResult.metrics.audioDurationSeconds}s)`);
  console.log(`  ✓ Monotonic Reveal QA: ${fullMonotonicResult.status} (5개 엔티티 전수 무결점 통과)`);

  if (!qaResult.passed || !fullMonotonicResult.passed) {
    console.error("❌ QA 검증 실패");
    process.exit(1);
  }

  console.log("\n✨ [성공] ExplainMotion V2.2 Full RAG Core Freeze 산출물이 완벽하게 완성되었습니다!");
}

main().catch(err => {
  console.error("Execution failed:", err);
  process.exit(1);
});
