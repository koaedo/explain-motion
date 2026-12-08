import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { ExplainerSceneDSL } from "../types/schema.js";
import { writeMasterSubtitles } from "./subtitle.js";

export interface SceneAudioResult {
  id: string;
  audio_path: string;
  srt_path: string;
  vtt_path: string;
  duration: number;
  text: string;
}

export interface AudioTimingPlan {
  totalDuration: number;
  masterAudioPath: string;
  masterSrtPath: string;
  masterVttPath: string;
  scenes: {
    id: string;
    sceneIndex: number;
    startTime: number;
    duration: number;
    audioDuration: number;
    audioPath: string;
    srtPath: string;
    narration: string;
  }[];
}

export class TTSManager {
  private voice: string;

  constructor(voice = "ko-KR-SunHiNeural") {
    this.voice = process.env.TTS_VOICE || voice;
  }

  /**
   * ExplainerSceneDSL의 모든 씬에 대해 TTS 음성을 합성하고 오디오 마스터 트랙과 동기화 계획을 생성합니다.
   */
  public async processDSL(dsl: ExplainerSceneDSL, outputDir: string): Promise<{ syncedDSL: ExplainerSceneDSL; timingPlan: AudioTimingPlan }> {
    fs.mkdirSync(outputDir, { recursive: true });
    const audioTempDir = path.join(outputDir, "audio_tracks");
    fs.mkdirSync(audioTempDir, { recursive: true });

    // 1. Python TTS Helper 실행
    const scenesPayload = dsl.scenes.map(s => ({ id: s.id, narration: s.narration }));
    const ttsResults = await this.synthesizeScenes(scenesPayload, audioTempDir);

    // 2. 씬별 시간 오프셋 및 누적 타임라인 계산 (각 씬 뒤에 0.8초 여유 패딩 적용)
    let currentTime = 0;
    const paddingAfterScene = 0.8;
    const plannedScenes: AudioTimingPlan["scenes"] = [];

    const syncedScenes = dsl.scenes.map((scene, idx) => {
      const audioInfo = ttsResults.find(r => r.id === scene.id) || {
        id: scene.id,
        audio_path: path.join(audioTempDir, `${scene.id}.mp3`),
        srt_path: path.join(audioTempDir, `${scene.id}.srt`),
        vtt_path: path.join(audioTempDir, `${scene.id}.vtt`),
        duration: 8.0,
        text: scene.narration
      };

      const sceneStartTime = currentTime;
      const actualDuration = Math.max(audioInfo.duration + paddingAfterScene, 4.0);

      plannedScenes.push({
        id: scene.id,
        sceneIndex: scene.sceneIndex,
        startTime: sceneStartTime,
        duration: actualDuration,
        audioDuration: audioInfo.duration,
        audioPath: audioInfo.audio_path,
        srtPath: audioInfo.srt_path,
        narration: scene.narration
      });

      currentTime += actualDuration;

      return {
        ...scene,
        estimatedDuration: parseFloat(actualDuration.toFixed(2))
      };
    });

    const totalDuration = parseFloat(currentTime.toFixed(2));

    // 3. 마스터 오디오 합성 (FFmpeg concat)
    const masterAudioPath = path.join(outputDir, "master_narration.mp3");
    await this.mergeAudioFiles(plannedScenes, masterAudioPath);

    // 4. 마스터 자막 병합
    const masterSrtPath = path.join(outputDir, "subtitles.srt");
    const masterVttPath = path.join(outputDir, "subtitles.vtt");
    writeMasterSubtitles(
      plannedScenes.map(s => ({ narration: s.narration, startTime: s.startTime, audioDuration: s.audioDuration })),
      masterSrtPath,
      masterVttPath
    );

    const timingPlan: AudioTimingPlan = {
      totalDuration,
      masterAudioPath,
      masterSrtPath,
      masterVttPath,
      scenes: plannedScenes
    };

    const syncedDSL: ExplainerSceneDSL = {
      ...dsl,
      metadata: {
        ...dsl.metadata,
        targetDuration: totalDuration
      },
      scenes: syncedScenes
    };

    return { syncedDSL, timingPlan };
  }

  /**
   * Python TTS 헬퍼 프로세스 실행
   */
  private synthesizeScenes(scenes: { id: string; narration: string }[], outputDir: string): Promise<SceneAudioResult[]> {
    return new Promise((resolve, reject) => {
      const helperPath = path.resolve("src/audio/tts_helper.py");
      const jsonStr = JSON.stringify(scenes);
      const proc = spawn("python", [helperPath, jsonStr, outputDir, this.voice]);

      let stdout = "";
      let stderr = "";

      proc.stdout.on("data", data => {
        stdout += data.toString();
      });

      proc.stderr.on("data", data => {
        stderr += data.toString();
      });

      proc.on("close", code => {
        if (code !== 0) {
          return reject(new Error(`TTS 합성 오류 (code ${code}): ${stderr || stdout}`));
        }
        try {
          const res = JSON.parse(stdout);
          if (res.success && res.results) {
            resolve(res.results);
          } else {
            reject(new Error(`TTS 응답 오류: ${res.error || stdout}`));
          }
        } catch (e) {
          reject(new Error(`TTS 출력 파싱 실패: ${stdout}`));
        }
      });
    });
  }

  /**
   * 개별 씬 오디오를 씬 간 패딩을 포함하여 하나의 마스터 MP3로 병합
   */
  private mergeAudioFiles(scenes: AudioTimingPlan["scenes"], outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const args: string[] = ["-y"];
      
      scenes.forEach(s => {
        args.push("-i", s.audioPath);
      });

      let filterComplex = "";
      for (let i = 0; i < scenes.length; i++) {
        const padDuration = Math.max(scenes[i].duration - scenes[i].audioDuration, 0.2);
        filterComplex += `[${i}:a]apad=pad_dur=${padDuration.toFixed(3)}[a${i}];`;
      }

      for (let i = 0; i < scenes.length; i++) {
        filterComplex += `[a${i}]`;
      }
      filterComplex += `concat=n=${scenes.length}:v=0:a=1[outa]`;

      args.push("-filter_complex", filterComplex, "-map", "[outa]", "-b:a", "192k", outputPath);

      const ffmpeg = spawn("ffmpeg", args);
      let stderr = "";

      ffmpeg.stderr.on("data", data => {
        stderr += data.toString();
      });

      ffmpeg.on("close", code => {
        if (code !== 0) {
          return reject(new Error(`FFmpeg 오디오 병합 실패: ${stderr}`));
        }
        resolve();
      });
    });
  }
}
