import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { ExplainerSceneDSL } from "../types/schema.js";
import { AudioTimingPlan } from "../audio/tts.js";
import { CompositionGenerator } from "./composition-generator.js";

export class HyperFramesRenderer {
  private compGenerator: CompositionGenerator;

  constructor() {
    this.compGenerator = new CompositionGenerator();
  }

  /**
   * HyperFrames 호환 프로젝트 디렉터리를 생성하고 index.html을 구성합니다.
   */
  public prepareComposition(dsl: ExplainerSceneDSL, timingPlan: AudioTimingPlan, projectDir: string): string {
    fs.mkdirSync(projectDir, { recursive: true });

    // 1. HTML5 화이트보드 컴포지션 생성
    const htmlPath = this.compGenerator.generateHTML(dsl, timingPlan, projectDir);

    // 2. hyperframes.config.json 메타데이터 작성
    const config = {
      name: dsl.metadata.topic,
      duration: timingPlan.totalDuration,
      fps: 30,
      width: 1920,
      height: 1080,
      audio: timingPlan.masterAudioPath
    };
    fs.writeFileSync(path.join(projectDir, "hyperframes.config.json"), JSON.stringify(config, null, 2), "utf-8");

    return htmlPath;
  }

  /**
   * HyperFrames CLI 린트 및 유효성 검사 실행
   */
  public async lintComposition(projectDir: string): Promise<{ success: boolean; output: string }> {
    return new Promise(resolve => {
      const proc = spawn("npx", ["hyperframes", "lint"], { cwd: projectDir, shell: true });
      let out = "";
      proc.stdout.on("data", d => out += d.toString());
      proc.stderr.on("data", d => out += d.toString());
      proc.on("close", code => {
        resolve({ success: code === 0, output: out });
      });
    });
  }
}
