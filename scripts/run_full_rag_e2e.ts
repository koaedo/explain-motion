import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { StorytellingArtGenerator } from "../src/hybrid/storytelling-art.js";
import { AutoRegionPlanner } from "../src/hybrid/auto-region-planner.js";
import { MultiSceneSemanticAnimator, FullRAGSceneTimeline } from "../src/hybrid/multiscene-semantic-animator.js";
import { DeterministicQAEngine } from "../src/hybrid/deterministic-qa.js";

async function main() {
  console.log("🚀 [ExplainMotion V2] Full RAG End-to-End Validation 파이프라인 시작...\n");

  const finalDir = path.resolve("output/final/rag");
  const debugDir = path.join(finalDir, "debug");
  const framesDir = path.join(debugDir, "frames");

  fs.mkdirSync(finalDir, { recursive: true });
  fs.mkdirSync(debugDir, { recursive: true });
  fs.mkdirSync(framesDir, { recursive: true });

  // ========================================================
  // STEP 1: 4개 씬 스토리텔링 일러스트 생성 (텍스트 0개)
  // ========================================================
  console.log("[1/6] 🎨 4개 씬 스토리텔링 일러스트 생성 중 (텍스트 0개, 화이트보드 펜 스타일)...");
  const artGen = new StorytellingArtGenerator();

  const sceneSpecs = [
    {
      id: "rag_scene_01",
      title: "1. AI의 환각 한계 (닫힌 기억에 의존)",
      svg: artGen.generateRAGScene1SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-01.mp3"),
      duration: 10.3
    },
    {
      id: "rag_scene_02",
      title: "2. 오픈북 시험 비유 (지식 도서관 검색)",
      svg: artGen.generateRAGScene2SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-02.mp3"),
      duration: 10.5
    },
    {
      id: "rag_scene_03",
      title: "3. RAG 물리적 메커니즘 (검색 문서 결합 후 AI 전달)",
      svg: artGen.generateRAGScene3SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-03.mp3"),
      duration: 11.2
    },
    {
      id: "rag_scene_04",
      title: "4. 핵심 요약 및 완전한 멘탈 모델 (R-A-G 3대 기둥)",
      svg: artGen.generateRAGScene4SVG(),
      audio: path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-04.mp3"),
      duration: 12.0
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
  // STEP 2: Semantic Region Auto-Planner로 전 씬 영역 자동 추출
  // ========================================================
  console.log("\n[2/6] 🤖 Semantic Region Auto-Planner로 4개 씬 영역 자동 추출 및 시퀀스 플래닝...");
  const autoPlanner = new AutoRegionPlanner();

  const beatsPerScene = [
    autoPlanner.getRAGScene1NarrationBeats(),
    autoPlanner.getRAGScene2NarrationBeats(),
    autoPlanner.getRAGScene3NarrationBeats(),
    autoPlanner.getRAGScene4NarrationBeats()
  ];

  const sceneTimelines: FullRAGSceneTimeline[] = [];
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

    // 디버그 메타데이터 JSON 및 오버레이 저장
    fs.writeFileSync(path.join(debugDir, `scene_0${i + 1}_regions.json`), JSON.stringify(plan, null, 2), "utf-8");
    const overlayPath = path.join(debugDir, `scene_0${i + 1}_overlay.png`);
    await autoPlanner.generateDebugOverlay(illustrationPaths[i], plan, overlayPath);

    const start = globalCurTime;
    const end = start + sc.duration;
    sceneTimelines.push({
      sceneId: sc.id,
      sceneTitle: sc.title,
      plan,
      audioPath: sc.audio,
      duration: sc.duration,
      globalStartTime: start,
      globalEndTime: end
    });
    globalCurTime = end;
    console.log(`  ✓ Scene ${i + 1} Plan 완료: ${plan.regions.length}개 영역 자동 추출 (${start.toFixed(1)}s ~ ${end.toFixed(1)}s)`);
  }

  // Storyboard.json 저장
  const storyboard = {
    title: "RAG(검색 증강 생성)란 무엇인가?",
    totalDuration: globalCurTime,
    targetAudience: "Beginner (ELI5)",
    scenes: sceneTimelines.map((st, idx) => ({
      sceneIndex: idx + 1,
      sceneId: st.sceneId,
      title: st.sceneTitle,
      startTime: st.globalStartTime,
      endTime: st.globalEndTime,
      duration: st.duration,
      regionsCount: st.plan.regions.length,
      explanationFlow: st.plan.regions.map(r => r.label).join(" -> "),
      narration: st.plan.regions.map(r => r.narrationBeat).join(" ")
    }))
  };
  fs.writeFileSync(path.join(finalDir, "storyboard.json"), JSON.stringify(storyboard, null, 2), "utf-8");
  console.log(`  ✓ Storyboard 메타데이터 저장: ${path.join(finalDir, "storyboard.json")}`);

  // ========================================================
  // STEP 3: 오디오 결합 (Master Narration) 및 자막 (subtitles.srt) 생성
  // ========================================================
  console.log("\n[3/6] 🎙️ Master 오디오 병합 및 실시간 싱크 자막(subtitles.srt) 생성...");
  const masterAudioPath = path.join(debugDir, "master_narration.mp3");

  const concatListContent = sceneSpecs.map(sc => `file '${sc.audio.replace(/\\/g, "/")}'`).join("\n");
  const concatListPath = path.join(debugDir, "audio_concat_list.txt");
  fs.writeFileSync(concatListPath, concatListContent, "utf-8");
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatListPath}" -c copy "${masterAudioPath}"`, { stdio: "pipe" });
  console.log(`  ✓ Master 오디오 병합 완료: ${masterAudioPath}`);

  // Subtitles.srt 생성
  let srtContent = "";
  let cueIdx = 1;
  sceneTimelines.forEach(st => {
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
  // STEP 4: Full RAG 마스터 MP4 렌더링 (클린 Preview)
  // ========================================================
  console.log("\n[4/6] 🎬 Full RAG 연속 마스터 MP4 렌더링 (HUD 배지 0개, 부드러운 전환)...");
  const animator = new MultiSceneSemanticAnimator();
  const outputMp4Path = path.join(finalDir, "output.mp4");
  await animator.renderFullVideo(sceneTimelines, masterAudioPath, outputMp4Path, framesDir, true);
  console.log(`  ✓ 최종 MP4 렌더링 완료: ${outputMp4Path}`);

  // ========================================================
  // STEP 5: Final Contact Sheet 타일 생성 (전 구간 8타일 배열)
  // ========================================================
  console.log("\n[5/6] 🖼️ 전체 영상 대표 8-타일 Contact Sheet 생성...");
  const allFramesDir = path.join(framesDir, "all_1sec_frames");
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

  // ========================================================
  // STEP 6: Deterministic QA Gate 실행
  // ========================================================
  console.log("\n[6/6] 🛡️ Deterministic QA Gate (결정론적 픽셀/해상도/오디오 전수 감사) 실행...");
  const qaEngine = new DeterministicQAEngine();
  const qaResult = qaEngine.auditFullVideo(
    outputMp4Path,
    masterAudioPath,
    subtitlesPath,
    allFramesDir,
    illustrationPaths
  );

  fs.writeFileSync(path.join(debugDir, "deterministic_qa_report.json"), JSON.stringify(qaResult, null, 2), "utf-8");
  console.log(`  ✓ Deterministic QA 리포트 저장: ${path.join(debugDir, "deterministic_qa_report.json")}`);
  console.log(`  📊 QA 결과: ${qaResult.status} (통과율: ${qaResult.passedChecks}/${qaResult.totalChecks}, 평균 픽셀 밀도: ${qaResult.metrics.averageContentDensityPct}%)`);

  if (!qaResult.passed) {
    console.error("❌ [QA 실패] Deterministic QA 검증을 통과하지 못했습니다:", qaResult.failedChecks);
    process.exit(1);
  }

  console.log("\n✨ [성공] Full RAG End-to-End 비디오 생성 및 Deterministic QA가 완벽하게 통과되었습니다!");
}

function formatSrtTimestamp(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

main().catch(err => {
  console.error("Full RAG E2E execution failed:", err);
  process.exit(1);
});
