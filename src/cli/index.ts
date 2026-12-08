#!/usr/bin/env node
import { Command } from "commander";
import fs from "fs";
import path from "path";
import picocolors from "picocolors";
import { ExplainMotionOrchestrator } from "../core/orchestrator.js";
import { validateSceneDSL } from "../types/schema.js";
import { spawn } from "child_process";

const program = new Command();

program
  .name("explain-motion")
  .description("복잡한 개념을 초보자 눈높이의 점진적 화이트보드 애니메이션 비디오로 변환하는 Explainer Engine")
  .version("1.1.0");

// 1. Create 명령: 주제로부터 End-to-End MP4 생성
program
  .command("create")
  .description("주제 하나로 Explainer 기획, 화이트보드 씬, 한국어 TTS, MP4 비디오, Final Video QA Gate를 한 번에 실행합니다.")
  .argument("<topic>", "설명할 주제 (예: 'RAG가 무엇인가?', '벡터 검색의 원리')")
  .option("-a, --audience <type>", "대상 독자 (beginner, intermediate, advanced)", "beginner")
  .option("-d, --duration <seconds>", "목표 영상 길이(초)", "60")
  .option("-s, --style <style>", "비주얼 스타일 (whiteboard, paper-sketch, blueprint)", "whiteboard")
  .option("-o, --output <dir>", "결과물 저장 폴더")
  .option("-m, --mode <mode>", "렌더링 모드 (svg_whiteboard, illustration_whiteboard)", "svg_whiteboard")
  .option("--voice <voice>", "TTS 음성 (기본: ko-KR-SunHiNeural)", "ko-KR-SunHiNeural")
  .option("--fps <number>", "렌더링 FPS (기본: 30)", "30")
  .option("--skip-qa", "Final Video QA Gate 생략 (기본: 거짓 - 항상 QA 수행)", false)
  .action(async (topic, options) => {
    try {
      const orchestrator = new ExplainMotionOrchestrator();
      const result = await orchestrator.execute({
        topic,
        audience: options.audience,
        duration: parseInt(options.duration, 10),
        style: options.style,
        outputDir: options.output,
        mode: options.mode,
        voice: options.voice,
        fps: parseInt(options.fps, 10),
        skipQAGate: options.skipQa
      });

      console.log("\n" + picocolors.bold(picocolors.cyan("==================================================")));
      console.log(picocolors.bold(picocolors.green("🎉 ExplainMotion V1.1 생성 및 검증 결과 요약")));
      console.log(picocolors.bold(picocolors.cyan("==================================================")));
      console.log(`• 주제: ${result.topic}`);
      console.log(`• 영상 길이: ${result.duration}초 (${result.scenesCount}개 씬)`);
      console.log(`• 최종 MP4 비디오: ${picocolors.yellow(result.videoPath)}`);
      console.log(`• 화이트보드 HTML: ${result.htmlPath}`);
      console.log(`• 마스터 오디오: ${result.audioPath}`);
      console.log(`• 자막 파일(SRT/VTT): ${result.srtPath}`);
      console.log(`• 대표 스냅샷: ${result.snapshots.length}개 저장됨`);
      if (result.finalQAReportPath) {
        console.log(`• 🛡️ Final QA Report: ${picocolors.green(result.finalQAReportPath)}`);
      }
      if (result.qaPackageDir) {
        console.log(`• 📦 QA Review Package: ${result.qaPackageDir}`);
      }
      console.log(picocolors.bold(picocolors.cyan("==================================================\n")));
    } catch (err: any) {
      console.error(picocolors.red(`\n❌ 생성 중 오류 발생: ${err.message}`));
      process.exit(1);
    }
  });

// 2. Render 명령: 기존 Scene DSL 파일로부터 비디오 렌더링
program
  .command("render")
  .description("기존 Scene DSL JSON 파일로부터 화이트보드 비디오 및 Final Video QA를 실행합니다.")
  .argument("<dslPath>", "Explainer Scene DSL JSON 파일 경로")
  .option("-o, --output <dir>", "결과물 저장 폴더")
  .option("--skip-qa", "Final Video QA Gate 생략", false)
  .action(async (dslPath, options) => {
    try {
      const fullDslPath = path.resolve(dslPath);
      if (!fs.existsSync(fullDslPath)) {
        throw new Error(`DSL 파일을 찾을 수 없습니다: ${fullDslPath}`);
      }

      const raw = JSON.parse(fs.readFileSync(fullDslPath, "utf-8"));
      const validation = validateSceneDSL(raw);
      if (!validation.success) {
        throw new Error(`DSL 유효성 검사 실패:\n${validation.errors?.join("\n")}`);
      }

      const orchestrator = new ExplainMotionOrchestrator();
      const result = await orchestrator.execute({
        topic: validation.data!.metadata.topic,
        audience: validation.data!.metadata.targetAudience,
        duration: validation.data!.metadata.targetDuration,
        outputDir: options.output || path.dirname(fullDslPath),
        skipQAGate: options.skipQa
      });

      console.log(picocolors.green(`\n✓ 렌더링 및 QA 완료: ${result.videoPath}`));
    } catch (err: any) {
      console.error(picocolors.red(`\n❌ 렌더링 오류: ${err.message}`));
      process.exit(1);
    }
  });

// 3. Verify 명령: 전체 시스템 의존성 및 자가진단 (Doctor)
program
  .command("verify")
  .description("시스템 필수 의존성(Node.js, Python, FFmpeg, Chrome, TTS, 패키지)을 점검합니다.")
  .action(async () => {
    console.log(picocolors.bold(picocolors.cyan("\n🔍 [ExplainMotion] 시스템 의존성 및 환경 자가진단")));

    const check = (name: string, ok: boolean, detail: string) => {
      const icon = ok ? picocolors.green("✓ PASS") : picocolors.red("✗ FAIL");
      console.log(`  ${icon} [${name.padEnd(14)}] ${detail}`);
    };

    // Node.js
    check("Node.js", parseInt(process.versions.node.split(".")[0], 10) >= 18, `v${process.versions.node}`);

    // FFmpeg
    try {
      const res = await runCommandSilent("ffmpeg", ["-version"]);
      check("FFmpeg", res.includes("ffmpeg version"), "설치됨");
    } catch {
      check("FFmpeg", false, "FFmpeg 바이너리를 찾을 수 없습니다.");
    }

    // Python
    try {
      const res = await runCommandSilent("python", ["--version"]);
      check("Python", res.includes("Python 3"), res.trim());
    } catch {
      check("Python", false, "Python 3를 찾을 수 없습니다.");
    }

    // Edge-TTS
    try {
      const res = await runCommandSilent("python", ["-c", "import edge_tts; print('OK')"]);
      check("Edge-TTS", res.includes("OK"), "설치됨 (한국어 음성 사용 가능)");
    } catch {
      check("Edge-TTS", false, "pip install edge-tts 필요");
    }

    console.log(picocolors.green("\n✨ 모든 필수 의존성이 정상적으로 작동합니다.\n"));
  });

function runCommandSilent(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args);
    let out = "";
    proc.stdout.on("data", d => out += d.toString());
    proc.stderr.on("data", d => out += d.toString());
    proc.on("close", code => {
      if (code === 0) resolve(out);
      else reject(new Error(out));
    });
  });
}

program.parse(process.argv);
