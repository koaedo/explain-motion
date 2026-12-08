import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { V3VectorRenderer } from "../src/v3/v3-vector-renderer.js";
import { createRagV30Spec } from "../src/v3/specs/rag-v30-spec.js";
import { createAgenticDeckV30Spec } from "../src/v3/specs/agentic-deck-v30-spec.js";
import { DeterministicQAEngine } from "../src/hybrid/deterministic-qa.js";
import { MonotonicRevealQAGate, EntityDrawAuditSpec } from "../src/hybrid/monotonic-reveal-qa.js";
import { TTSManager } from "../src/audio/tts.js";
import { ExplainerSceneDSL } from "../src/types/schema.js";

async function runRagV30Upgrade(renderer: V3VectorRenderer, detQA: DeterministicQAEngine, monoQA: MonotonicRevealQAGate) {
  console.log("\n========================================================");
  console.log("🎬 [1/2] ExplainMotion V3.0 — RAG 오픈북 멘탈 모델 (V2.2 -> V3.0 업그레이드) 렌더링");
  console.log("========================================================\n");

  const outDir = path.resolve("output/final/rag_v30");
  const debugDir = path.join(outDir, "debug");
  fs.mkdirSync(debugDir, { recursive: true });

  // 기존 V2.2 마스터 오디오 및 자막 재사용 (1:1 공정 비교 보장)
  const v22Audio = path.resolve("output/final/rag_v22/debug/master_narration.mp3");
  const fallbackTracks = [
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-01.mp3"),
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-02.mp3"),
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-03.mp3"),
    path.resolve("output/samples/rag_hybrid/audio_tracks/rag-scene-04.mp3")
  ];

  let masterAudio = path.join(outDir, "master_narration.mp3");
  if (fs.existsSync(v22Audio)) {
    fs.copyFileSync(v22Audio, masterAudio);
  } else {
    const concatTxt = path.join(debugDir, "audio_concat.txt");
    fs.writeFileSync(concatTxt, fallbackTracks.map(p => `file '${p.replace(/\\/g, "/")}'`).join("\n"), "utf-8");
    execSync(`ffmpeg -y -f concat -safe 0 -i "${concatTxt}" -c copy "${masterAudio}"`, { stdio: "pipe" });
  }

  const srtSrc = path.resolve("output/final/rag_v22/subtitles.srt");
  const srtDst = path.join(outDir, "subtitles.srt");
  if (fs.existsSync(srtSrc)) fs.copyFileSync(srtSrc, srtDst);

  const spec = createRagV30Spec();
  fs.writeFileSync(path.join(outDir, "storyboard_v30.json"), JSON.stringify(spec, null, 2), "utf-8");

  const res = await renderer.renderSpecToVideo(spec, masterAudio, outDir, [10.3, 20.8, 32.0]);
  console.log(`  ✓ RAG V3.0 MP4 생성 완료: ${res.videoPath}`);

  // Deterministic QA
  const detReport = detQA.auditFullVideo(
    res.videoPath,
    masterAudio,
    srtDst,
    res.allFramesDir,
    res.transitionFramesDir,
    []
  );
  fs.writeFileSync(path.join(debugDir, "deterministic_qa_report.json"), JSON.stringify(detReport, null, 2), "utf-8");
  console.log(`  📊 [RAG V3.0 Deterministic QA] 상태: ${detReport.status} (${detReport.passedChecks}/${detReport.totalChecks}) | 평균 ROI 밀도: ${detReport.metrics.averageMainContentRoiDensityPct}% | Blank Gap: ${detReport.metrics.maxNearBlankGapDurationSeconds}s`);

  // Monotonic Reveal QA
  const auditSpecs: EntityDrawAuditSpec[] = spec.timeline
    .filter(seg => {
      const ent = spec.entities.find(e => e.entityId === seg.entityId);
      return ent && ent.persistence === "CORE";
    })
    .map(seg => {
      const ent = spec.entities.find(e => e.entityId === seg.entityId)!;
      return {
        entityId: ent.entityId,
        label: ent.variants[ent.defaultVariant].titleLabel,
        actualDrawStart: seg.drawStart,
        actualDrawEnd: seg.drawEnd,
        bounds: ent.bounds,
        svgContent: res.entityMaskSvgs[ent.entityId]
      };
    });

  const monoReport = await monoQA.auditMonotonicReveal(res.videoPath, auditSpecs, path.join(debugDir, "mono_temp"));
  fs.writeFileSync(path.join(debugDir, "monotonic_qa_report.json"), JSON.stringify(monoReport, null, 2), "utf-8");
  console.log(`  📊 [RAG V3.0 Monotonic Reveal QA] 상태: ${monoReport.status} (${monoReport.passedEntities}/${monoReport.totalEntitiesAudited})`);
  for (const ea of monoReport.entityAudits) {
    console.log(`     - ${ea.entityId}: ${ea.initialCoveragePct}% -> ${ea.finalCoveragePct}% (Δ=${ea.revealDeltaPct}%, steps=${ea.significantGrowthSamples}, maxJump=${ea.largestForwardJumpPct}%, score=${ea.progressiveRevealScore})`);
  }

  // V2.2 vs V3.0 동일 타임스탬프 비교 시트 생성 (발표 자료 시각 증거용)
  const v22Video = path.resolve("output/final/rag_v22/output.mp4");
  const compPath = path.join(outDir, "v22_vs_v30_comparison.png");
  if (fs.existsSync(v22Video)) {
    const compareTimes = [2.2, 13.8, 23.0, 38.8];
    const tmpShots: string[] = [];
    compareTimes.forEach((t, idx) => {
      const pOld = path.join(debugDir, `cmp_v22_${idx}.png`);
      const pNew = path.join(debugDir, `cmp_v30_${idx}.png`);
      execSync(`ffmpeg -y -ss ${t} -i "${v22Video}" -vframes 1 "${pOld}"`, { stdio: "pipe" });
      execSync(`ffmpeg -y -ss ${t} -i "${res.videoPath}" -vframes 1 "${pNew}"`, { stdio: "pipe" });
      tmpShots.push(pOld, pNew);
    });
    // 상단 4칸: V2.2, 하단 4칸: V3.0 (3840x1080)
    const oldInputs = [0, 2, 4, 6].map(i => `-i "${tmpShots[i]}"`).join(" ");
    const newInputs = [1, 3, 5, 7].map(i => `-i "${tmpShots[i]}"`).join(" ");
    const filter = `
      nullsrc=size=3840x1080 [base];
      [0:v] scale=960:540 [o0]; [1:v] scale=960:540 [o1]; [2:v] scale=960:540 [o2]; [3:v] scale=960:540 [o3];
      [4:v] scale=960:540 [n0]; [5:v] scale=960:540 [n1]; [6:v] scale=960:540 [n2]; [7:v] scale=960:540 [n3];
      [base][o0] overlay=0:0 [t0]; [t0][o1] overlay=960:0 [t1]; [t1][o2] overlay=1920:0 [t2]; [t2][o3] overlay=2880:0 [t3];
      [t3][n0] overlay=0:540 [t4]; [t4][n1] overlay=960:540 [t5]; [t5][n2] overlay=1920:540 [t6]; [t6][n3] overlay=2880:540
    `.replace(/\s+/g, " ").trim();
    execSync(`ffmpeg -y ${oldInputs} ${newInputs} -filter_complex "${filter}" -frames:v 1 "${compPath}"`, { stdio: "pipe" });
    tmpShots.forEach(p => { if (fs.existsSync(p)) fs.unlinkSync(p); });
    console.log(`  ✓ V2.2 vs V3.0 1:1 프레임 비교 시트 생성 완료: ${compPath}`);
  }

  // Final Review Report 작성
  const reportMd = `# 📋 ExplainMotion V3.0 최종 품질 검증 리포트 (RAG 오픈북 멘탈 모델)

- **검증 일시**: ${new Date().toISOString()}
- **엔진 버전**: \`ExplainMotion V3.0\` (\`gsap 3.15.1\` DrawSVG/MotionPath + \`hyperframes 0.9.37\` + \`roughjs 4.6.6\` + \`rough-notation 0.5.1\`)
- **최종 판정**: **${detReport.passed && monoReport.passed ? "PASS 🟢" : "CHECK 🟡"}**

## 1. V2.2 → V3.0 핵심 개선 내역
1. **스크래치 비트맵 마스크(\`source-in\`) 완전 폐기 → 3-Phase 진짜 손그림 벡터 드로잉**:
   - **Phase A (0~64%)**: \`Rough.js\` 이중 스케치 외곽선(\`stroke-dashoffset\`) 순차 드로잉
   - **Phase B (46~90%)**: 사선 마커 해칭(\`fillStyle: hachure\`) + 파스텔 워시 채색
   - **Phase C (80~100%)**: \`Gaegu\` 손글씨 한글 라벨 및 마커 밑줄 완성
2. **Zombie Pen 버그 원천 해결**: \`SVGGeometryElement.getPointAtLength()\` 접선 각도 실시간 추적 + 드로잉 유휴 시 자연스러운 펜 리프트 & 페이드아웃 적용.
3. **실시간 곡선 화살표 & 데이터 패킷 플로우 + Recap 하이라이트 루프 도입**.

## 2. 정량 QA 계측 결과
- **비디오/오디오 스트림 길이**: \`${detReport.metrics.videoDurationSeconds}s\` / \`${detReport.metrics.audioDurationSeconds}s\` (\`1920x1080 @ 30fps\`)
- **Main Content ROI 평균 밀도**: \`${detReport.metrics.averageMainContentRoiDensityPct}%\` (최소 \`${detReport.metrics.minMainContentRoiDensityPct}%\`)
- **씬 전환 Near-Blank 지속 시간**: \`${detReport.metrics.maxNearBlankGapDurationSeconds}s\` (기준 \`< 0.25s\`)
- **Monotonic Reveal 통과율**: \`${monoReport.passedEntities}/${monoReport.totalEntitiesAudited}\` 코어 엔티티 통과

| 엔티티 ID | 초기 커버리지 | 최종 커버리지 | 순증가(Δ) | 유의미 성장 스텝 | 최대 단일 점프 | 점수 | 판정 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
${monoReport.entityAudits.map(e => `| \`${e.entityId}\` | ${e.initialCoveragePct}% | ${e.finalCoveragePct}% | +${e.revealDeltaPct}% | ${e.significantGrowthSamples}회 | ${e.largestForwardJumpPct}% | ${e.progressiveRevealScore}/100 | ${e.monotonicPassed ? "PASS" : "CHECK"} |`).join("\n")}
`;
  fs.writeFileSync(path.join(outDir, "final-review-report.md"), reportMd, "utf-8");

  return { res, detReport, monoReport, compPath };
}

async function runAgenticDeckV30Showcase(renderer: V3VectorRenderer, detQA: DeterministicQAEngine, monoQA: MonotonicRevealQAGate) {
  console.log("\n========================================================");
  console.log("🎬 [2/2] ExplainMotion V3.0 — 이번 발표 전용 해설 영상 (Agentic Presentation Pipeline) 합성 & 렌더링");
  console.log("========================================================\n");

  const outDir = path.resolve("output/final/agentic_deck_v30");
  const debugDir = path.join(outDir, "debug");
  fs.mkdirSync(debugDir, { recursive: true });

  // Edge-TTS 음성 합성용 DSL 구성
  const dslStub: ExplainerSceneDSL = {
    version: "3.0.0",
    metadata: {
      topic: "AI 프롬프트 슬롭을 넘어 에이전트 하네스로 발표자료를 조립하는 원리",
      targetAudience: "intermediate",
      targetDuration: 36,
      language: "ko",
      createdAt: new Date().toISOString()
    },
    globalStyle: {
      theme: "whiteboard",
      backgroundColor: "#FDFBF7",
      gridTexture: true,
      primaryInk: "#1E293B",
      accentBlue: "#2563EB",
      accentOrange: "#E84A27",
      accentGreen: "#15803D",
      markerYellow: "#FDE047",
      fontFamily: "'Gaegu', 'Noto Sans KR', sans-serif",
      roughness: 1.4
    },
    scenes: [
      {
        id: "deck-scene-01",
        sceneIndex: 1,
        title: "프롬프트 한 줄의 함정",
        conceptStage: "hook_problem",
        narration: "인공지능에게 프롬프트 한 줄로 발표자료를 맡기면, 반년이 지나도 똑같은 다크 네온 배경에 3단 텍스트 카드만 쏟아냅니다.",
        estimatedDuration: 9,
        layout: { type: "center-focus", padding: 80 },
        elements: [],
        actions: []
      },
      {
        id: "deck-scene-02",
        sceneIndex: 2,
        title: "DESIGN.md 취향 헌법 고정",
        conceptStage: "core_mechanism",
        narration: "해결책의 첫 단계는 에이전트 하네스에 DESIGN.md 규격을 연결해, 색상·타이포·여백의 시각 헌법을 먼저 고정하는 것입니다.",
        estimatedDuration: 9,
        layout: { type: "center-focus", padding: 80 },
        elements: [],
        actions: []
      },
      {
        id: "deck-scene-03",
        sceneIndex: 3,
        title: "SVG 데이터 도해와 손그림 엔진 결합",
        conceptStage: "progressive_build",
        narration: "그다음 장황한 줄글을 걷어내고, 정밀한 SVG 데이터 도해와 직접 구축한 ExplainMotion 손그림 영상을 슬라이드 안에 결합합니다.",
        estimatedDuration: 9,
        layout: { type: "center-focus", padding: 80 },
        elements: [],
        actions: []
      },
      {
        id: "deck-scene-04",
        sceneIndex: 4,
        title: "보여주고 증명하는 무대 완성",
        conceptStage: "recap_mental_model",
        narration: "이제 발표자료는 빽빽하게 읽는 문서가 아니라, 발표자의 호흡에 맞춰 보여주고 증명하는 하이브리드 무대가 됩니다.",
        estimatedDuration: 9,
        layout: { type: "center-focus", padding: 80 },
        elements: [],
        actions: []
      }
    ]
  };

  console.log("  🎙️ Edge-TTS (ko-KR-SunHiNeural) 실시간 한국어 내레이션 및 타임스탬프 합성 중...");
  const tts = new TTSManager("ko-KR-SunHiNeural");
  const { timingPlan } = await tts.processDSL(dslStub, outDir);
  console.log(`  ✓ 오디오 합성 완료: 총 길이 ${timingPlan.totalDuration}초`);

  const spec = createAgenticDeckV30Spec(timingPlan.scenes);
  fs.writeFileSync(path.join(outDir, "storyboard_v30.json"), JSON.stringify(spec, null, 2), "utf-8");

  const transPoints = timingPlan.scenes.slice(1).map(s => s.startTime);
  const res = await renderer.renderSpecToVideo(spec, timingPlan.masterAudioPath, outDir, transPoints);
  console.log(`  ✓ 발표 전용 해설 영상 MP4 생성 완료: ${res.videoPath}`);

  const detReport = detQA.auditFullVideo(
    res.videoPath,
    timingPlan.masterAudioPath,
    timingPlan.masterSrtPath,
    res.allFramesDir,
    res.transitionFramesDir,
    []
  );
  fs.writeFileSync(path.join(debugDir, "deterministic_qa_report.json"), JSON.stringify(detReport, null, 2), "utf-8");
  console.log(`  📊 [Agentic Deck V3.0 Deterministic QA] 상태: ${detReport.status} (${detReport.passedChecks}/${detReport.totalChecks}) | 평균 ROI 밀도: ${detReport.metrics.averageMainContentRoiDensityPct}%`);

  const auditSpecs: EntityDrawAuditSpec[] = spec.timeline
    .filter(seg => {
      const ent = spec.entities.find(e => e.entityId === seg.entityId);
      return ent && ent.persistence === "CORE";
    })
    .map(seg => {
      const ent = spec.entities.find(e => e.entityId === seg.entityId)!;
      return {
        entityId: ent.entityId,
        label: ent.variants[ent.defaultVariant].titleLabel,
        actualDrawStart: seg.drawStart,
        actualDrawEnd: seg.drawEnd,
        bounds: ent.bounds,
        svgContent: res.entityMaskSvgs[ent.entityId]
      };
    });

  const monoReport = await monoQA.auditMonotonicReveal(res.videoPath, auditSpecs, path.join(debugDir, "mono_temp"));
  fs.writeFileSync(path.join(debugDir, "monotonic_qa_report.json"), JSON.stringify(monoReport, null, 2), "utf-8");
  console.log(`  📊 [Agentic Deck V3.0 Monotonic Reveal QA] 상태: ${monoReport.status} (${monoReport.passedEntities}/${monoReport.totalEntitiesAudited})`);
  for (const ea of monoReport.entityAudits) {
    console.log(`     - ${ea.entityId}: ${ea.initialCoveragePct}% -> ${ea.finalCoveragePct}% (Δ=${ea.revealDeltaPct}%, steps=${ea.significantGrowthSamples}, maxJump=${ea.largestForwardJumpPct}%, score=${ea.progressiveRevealScore})`);
  }

  const reportMd = `# 📋 ExplainMotion V3.0 최종 품질 검증 리포트 (발표자료 아키텍처 해설 영상)

