import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { ExplainerSceneDSL } from "../types/schema.js";
import { AudioTimingPlan } from "../audio/tts.js";

export interface FrameInfo {
  filename: string;
  relativePath: string;
  absolutePath: string;
  timestampSec: number;
  timestampFormatted: string;
  type: "1s_frame" | "transition_frame" | "primitive_keypoint";
  description: string;
}

export interface QAPackageData {
  videoPath: string;
  totalDuration: number;
  total1SecFrames: number;
  totalTransitionFrames: number;
  totalPrimitiveFrames: number;
  totalFramesAudited: number;
  contactSheetPath: string;
  framesDir: string;
  transitionsDir: string;
  primitiveFramesDir: string;
  allFramesList: FrameInfo[];
  subtitlesPath: string;
  subtitlesContent: string;
  narrationScript: string;
  dsl: ExplainerSceneDSL;
  timingReport: {
    totalDuration: number;
    scenes: {
      id: string;
      sceneIndex: number;
      title: string;
      startTime: number;
      duration: number;
      audioDuration: number;
      actionsCount: number;
    }[];
  };
}

export class VideoQAPackageGenerator {
  /**
   * 최종 MP4 비디오로부터 1초 단위 전구간 프레임, 씬 전환 프레임, 주요 Primitive 시작/중간/종료 프레임, Contact Sheet 및 타이밍 리포트 생성
   */
  public async generateReviewPackage(
    videoPath: string,
    timingPlan: AudioTimingPlan,
    dsl: ExplainerSceneDSL,
    outputPackageDir: string
  ): Promise<QAPackageData> {
    fs.mkdirSync(outputPackageDir, { recursive: true });
    const framesDir = path.join(outputPackageDir, "all_frames");
    const transitionsDir = path.join(outputPackageDir, "transition_frames");
    const primitiveFramesDir = path.join(outputPackageDir, "primitive_frames");

    fs.mkdirSync(framesDir, { recursive: true });
    fs.mkdirSync(transitionsDir, { recursive: true });
    fs.mkdirSync(primitiveFramesDir, { recursive: true });

    const allFramesList: FrameInfo[] = [];

    // 1. 1초 간격 전구간 프레임 추출 (fps=1)
    console.log(`[QA Package] 1초 간격 전구간 프레임 추출 중...`);
    await this.runFFmpeg([
      "-y",
      "-i", videoPath,
      "-vf", "fps=1,scale=1280:720",
      "-q:v", "2",
      path.join(framesDir, "frame_%03d.png")
    ]);

    const extracted1SecFiles = fs.readdirSync(framesDir).filter(f => f.endsWith(".png")).sort();
    extracted1SecFiles.forEach((file, idx) => {
      const sec = idx;
      allFramesList.push({
        filename: file,
        relativePath: `all_frames/${file}`,
        absolutePath: path.join(framesDir, file),
        timestampSec: sec,
        timestampFormatted: this.formatTime(sec),
        type: "1s_frame",
        description: `${this.formatTime(sec)} 지점 비디오 프레임`
      });
    });

    // 2. Contact Sheet 그리드 이미지 생성 (5x5 또는 가변 타일)
    console.log(`[QA Package] 전체 비디오 Contact Sheet 타일 생성 중...`);
    const contactSheetPath = path.join(outputPackageDir, "contact_sheet.png");
    const tileCols = 5;
    const tileRows = Math.min(6, Math.ceil(extracted1SecFiles.length / tileCols));
    
    await this.runFFmpeg([
      "-y",
      "-i", videoPath,
      "-vf", `fps=1/2,scale=384:216,tile=${tileCols}x${tileRows}`,
      "-frames:v", "1",
      "-update", "1",
      "-q:v", "2",
      contactSheetPath
    ]);

    // 3. 씬 전환 직전/직후 프레임 정밀 캡처
    console.log(`[QA Package] 씬 전환 경계 프레임 캡처 중...`);
    let transitionCount = 0;
    for (const scene of timingPlan.scenes) {
      if (scene.sceneIndex > 1) {
        // 전환 직전 (-0.3초)
        const beforeTime = Math.max(0, scene.startTime - 0.3);
        const beforeFile = `scene_${scene.sceneIndex - 1}_end.png`;
        const beforeAbs = path.join(transitionsDir, beforeFile);
        await this.extractSingleFrame(videoPath, beforeTime, beforeAbs);
        allFramesList.push({
          filename: beforeFile,
          relativePath: `transition_frames/${beforeFile}`,
          absolutePath: beforeAbs,
          timestampSec: beforeTime,
          timestampFormatted: this.formatTime(beforeTime),
          type: "transition_frame",
          description: `Scene ${scene.sceneIndex - 1} 종료 직전 (-0.3s)`
        });
        transitionCount++;

        // 전환 직후 (+0.4초)
        const afterTime = scene.startTime + 0.4;
        const afterFile = `scene_${scene.sceneIndex}_start.png`;
        const afterAbs = path.join(transitionsDir, afterFile);
        await this.extractSingleFrame(videoPath, afterTime, afterAbs);
        allFramesList.push({
          filename: afterFile,
          relativePath: `transition_frames/${afterFile}`,
          absolutePath: afterAbs,
          timestampSec: afterTime,
          timestampFormatted: this.formatTime(afterTime),
          type: "transition_frame",
          description: `Scene ${scene.sceneIndex} 시작 직후 (+0.4s)`
        });
        transitionCount++;
      }
    }

    // 4. 주요 Primitive (Draw/Connect/Build/Focus/Compare/Transform/Recap) 시작/중간/종료 키프레임 정밀 캡처
    console.log(`[QA Package] 주요 Primitive 시작/중간/종료 키프레임 캡처 중...`);
    let primitiveCount = 0;
    for (const scene of dsl.scenes) {
      const timing = timingPlan.scenes.find(s => s.id === scene.id);
      if (!timing) continue;

      const sceneStart = timing.startTime;
      const sceneDuration = timing.duration;

      for (let aIdx = 0; aIdx < scene.actions.length; aIdx++) {
        const act = scene.actions[aIdx];
        const actStartPct = act.startPercent !== undefined ? act.startPercent / 100 : (aIdx * 2.2) / sceneDuration;
        const actStartSec = sceneStart + actStartPct * sceneDuration;
        const actDur = act.duration || 2.2;
        const actMidSec = Math.min(sceneStart + sceneDuration, actStartSec + actDur / 2);
        const actEndSec = Math.min(sceneStart + sceneDuration, actStartSec + actDur);

        const basePrefix = `s${scene.sceneIndex}_a${aIdx + 1}_${act.type}_${act.targetId}`;

        // Start
        const startFile = `${basePrefix}_start.png`;
        const startAbs = path.join(primitiveFramesDir, startFile);
        await this.extractSingleFrame(videoPath, actStartSec, startAbs);
        allFramesList.push({
          filename: startFile,
          relativePath: `primitive_frames/${startFile}`,
          absolutePath: startAbs,
          timestampSec: actStartSec,
          timestampFormatted: this.formatTime(actStartSec),
          type: "primitive_keypoint",
          description: `[Primitive: ${act.type}] ${act.targetId} 시작 시점 (${this.formatTime(actStartSec)})`
        });
        primitiveCount++;

        // Mid
        const midFile = `${basePrefix}_mid.png`;
        const midAbs = path.join(primitiveFramesDir, midFile);
        await this.extractSingleFrame(videoPath, actMidSec, midAbs);
        allFramesList.push({
          filename: midFile,
          relativePath: `primitive_frames/${midFile}`,
          absolutePath: midAbs,
          timestampSec: actMidSec,
          timestampFormatted: this.formatTime(actMidSec),
          type: "primitive_keypoint",
          description: `[Primitive: ${act.type}] ${act.targetId} 중간 진행 시점 (${this.formatTime(actMidSec)})`
        });
        primitiveCount++;

        // End
        const endFile = `${basePrefix}_end.png`;
        const endAbs = path.join(primitiveFramesDir, endFile);
        await this.extractSingleFrame(videoPath, actEndSec, endAbs);
        allFramesList.push({
          filename: endFile,
          relativePath: `primitive_frames/${endFile}`,
          absolutePath: endAbs,
          timestampSec: actEndSec,
          timestampFormatted: this.formatTime(actEndSec),
          type: "primitive_keypoint",
          description: `[Primitive: ${act.type}] ${act.targetId} 완료 시점 (${this.formatTime(actEndSec)})`
        });
        primitiveCount++;
      }
    }

    // 5. 자막 내용 및 내레이션 스크립트 수집
    const subtitlesPath = timingPlan.masterSrtPath;
    const subtitlesContent = fs.existsSync(subtitlesPath) ? fs.readFileSync(subtitlesPath, "utf-8") : "";
    const narrationScript = dsl.scenes.map(s => `[Scene ${s.sceneIndex}: ${s.title}]\n${s.narration}`).join("\n\n");

    // 6. 타이밍 리포트 구성
    const timingReport = {
      totalDuration: timingPlan.totalDuration,
      scenes: timingPlan.scenes.map(s => {
        const sceneDSL = dsl.scenes.find(ds => ds.id === s.id);
        return {
          id: s.id,
          sceneIndex: s.sceneIndex,
          title: sceneDSL?.title || "",
          startTime: s.startTime,
          duration: s.duration,
          audioDuration: s.audioDuration,
          actionsCount: sceneDSL?.actions?.length || 0
        };
      })
    };

    const packageData: QAPackageData = {
      videoPath,
      totalDuration: timingPlan.totalDuration,
      total1SecFrames: extracted1SecFiles.length,
      totalTransitionFrames: transitionCount,
      totalPrimitiveFrames: primitiveCount,
      totalFramesAudited: allFramesList.length,
      contactSheetPath,
      framesDir,
      transitionsDir,
      primitiveFramesDir,
      allFramesList,
      subtitlesPath,
      subtitlesContent,
      narrationScript,
      dsl,
      timingReport
    };

    // JSON 패키지 메타데이터 파일 저장
    const packageMetaPath = path.join(outputPackageDir, "qa_package.json");
    fs.writeFileSync(packageMetaPath, JSON.stringify(packageData, null, 2), "utf-8");

    console.log(`[QA Package] Review Package 준비 완료 (총 ${allFramesList.length}개 프레임 추출됨): ${packageMetaPath}`);
    return packageData;
  }

  private extractSingleFrame(videoPath: string, timestampSec: number, outputPath: string): Promise<void> {
    return this.runFFmpeg([
      "-y",
      "-ss", timestampSec.toFixed(2),
      "-i", videoPath,
      "-frames:v", "1",
      "-update", "1",
      "-q:v", "2",
      outputPath
    ]);
  }

  private runFFmpeg(args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn("ffmpeg", args);
      let stderr = "";
      proc.stderr.on("data", d => stderr += d.toString());
      proc.on("close", code => {
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg 오류 (code ${code}): ${stderr}`));
      });
    });
  }

  private formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
}
