import fs from "fs";
import path from "path";

export interface SubtitleCue {
  index: number;
  startTime: number; // in seconds
  endTime: number;   // in seconds
  text: string;
}

/**
 * SRT 시간 포맷팅 헬퍼 (00:00:00,000)
 */
export function formatSRTTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.min(999, Math.floor((seconds % 1) * 1000));

  const pad = (n: number, z = 2) => String(n).padStart(z, "0");
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(millis, 3)}`;
}

/**
 * VTT 시간 포맷팅 헬퍼 (00:00:00.000)
 */
export function formatVTTTime(seconds: number): string {
  return formatSRTTime(seconds).replace(",", ".");
}

/**
 * 텍스트와 씬 시작/종료 시간을 기반으로 읽기 편한 문장 단위 자막 큐를 생성
 */
export function generateSceneCues(text: string, sceneStartTime: number, audioDuration: number): SubtitleCue[] {
  // 문장 분리 (. , ? ! 또는 쉼표 기준)
  const sentences = text
    .split(/(?<=[.?!,])\s+/)
    .map(s => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) {
    return [{
      index: 1,
      startTime: sceneStartTime,
      endTime: sceneStartTime + audioDuration,
      text
    }];
  }

  const totalChars = sentences.reduce((sum, s) => sum + s.length, 0);
  const cues: SubtitleCue[] = [];
  let currentOffset = sceneStartTime;

  sentences.forEach((sentence, idx) => {
    const fraction = totalChars > 0 ? sentence.length / totalChars : 1 / sentences.length;
    const duration = fraction * audioDuration;
    const startTime = currentOffset;
    const endTime = startTime + duration;

    cues.push({
      index: idx + 1,
      startTime: parseFloat(startTime.toFixed(3)),
      endTime: parseFloat(endTime.toFixed(3)),
      text: sentence
    });

    currentOffset = endTime;
  });

  return cues;
}

/**
 * 여러 씬의 자막을 마스터 SRT 및 VTT 파일로 생성
 */
export function writeMasterSubtitles(
  scenes: { narration: string; startTime: number; audioDuration: number }[],
  outputSrtPath: string,
  outputVttPath: string
): void {
  let globalIndex = 1;
  const srtLines: string[] = [];
  const vttLines: string[] = ["WEBVTT", ""];

  for (const scene of scenes) {
    const cues = generateSceneCues(scene.narration, scene.startTime, scene.audioDuration);
    for (const cue of cues) {
      srtLines.push(String(globalIndex));
      srtLines.push(`${formatSRTTime(cue.startTime)} --> ${formatSRTTime(cue.endTime)}`);
      srtLines.push(cue.text);
      srtLines.push("");

      vttLines.push(String(globalIndex));
      vttLines.push(`${formatVTTTime(cue.startTime)} --> ${formatVTTTime(cue.endTime)}`);
      vttLines.push(cue.text);
      vttLines.push("");

      globalIndex++;
    }
  }

  fs.writeFileSync(outputSrtPath, srtLines.join("\n"), "utf-8");
  fs.writeFileSync(outputVttPath, vttLines.join("\n"), "utf-8");
}