- **검증 일시**: ${new Date().toISOString()}
- **주제**: ${spec.topic}
- **엔진 버전**: \`ExplainMotion V3.0\` (\`gsap 3.15.1\` + \`hyperframes 0.9.37\` + \`roughjs 4.6.6\` + \`Edge-TTS ko-KR-SunHiNeural\`)
- **최종 판정**: **${detReport.passed && monoReport.passed ? "PASS 🟢" : "CHECK 🟡"}**

## 1. 정량 QA 계측 결과
- **비디오/오디오 스트림 길이**: \`${detReport.metrics.videoDurationSeconds}s\` / \`${detReport.metrics.audioDurationSeconds}s\` (\`1920x1080 @ 30fps\`)
- **Main Content ROI 평균 밀도**: \`${detReport.metrics.averageMainContentRoiDensityPct}%\` (최소 \`${detReport.metrics.minMainContentRoiDensityPct}%\`)
- **씬 전환 Near-Blank 지속 시간**: \`${detReport.metrics.maxNearBlankGapDurationSeconds}s\` (기준 \`< 0.25s\`)
- **Monotonic Reveal 통과율**: \`${monoReport.passedEntities}/${monoReport.totalEntitiesAudited}\` 코어 엔티티 통과

| 엔티티 ID | 초기 커버리지 | 최종 커버리지 | 순증가(Δ) | 유의미 성장 스텝 | 최대 단일 점프 | 점수 | 판정 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
${monoReport.entityAudits.map(e => `| \`${e.entityId}\` | ${e.initialCoveragePct}% | ${e.finalCoveragePct}% | +${e.revealDeltaPct}% | ${e.significantGrowthSamples}회 | ${e.largestForwardJumpPct}% | ${e.progressiveRevealScore}/100 | ${e.monotonicPassed ? "PASS" : "CHECK"} |`).join("\n")}
`;
  fs.writeFileSync(path.join(outDir, "final-review-report.md"), reportMd, "utf-8");

  return { res, detReport, monoReport };
}

async function main() {
  const renderer = new V3VectorRenderer();
  const detQA = new DeterministicQAEngine();
  const monoQA = new MonotonicRevealQAGate();

  await runRagV30Upgrade(renderer, detQA, monoQA);
  await runAgenticDeckV30Showcase(renderer, detQA, monoQA);

  console.log("\n✨ [완료] ExplainMotion V3.0 양대 쇼케이스 비디오 렌더링 및 3중 QA 검증이 모두 완료되었습니다!");
}

main().catch(err => {
  console.error("❌ V3.0 파이프라인 오류:", err);
  process.exit(1);
});
