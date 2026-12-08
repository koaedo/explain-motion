import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { StorytellingArtGenerator } from "../src/hybrid/storytelling-art.js";
import { AutoRegionPlanner } from "../src/hybrid/auto-region-planner.js";
import { ContinuousMultiSceneAnimator, ContinuousSceneTimeline } from "../src/hybrid/continuous-multiscene-animator.js";
import { DeterministicQAEngine } from "../src/hybrid/deterministic-qa.js";

async function main() {
  console.log("🚀 [ExplainMotion V2.1] Continuous Canvas Mental Model RAG E2E Validation 시작...\n");

  const finalDir = path.resolve("output/final/rag_continuous");
  const debugDir = path.join(finalDir, "debug");
  const framesDir = path.join(debugDir, "frames");

  fs.mkdirSync(finalDir, { recursive: true });
  fs.mkdirSync(debugDir, { recursive: true });
  fs.mkdirSync(framesDir, { recursive: true });

  // ========================================================
  // STEP 1: 4개 씬 스토리텔링 일러스트 준비
  // ========================================================
  console.log("[1/6] 🎨 4개 씬 스토리텔링 일러스트 준비 (텍스트 0개)...");
  const artGen = new StorytellingArtGenerator();

  const sceneSpecs = [
    {
      index: 1,
      id: "rag_scene_01",
      title: "1. AI의 환각 한계 (닫힌 기억에 의존)",
      svg: artGen.generateRAGScene1SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-01.mp3"),
      duration: 10.3,
      coreIndices: [0, 1, 2, 3], // 학생, 질문베이스, AI로봇, 책상 유지
      tempIndices: [4]           // 임시 혼란 물음표/땀방울 제거
    },
    {
      index: 2,
      id: "rag_scene_02",
      title: "2. 오픈북 시험 비유 (지식 도서관 검색)",
      svg: artGen.generateRAGScene2SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-02.mp3"),
      duration: 10.5,
      coreIndices: [2, 3, 4],    // 도서관 서가, 돋보기 문서, 오픈북 정답 유지
      tempIndices: [0, 1]        // 임시 닫힌 책 및 전환 화살표 제거
    },
    {
      index: 3,
      id: "rag_scene_03",
      title: "3. RAG 물리적 결합 메커니즘 (지식+질문 -> AI 전달)",
      svg: artGen.generateRAGScene3SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-03.mp3"),
      duration: 11.2,
      coreIndices: [0, 1, 3, 4], // 지식DB, 결합트레이, 정독AI, 정답출력 유지
      tempIndices: [2]           // 임시 전달 화살표 정리
    },
    {
      index: 4,
      id: "rag_scene_04",
      title: "4. 핵심 요약 및 완전한 멘탈 모델 (R-A-G 3대 기둥)",
      svg: artGen.generateRAGScene4SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-04.mp3"),
      duration: 12.0,
      coreIndices: [0, 1, 2, 3, 4], // 전체 멘탈 모델 앵커 완결
      tempIndices: []
    }
  ];

  const illustrationPaths: string[] = [];
  for (let i = 0; i < sceneSpecs.length; i++) {
    const sc = sceneSpecs[i];
    const imgPath = path.join(debugDir, `scene_0${i + 1}.png`);
    await artGen.renderSceneToPNG(sc.svg, imgPath);
    illustrationPaths.push(imgPath);
    console.log(`  ✓ Scene ${i + 1} 생성 완료: ${imgPath}`);
  }

  // ========================================================
  // STEP 2: Semantic Region Auto-Planner 및 Persistence 타임라인 구축
  // ========================================================
  console.log("\n[2/6] 🤖 Semantic Region Auto-Planner & Cross-Scene Persistence 타임라인 구축...");
  const autoPlanner = new AutoRegionPlanner();

  const beatsPerScene = [
    autoPlanner.getRAGScene1NarrationBeats(),
    autoPlanner.getRAGScene2NarrationBeats(),
    autoPlanner.getRAGScene3NarrationBeats(),
    autoPlanner.getRAGScene4NarrationBeats()
  ];

  const continuousTimelines: ContinuousSceneTimeline[] = [];
  let globalCurTime = 0;

  for (let i = 0; i < sceneSpecs.length; i++) {
    const sc = sceneSpecs[i];
    const plan = autoPlanner.planAutoRegions(
      illustrationPaths[i],
      sc.id,
      sc.title,
      beatsPerScene[i],
      sc.duration
    );

    // 디버그 메타데이터 저장
    fs.writeFileSync(path.join(debugDir, `scene_0${i + 1}_regions.json`), JSON.stringify(plan, null, 2), "utf-8");
    const overlayPath = path.join(debugDir, `scene_0${i + 1}_overlay.png`);
    await autoPlanner.generateDebugOverlay(illustrationPaths[i], plan, overlayPath);

    const start = globalCurTime;
    const end = start + sc.duration;
    continuousTimelines.push({
      sceneIndex: sc.index,
      sceneId: sc.id,
      sceneTitle: sc.title,
      plan,
      audioPath: sc.audio,
      duration: sc.duration,
      globalStartTime: start,
      globalEndTime: end,
      coreRegionIndices: sc.coreIndices,
      temporaryRegionIndices: sc.tempIndices
    });
    globalCurTime = end;
    console.log(`  ✓ Scene ${i + 1} Timeline 완료: Core ${sc.coreIndices.length}개 / Temp ${sc.tempIndices.length}개 (${start.toFixed(1)}s ~ ${end.toFixed(1)}s)`);
  }

  // Storyboard.json 저장
  const storyboard = {
    title: "RAG(검색 증강 생성)란 무엇인가? - Continuous Canvas Edition",
    totalDuration: globalCurTime,
    canvasModel: "Single Continuous Whiteboard Mental Model (No Full Reset)",
    scenes: continuousTimelines.map(st => ({
      sceneIndex: st.sceneIndex,
      sceneId: st.sceneId,
      title: st.sceneTitle,
      startTime: st.globalStartTime,
      endTime: st.globalEndTime,
      duration: st.duration,
      persistedCoreRegions: st.coreRegionIndices.map(idx => st.plan.regions[idx]?.label),
      cleanedTemporaryRegions: st.temporaryRegionIndices.map(idx => st.plan.regions[idx]?.label),
      explanationFlow: st.plan.regions.map(r => r.label).join(" -> "),
      narration: st.plan.regions.map(r => r.narrationBeat).join(" ")
    }))
  };
  fs.writeFileSync(path.join(finalDir, "storyboard.json"), JSON.stringify(storyboard, null, 2), "utf-8");
  console.log(`  ✓ Storyboard 메타데이터 저장: ${path.join(finalDir, "storyboard.json")}`);

  // ========================================================
  // STEP 3: Master 오디오 병합 및 실시간 자막(subtitles.srt) 동기화
  // ========================================================
  console.log("\n[3/6] 🎙️ Master 오디오 병합 및 실시간 동기화 자막(subtitles.srt) 생성...");
  const masterAudioPath = path.join(debugDir, "master_narration.mp3");

  const concatListContent = sceneSpecs.map(sc => `file '${sc.audio.replace(/\\/g, "/")}'`).join("\n");
  const concatListPath = path.join(debugDir, "audio_concat_list.txt");
  fs.writeFileSync(concatListPath, concatListContent, "utf-8");
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatListPath}" -c copy "${masterAudioPath}"`, { stdio: "pipe" });
  console.log(`  ✓ Master 오디오 병합 완료: ${masterAudioPath}`);

  // Subtitles.srt 생성
  let srtContent = "";
  let cueIdx = 1;
  continuousTimelines.forEach(st => {
    let localTime = st.globalStartTime;
    st.plan.regions.forEach(r => {
      const cueStart = localTime;
      const cueEnd = cueStart + r.estimatedDrawDuration + 0.18;
      srtContent += `${cueIdx}\n${formatSrtTimestamp(cueStart)} --> ${formatSrtTimestamp(cueEnd)}\n${r.narrationBeat}\n\n`;
      cueIdx++;
      localTime = cueEnd;
    });
  });
  const subtitlesPath = path.join(finalDir, "subtitles.srt");
  fs.writeFileSync(subtitlesPath, srtContent.trim() + "\n", "utf-8");
  console.log(`  ✓ Subtitles.srt 자막 생성 완료: ${subtitlesPath}`);

  // ========================================================
  // STEP 4: Continuous Canvas 마스터 MP4 렌더링 (Zero Canvas Clear)
  // ========================================================
  console.log("\n[4/6] 🎬 Continuous Canvas 마스터 MP4 렌더링 (캔버스 지움 없이 지속 레이어 누적)...");
  const animator = new ContinuousMultiSceneAnimator();
  const outputMp4Path = path.join(finalDir, "output.mp4");
  await animator.renderContinuousVideo(continuousTimelines, masterAudioPath, outputMp4Path, framesDir);
  console.log(`  ✓ Continuous MP4 렌더링 완료: ${outputMp4Path}`);

  // ========================================================
  // STEP 5: Contact Sheets 생성 (Overview & Transition 전용)
  // ========================================================
  console.log("\n[5/6] 🖼️ Overview & Transition Contact Sheet 타일 생성...");
  const allFramesDir = path.join(framesDir, "all_1sec_frames");
  const transFramesDir = path.join(framesDir, "transition_frames");

  // A. Final 8-Tile Contact Sheet
  const contactSheetPath = path.join(finalDir, "final_contact_sheet.png");
  const sampleSecs = [2, 8, 14, 20, 26, 32, 38, 43];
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

  // B. Transition Persistence Contact Sheet (Scene 1->2, 2->3, 3->4 전환 프레임 6개 타일)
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
  // STEP 6: Deterministic QA Gate (Main Content ROI & Transition 감사)
  // ========================================================
  console.log("\n[6/6] 🛡️ Deterministic QA Gate (Main Content ROI 감사 및 실제 ffprobe 계측) 실행...");
  const qaEngine = new DeterministicQAEngine();
  const qaResult = qaEngine.auditFullVideo(
    outputMp4Path,
    masterAudioPath,
    subtitlesPath,
    allFramesDir,
    transFramesDir,
    illustrationPaths
  );

  fs.writeFileSync(path.join(debugDir, "deterministic_qa_report.json"), JSON.stringify(qaResult, null, 2), "utf-8");
  console.log(`  ✓ Deterministic QA 리포트 저장: ${path.join(debugDir, "deterministic_qa_report.json")}`);
  console.log(`  📊 실제 비디오 길이: ${qaResult.metrics.videoDurationSeconds}초 (ffprobe 계측)`);
  console.log(`  📊 Main Content ROI 평균 밀도: ${qaResult.metrics.averageMainContentRoiDensityPct}% (최소: ${qaResult.metrics.minMainContentRoiDensityPct}%)`);
  console.log(`  📊 씬 전환 중 Blank 지속시간: ${qaResult.metrics.maxNearBlankGapDurationSeconds}초 (기준 < 0.25s)`);
  console.log(`  📊 QA 판정: ${qaResult.status} (통과: ${qaResult.passedChecks}/${qaResult.totalChecks})`);

  if (!qaResult.passed) {
    console.error("❌ [QA 실패] Deterministic QA 검증 실패:", qaResult.failedChecks);
    process.exit(1);
  }

  console.log("\n✨ [성공] Continuous Canvas RAG E2E 렌더링 및 Deterministic QA가 완벽하게 통과되었습니다!");
}

function formatSrtTimestamp(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

main().catch(err => {
  console.error("Continuous RAG execution failed:", err);
  process.exit(1);
});
