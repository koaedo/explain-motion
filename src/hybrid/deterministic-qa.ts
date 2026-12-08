import fs from "fs";
import path from "path";
import { execSync } from "child_process";

export interface DeterministicQAResult {
  status: "PASS" | "FAIL";
  passed: boolean;
  totalChecks: number;
  passedChecks: number;
  failedChecks: string[];
  metrics: {
    videoDurationSeconds: number;
    audioDurationSeconds: number;
    total1SecFramesAudited: number;
    totalTransitionFramesAudited: number;
    averageMainContentRoiDensityPct: number;
    minMainContentRoiDensityPct: number;
    nearBlankTransitionsCount: number;
    maxNearBlankGapDurationSeconds: number;
    resolution: string;
    fps: number;
    subtitlesCount: number;
  };
  details: {
    illustrationsCheck: boolean;
    audioCheck: boolean;
    videoPresenceCheck: boolean;
    subtitlesCheck: boolean;
    mainContentRoiPresenceCheck: boolean;
    continuousTransitionCheck: boolean;
  };
}

export class DeterministicQAEngine {
  /**
   * Main Content ROI 기반 결정론적 QA 검증 수행
   */
  public auditFullVideo(
    videoPath: string,
    masterAudioPath: string,
    subtitlesPath: string,
    allFramesDir: string,
    transitionFramesDir: string,
    illustrationPaths: string[]
  ): DeterministicQAResult {
    const failedChecks: string[] = [];
    let passedChecks = 0;
    const totalChecks = 6;

    // 1. 일러스트 원본 파일 검사
    let illustrationsCheck = true;
    for (const illPath of illustrationPaths) {
      if (!fs.existsSync(illPath) || fs.statSync(illPath).size < 1000) {
        failedChecks.push(`Illustration missing or empty: ${illPath}`);
        illustrationsCheck = false;
      }
    }
    if (illustrationsCheck) passedChecks++;

    // 2. 오디오 트랙 및 ffprobe 실제 길이 검사
    let audioCheck = true;
    let audioDuration = 0;
    if (!fs.existsSync(masterAudioPath) || fs.statSync(masterAudioPath).size < 10000) {
      failedChecks.push(`Master audio missing or empty: ${masterAudioPath}`);
      audioCheck = false;
    } else {
      try {
        const aProbe = execSync(`ffprobe -v error -select_streams a:0 -show_entries stream=duration -of json "${masterAudioPath}"`, { encoding: "utf-8" });
        const aData = JSON.parse(aProbe);
        audioDuration = parseFloat(aData.streams[0]?.duration || "0");
      } catch {
        audioDuration = 0;
      }
    }
    if (audioCheck) passedChecks++;

    // 3. 비디오 파일 및 ffprobe 메타데이터 검사 (Source of Truth)
    let videoPresenceCheck = true;
    let videoDuration = 0;
    let fps = 0;
    let width = 0;
    let height = 0;

    if (!fs.existsSync(videoPath) || fs.statSync(videoPath).size < 50000) {
      failedChecks.push(`Output video missing or too small: ${videoPath}`);
      videoPresenceCheck = false;
    } else {
      try {
        const probeOut = execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,duration -of json "${videoPath}"`, { encoding: "utf-8" });
        const probeData = JSON.parse(probeOut);
        const stream = probeData.streams[0];
        width = stream.width;
        height = stream.height;
        videoDuration = parseFloat(stream.duration || "0");
        const [num, den] = (stream.r_frame_rate || "30/1").split("/").map(Number);
        fps = Math.round(num / (den || 1));

        if (width !== 1920 || height !== 1080) {
          failedChecks.push(`Video resolution mismatch: got ${width}x${height}, expected 1920x1080`);
          videoPresenceCheck = false;
        }
      } catch (err: any) {
        failedChecks.push(`FFprobe audit error: ${err.message}`);
        videoPresenceCheck = false;
      }
    }
    if (videoPresenceCheck) passedChecks++;

    // 4. 자막 파일 유효성 검사
    let subtitlesCheck = true;
    let subCount = 0;
    if (!fs.existsSync(subtitlesPath)) {
      failedChecks.push(`Subtitles file missing: ${subtitlesPath}`);
      subtitlesCheck = false;
    } else {
      const srtText = fs.readFileSync(subtitlesPath, "utf-8");
      subCount = (srtText.match(/-->/g) || []).length;
      if (subCount < 4) {
        failedChecks.push(`Insufficient subtitle cues: got ${subCount}, expected at least 4`);
        subtitlesCheck = false;
      }
    }
    if (subtitlesCheck) passedChecks++;

    // 5. Main Content ROI 기반 1초 간격 전수 프레임 감사 (자막바 및 마커 제외)
    let totalDensitySum = 0;
    let minDensity = 100;
    let total1SecFrames = 0;
    let nearBlank1SecCount = 0;

    if (fs.existsSync(allFramesDir)) {
      const frameFiles = fs.readdirSync(allFramesDir).filter(f => f.endsWith(".png")).sort();
      total1SecFrames = frameFiles.length;

      for (const f of frameFiles) {
        const fPath = path.join(allFramesDir, f);
        const roiDensity = this.calculateMainContentRoiDensity(fPath);
        totalDensitySum += roiDensity;
        if (roiDensity < minDensity) minDensity = roiDensity;

        // 첫 번째 객체 드로잉 완료(3초) 이후 메인 콘텐츠 영역 밀도가 1.0% 미만이면 Blank 경고
        const secMatch = f.match(/frame_sec_(\d+)\.png/);
        const sec = secMatch ? parseInt(secMatch[1], 10) : 0;
        if (sec >= 3 && roiDensity < 1.0) {
          nearBlank1SecCount++;
        }
      }
    }

    const avgRoiDensity = total1SecFrames > 0 ? totalDensitySum / total1SecFrames : 0;
    let mainContentRoiPresenceCheck = true;
    if (nearBlank1SecCount > 0) {
      failedChecks.push(`Detected ${nearBlank1SecCount} near-blank frames in Main Content ROI during active video`);
      mainContentRoiPresenceCheck = false;
    }
    if (mainContentRoiPresenceCheck) passedChecks++;

    // 6. 씬 전환(Transition) 구간 Main Content ROI 지속성 감사 (Cross-Scene Persistence)
    let totalTransFrames = 0;
    let nearBlankTransitionsCount = 0;
    let maxNearBlankDurationSec = 0;

    if (fs.existsSync(transitionFramesDir)) {
      const transFiles = fs.readdirSync(transitionFramesDir).filter(f => f.endsWith(".png")).sort();
      totalTransFrames = transFiles.length;

      for (const tf of transFiles) {
        const tfPath = path.join(transitionFramesDir, tf);
        const transDensity = this.calculateMainContentRoiDensity(tfPath);

        // 첫 0초 시작 프레임을 제외하고, 전환 시점에 메인 콘텐츠 밀도가 2.0% 미만으로 떨어지면 persistence 실패
        const frameMatch = tf.match(/frame_trans_(\d+)\.png/);
        const frameNum = frameMatch ? parseInt(frameMatch[1], 10) : 0;

        if (frameNum > 30 && transDensity < 2.0) {
          nearBlankTransitionsCount++;
        }
      }
      maxNearBlankDurationSec = parseFloat((nearBlankTransitionsCount / 30).toFixed(3));
    }

    let continuousTransitionCheck = true;
    if (maxNearBlankDurationSec > 0.25) {
      failedChecks.push(`Unintended near-blank transition detected: ${maxNearBlankDurationSec}s (>0.25s threshold)`);
      continuousTransitionCheck = false;
    }
    if (continuousTransitionCheck) passedChecks++;

    const isPass = failedChecks.length === 0;

    return {
      status: isPass ? "PASS" : "FAIL",
      passed: isPass,
      totalChecks,
      passedChecks,
      failedChecks,
      metrics: {
        videoDurationSeconds: parseFloat(videoDuration.toFixed(2)),
        audioDurationSeconds: parseFloat(audioDuration.toFixed(2)),
        total1SecFramesAudited: total1SecFrames,
        totalTransitionFramesAudited: totalTransFrames,
        averageMainContentRoiDensityPct: parseFloat(avgRoiDensity.toFixed(2)),
        minMainContentRoiDensityPct: parseFloat(minDensity.toFixed(2)),
        nearBlankTransitionsCount,
        maxNearBlankGapDurationSeconds: maxNearBlankDurationSec,
        resolution: `${width}x${height}`,
        fps,
        subtitlesCount: subCount
      },
      details: {
        illustrationsCheck,
        audioCheck,
        videoPresenceCheck,
        subtitlesCheck,
        mainContentRoiPresenceCheck,
        continuousTransitionCheck
      }
    };
  }

  /**
   * Main Content ROI (X: 100~1820, Y: 100~880) 비배경 잉크 픽셀 밀도 계산
   * 하단 자막 바(Y: 880~1080)와 상단 HUD/마커를 배제하고 순수 시각 콘텐츠만 평가
   */
  private calculateMainContentRoiDensity(pngPath: string): number {
    try {
      const tempPpm = pngPath.replace(/\.png$/, "_roi.ppm");
      execSync(`ffmpeg -y -i "${pngPath}" -pix_fmt rgb24 "${tempPpm}"`, { stdio: "pipe" });

      const buffer = fs.readFileSync(tempPpm);
      if (fs.existsSync(tempPpm)) {
        fs.unlinkSync(tempPpm);
      }

      let offset = 0;
      let newlines = 0;
      while (newlines < 3 && offset < buffer.length) {
        if (buffer[offset] === 0x0A) newlines++;
        offset++;
      }

      const pixelData = buffer.subarray(offset);
      const width = 1920;
      const height = 1080;

      // ROI 정의: X: 120~1800, Y: 100~860
      const roiMinX = 120;
      const roiMaxX = 1800;
      const roiMinY = 100;
      const roiMaxY = 860;

      let contentPixels = 0;
      let sampled = 0;

      for (let y = roiMinY; y < roiMaxY; y += 4) {
        for (let x = roiMinX; x < roiMaxX; x += 4) {
          sampled++;
          const idx = (y * width + x) * 3;
          const r = pixelData[idx];
          const g = pixelData[idx + 1];
          const b = pixelData[idx + 2];

          // 배경색 #FDFBF7 (253, 251, 247)과의 차이
          const diff = Math.abs(r - 253) + Math.abs(g - 251) + Math.abs(b - 247);
          if (diff > 20) {
            contentPixels++;
          }
        }
      }

      return sampled > 0 ? (contentPixels / sampled) * 100 : 0;
    } catch {
      return 0;
    }
  }
}
