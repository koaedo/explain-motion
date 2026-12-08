import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { AudioTimingPlan } from "../audio/tts.js";

export interface SceneVisualPresence {
  sceneIndex: number;
  sceneTitle: string;
  sampleTimeSeconds: number;
  frameImagePath: string;
  totalPixelsAudited: number;
  nonBackgroundPixels: number;
  nonBackgroundRatioPercent: number;
  contentVariance: number;
  status: "PASS" | "FAIL";
}

export interface VisualPresenceResult {
  gate: "VISUAL_PRESENCE_SANITY_GATE";
  status: "PASS" | "FAIL";
  totalScenes: number;
  passedScenes: number;
  averageContentRatioPercent: number;
  sceneResults: SceneVisualPresence[];
  summary: string;
}

export class VisualPresenceSanityGate {
  /**
   * MP4 비디오에서 각 씬의 완성 시점 프레임을 추출하여 픽셀 레벨 시각 콘텐츠 존재 여부를 전수 검증
   */
  public async auditVideo(
    videoPath: string,
    timingPlan: AudioTimingPlan,
    outputDir: string
  ): Promise<VisualPresenceResult> {
    const presenceDir = path.join(outputDir, "visual_presence_audit");
    if (!fs.existsSync(presenceDir)) {
      fs.mkdirSync(presenceDir, { recursive: true });
    }

    const sceneResults: SceneVisualPresence[] = [];

    for (const sc of timingPlan.scenes) {
      // 씬 진행률 75% 지점 (화이트보드 드로잉이 완전히 끝나고 시각 요소가 드러난 시점)
      const sampleTime = sc.startTime + Math.min(sc.duration * 0.75, sc.duration - 0.5);
      const framePath = path.join(presenceDir, `scene_${String(sc.sceneIndex).padStart(2, "0")}_settled.png`);

      // 1. FFmpeg로 정확한 프레임 캡처
      execSync(`ffmpeg -y -ss ${sampleTime.toFixed(2)} -i "${videoPath}" -vframes 1 -q:v 2 "${framePath}"`, { stdio: "pipe" });

      // 2. 픽셀 바이너리 분석 (RGB PPM 변환을 통한 순수 픽셀 분석)
      const ppmPath = path.join(presenceDir, `scene_${String(sc.sceneIndex).padStart(2, "0")}_temp.ppm`);
      execSync(`ffmpeg -y -i "${framePath}" -pix_fmt rgb24 "${ppmPath}"`, { stdio: "pipe" });

      const presence = this.analyzePPMImage(ppmPath, sc.sceneIndex, sc.narration.slice(0, 25), sampleTime, framePath);
      sceneResults.push(presence);

      // 임시 PPM 삭제
      if (fs.existsSync(ppmPath)) {
        fs.unlinkSync(ppmPath);
      }
    }

    const passedScenes = sceneResults.filter(s => s.status === "PASS").length;
    const avgRatio = sceneResults.reduce((acc, s) => acc + s.nonBackgroundRatioPercent, 0) / (sceneResults.length || 1);
    const allPassed = passedScenes === sceneResults.length && avgRatio >= 3.0;

    const result: VisualPresenceResult = {
      gate: "VISUAL_PRESENCE_SANITY_GATE",
      status: allPassed ? "PASS" : "FAIL",
      totalScenes: sceneResults.length,
      passedScenes,
      averageContentRatioPercent: parseFloat(avgRatio.toFixed(2)),
      sceneResults,
      summary: allPassed
        ? `전체 ${sceneResults.length}개 씬의 완성 프레임에서 유의미한 시각 콘텐츠(평균 ${avgRatio.toFixed(1)}% 픽셀 밀도)가 성공적으로 검출되었습니다.`
        : `CRITICAL FAIL: 비디오 프레임에 시각적 일러스트/드로잉이 누락되었거나 빈 배경으로 렌더링되었습니다. (통과: ${passedScenes}/${sceneResults.length})`
    };

    // 감사 리포트 JSON 저장
    fs.writeFileSync(path.join(outputDir, "visual_presence_report.json"), JSON.stringify(result, null, 2), "utf-8");

    return result;
  }

  /**
   * RGB24 PPM 파일을 읽어 배경색(#FDFBF7: 253, 251, 247) 대비 콘텐츠 픽셀 비율 및 분산 측정
   */
  private analyzePPMImage(
    ppmPath: string,
    sceneIndex: number,
    sceneTitle: string,
    sampleTime: number,
    framePath: string
  ): SceneVisualPresence {
    const buffer = fs.readFileSync(ppmPath);
    
    // PPM 헤더 파싱 (P6\n1920 1080\n255\n)
    let headerOffset = 0;
    let newlineCount = 0;
    while (newlineCount < 3 && headerOffset < buffer.length) {
      if (buffer[headerOffset] === 0x0A) newlineCount++;
      headerOffset++;
    }

    const pixelData = buffer.subarray(headerOffset);
    const width = 1920;
    const height = 1080;

    // 중앙 비주얼 콘텐츠 영역 (x: 150~1770, y: 180~900)
    let nonBgCount = 0;
    let totalAudited = 0;
    let sumLuminance = 0;
    let sumLuminanceSq = 0;

    for (let y = 180; y < 900; y += 2) {
      for (let x = 150; x < 1770; x += 2) {
        const offset = (y * width + x) * 3;
        const r = pixelData[offset];
        const g = pixelData[offset + 1];
        const b = pixelData[offset + 2];

        totalAudited++;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        sumLuminance += lum;
        sumLuminanceSq += lum * lum;

        // 배경색(#FDFBF7 -> 253, 251, 247)과의 유클리드 색상 거리 계산
        const dr = r - 253;
        const dg = g - 251;
        const db = b - 247;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);

        // 색상 거리가 18 이상이면 잉크/스케치/도해 콘텐츠 픽셀로 판정
        if (dist >= 18) {
          nonBgCount++;
        }
      }
    }

    const nonBgRatio = (nonBgCount / totalAudited) * 100;
    const meanLum = sumLuminance / totalAudited;
    const variance = (sumLuminanceSq / totalAudited) - (meanLum * meanLum);

    // 최소 2.5% 이상의 콘텐츠 픽셀과 15 이상의 분산이 있어야 합격
    const passed = nonBgRatio >= 2.5 && variance >= 15.0;

    return {
      sceneIndex,
      sceneTitle,
      sampleTimeSeconds: parseFloat(sampleTime.toFixed(2)),
      frameImagePath: framePath,
      totalPixelsAudited: totalAudited,
      nonBackgroundPixels: nonBgCount,
      nonBackgroundRatioPercent: parseFloat(nonBgRatio.toFixed(2)),
      contentVariance: parseFloat(variance.toFixed(1)),
      status: passed ? "PASS" : "FAIL"
    };
  }
}
