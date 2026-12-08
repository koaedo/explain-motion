import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import puppeteer from "puppeteer";

export interface EntityDrawAuditSpec {
  entityId: string;
  label: string;
  actualDrawStart: number;
  actualDrawEnd: number;
  bounds: { x: number; y: number; width: number; height: number };
  svgContent: string;
}

export interface MonotonicEntityAudit {
  entityId: string;
  label: string;
  actualDrawStart: number;
  actualDrawEnd: number;
  initialCoveragePct: number;
  finalCoveragePct: number;
  revealDeltaPct: number;
  revealStepCount: number;
  significantGrowthSamples: number;
  longestPlateauDurationSeconds: number;
  largestForwardJumpPct: number;
  maxBackwardDropPct: number;
  progressiveRevealScore: number;
  preRenderPopDetected: boolean;
  revealActuallyOccurred: boolean;
  monotonicPassed: boolean;
  samples: { time: number; coveragePct: number }[];
}

export interface MonotonicQAResult {
  status: "PASS" | "FAIL";
  passed: boolean;
  totalEntitiesAudited: number;
  passedEntities: number;
  failedAudits: string[];
  entityAudits: MonotonicEntityAudit[];
}

export class MonotonicRevealQAGate {
  /**
   * Entity-specific Mask 기반 엄격한 Monotonic Draw Reveal QA 감사
   */
  public async auditMonotonicReveal(
    videoPath: string,
    auditedEntities: EntityDrawAuditSpec[],
    tempDir: string
  ): Promise<MonotonicQAResult> {
    fs.mkdirSync(tempDir, { recursive: true });

    let videoDuration = 40.83;
    try {
      const pOut = execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=duration -of json "${videoPath}"`, { encoding: "utf-8" });
      const pData = JSON.parse(pOut);
      videoDuration = parseFloat(pData.streams[0]?.duration || "40.83");
    } catch {}

    const failedAudits: string[] = [];
    const entityAudits: MonotonicEntityAudit[] = [];
    let passedEntities = 0;

    for (const ent of auditedEntities) {
      const b = ent.bounds;

      // 1. 엔티티 SVG의 True Alpha Mask 생성
      const maskPngPath = path.join(tempDir, `mask_${ent.entityId}.png`);
      await this.renderSvgToMask(ent.svgContent, b.width, b.height, maskPngPath);
      const entityMaskIndices = this.extractMaskPixelIndices(maskPngPath, b.width, b.height);
      const totalMaskPixels = entityMaskIndices.length;

      if (totalMaskPixels === 0) {
        failedAudits.push(`[MASK ERROR] Entity "${ent.entityId}" has 0 mask pixels`);
        continue;
      }

      // 2. DRAW_START 0.4초 전 ~ DRAW_END (비디오 종료시간 클램핑)까지 0.1초 단위 정밀 샘플링
      const startTime = Math.max(0, parseFloat((ent.actualDrawStart - 0.4).toFixed(1)));
      const endTime = Math.min(videoDuration, parseFloat((ent.actualDrawEnd + 0.3).toFixed(1)));

      const samples: { time: number; coveragePct: number }[] = [];
      let preDrawMaxCoverage = 0;
      let initialCoverage = 0;
      let finalCoverage = 0;
      let maxBackwardDrop = 0;
      let largestForwardJump = 0;
      let revealStepCount = 0;
      let significantGrowthSamples = 0;
      let currentPlateauSeconds = 0;
      let longestPlateauSeconds = 0;
      let prevCoverage = -1;

      for (let t = startTime; t <= endTime + 0.01; t = parseFloat((t + 0.1).toFixed(1))) {
        const frameTime = t;
        const outCropPng = path.join(tempDir, `crop_${ent.entityId}_${frameTime.toFixed(1)}.png`);

        try {
          execSync(
            `ffmpeg -y -ss ${frameTime} -i "${videoPath}" -vf "crop=${b.width}:${b.height}:${b.x}:${b.y}" -vframes 1 "${outCropPng}"`,
            { stdio: "pipe" }
          );

          const coverage = this.calculateEntityMaskCoverage(outCropPng, b.width, b.height, entityMaskIndices);
          samples.push({ time: frameTime, coveragePct: parseFloat(coverage.toFixed(2)) });

          // A. DRAW 시작 전 구간 분석 (Pre-render Pop)
          if (frameTime < ent.actualDrawStart - 0.05) {
            if (coverage > preDrawMaxCoverage) preDrawMaxCoverage = coverage;
            initialCoverage = coverage;
          }

          // B. DRAW 진행 구간(초기 스트로크 안착 이후) 통계 분석
          if (frameTime >= ent.actualDrawStart + 0.4 && frameTime <= ent.actualDrawEnd) {
            if (prevCoverage >= 0) {
              const delta = coverage - prevCoverage;

              if (delta > 0.5) {
                revealStepCount++;
                currentPlateauSeconds = 0;
                if (delta > largestForwardJump) largestForwardJump = delta;
                if (delta >= 1.0) significantGrowthSamples++;
              } else if (delta < -1.0) {
                const drop = -delta;
                if (drop > maxBackwardDrop) maxBackwardDrop = drop;
              } else {
                currentPlateauSeconds += 0.1;
                if (currentPlateauSeconds > longestPlateauSeconds) {
                  longestPlateauSeconds = currentPlateauSeconds;
                }
              }
            }
          }

          // C. DRAW 완료 후 구간
          if (frameTime >= ent.actualDrawEnd - 0.05) {
            finalCoverage = coverage;
          }

          prevCoverage = coverage;

          if (fs.existsSync(outCropPng)) fs.unlinkSync(outCropPng);
        } catch {}
      }

      if (fs.existsSync(maskPngPath)) fs.unlinkSync(maskPngPath);

      // 3. 점진적 Reveal 점수 및 합격 기준 평가
      const drawDuration = ent.actualDrawEnd - ent.actualDrawStart;
      const revealDelta = finalCoverage - initialCoverage;

      // 점수 계산 (100점 만점)
      let score = 100;
      if (preDrawMaxCoverage > 12.0) score -= 40;
      if (significantGrowthSamples < 3) score -= 30;
      if (largestForwardJump > 45.0) score -= 25;
      if (longestPlateauSeconds > drawDuration * 0.6) score -= 20;
      if (maxBackwardDrop > 3.0) score -= 15;
      if (revealDelta < 35.0) score -= 30;
      const progressiveRevealScore = Math.max(0, score);

      // A. Pre-render Pop 검출
      const preRenderPopDetected = preDrawMaxCoverage > 12.0;
      if (preRenderPopDetected) {
        failedAudits.push(
          `[PRE-RENDER POP] Entity "${ent.entityId}" exhibited ${preDrawMaxCoverage.toFixed(1)}% pre-draw coverage before actualDrawStart (${ent.actualDrawStart}s)`
        );
      }

      // B. 점진적 Reveal 발생 여부 (단일 점프 및 Flat 곡선 엄격 거부)
      const isGradual = significantGrowthSamples >= 3 && largestForwardJump <= 45.0 && revealDelta >= 35.0 && finalCoverage >= 50.0;
      const revealActuallyOccurred = isGradual;
      if (!revealActuallyOccurred) {
        failedAudits.push(
          `[FLAT OR JUMP REVEAL] Entity "${ent.entityId}" failed gradual reveal requirements (initial: ${initialCoverage.toFixed(1)}%, final: ${finalCoverage.toFixed(1)}%, delta: ${revealDelta.toFixed(1)}%, significantSteps: ${significantGrowthSamples}, largestJump: ${largestForwardJump.toFixed(1)}%)`
        );
      }

      // C. Backward Drop 검출
      const dropPassed = maxBackwardDrop < 4.0;
      if (!dropPassed) {
        failedAudits.push(
          `[BACKWARD DROP] Entity "${ent.entityId}" dropped ${maxBackwardDrop.toFixed(1)}% during active draw`
        );
      }

      const monotonicPassed = !preRenderPopDetected && revealActuallyOccurred && dropPassed;
      if (monotonicPassed) passedEntities++;

      entityAudits.push({
        entityId: ent.entityId,
        label: ent.label,
        actualDrawStart: ent.actualDrawStart,
        actualDrawEnd: ent.actualDrawEnd,
        initialCoveragePct: parseFloat(initialCoverage.toFixed(2)),
        finalCoveragePct: parseFloat(finalCoverage.toFixed(2)),
        revealDeltaPct: parseFloat(revealDelta.toFixed(2)),
        revealStepCount,
        significantGrowthSamples,
        longestPlateauDurationSeconds: parseFloat(longestPlateauSeconds.toFixed(2)),
        largestForwardJumpPct: parseFloat(largestForwardJump.toFixed(2)),
        maxBackwardDropPct: parseFloat(maxBackwardDrop.toFixed(2)),
        progressiveRevealScore,
        preRenderPopDetected,
        revealActuallyOccurred,
        monotonicPassed,
        samples
      });
    }

    const isPass = failedAudits.length === 0;

    return {
      status: isPass ? "PASS" : "FAIL",
      passed: isPass,
      totalEntitiesAudited: auditedEntities.length,
      passedEntities,
      failedAudits,
      entityAudits
    };
  }

  private async renderSvgToMask(svg: string, width: number, height: number, outPng: string): Promise<void> {
    const html = `<!DOCTYPE html>
<html>
<head><style>* { margin: 0; padding: 0; } body, html { width: ${width}px; height: ${height}px; background: transparent; }</style></head>
<body>${svg}</body>
</html>`;

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", `--window-size=${width},${height}`]
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.setContent(html, { waitUntil: "load" });
      await page.screenshot({ path: outPng, type: "png", omitBackground: true });
    } finally {
      await browser.close();
    }
  }

  private extractMaskPixelIndices(pngPath: string, width: number, height: number): number[] {
    try {
      const tempPpm = pngPath.replace(/\.png$/, "_mask.ppm");
      execSync(`ffmpeg -y -i "${pngPath}" -pix_fmt rgb24 "${tempPpm}"`, { stdio: "pipe" });

      const buffer = fs.readFileSync(tempPpm);
      if (fs.existsSync(tempPpm)) fs.unlinkSync(tempPpm);

      let offset = 0;
      let linesFound = 0;
      while (linesFound < 3 && offset < buffer.length) {
        if (buffer[offset++] === 0x0A) linesFound++;
      }

      const pixelData = buffer.subarray(offset);
      const indices: number[] = [];

      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          const idx = (y * width + x) * 3;
          const r = pixelData[idx];
          const g = pixelData[idx + 1];
          const b = pixelData[idx + 2];

          if (r > 10 || g > 10 || b > 10) {
            indices.push(y * width + x);
          }
        }
      }

      return indices;
    } catch {
      return [];
    }
  }

  private calculateEntityMaskCoverage(
    pngPath: string,
    width: number,
    height: number,
    maskIndices: number[]
  ): number {
    try {
      const tempPpm = pngPath.replace(/\.png$/, "_crop.ppm");
      execSync(`ffmpeg -y -i "${pngPath}" -pix_fmt rgb24 "${tempPpm}"`, { stdio: "pipe" });

      const buffer = fs.readFileSync(tempPpm);
      if (fs.existsSync(tempPpm)) fs.unlinkSync(tempPpm);

      let offset = 0;
      let linesFound = 0;
      while (linesFound < 3 && offset < buffer.length) {
        if (buffer[offset++] === 0x0A) linesFound++;
      }

      const pixelData = buffer.subarray(offset);
      let inkedPixels = 0;

      for (const pIdx of maskIndices) {
        const byteIdx = pIdx * 3;
        if (byteIdx + 2 < pixelData.length) {
          const r = pixelData[byteIdx];
          const g = pixelData[byteIdx + 1];
          const b = pixelData[byteIdx + 2];

          const diff = Math.abs(r - 253) + Math.abs(g - 251) + Math.abs(b - 247);
          if (diff > 25) inkedPixels++;
        }
      }

      return maskIndices.length > 0 ? (inkedPixels / maskIndices.length) * 100 : 0;
    } catch {
      return 0;
    }
  }

  /**
   * document_tray_01 6-타일 점진적 드로잉 증명 Contact Sheet 생성 (21.2s ~ 24.8s)
   */
  public generateDocumentTrayDrawProof(videoPath: string, outPng: string): void {
    const times = [20.8, 21.5, 22.3, 23.1, 23.9, 24.8];
    const cropFiles: string[] = [];
    const tempDir = path.dirname(outPng);

    times.forEach((t, i) => {
      const cPng = path.join(tempDir, `doc_proof_t${t.toFixed(1)}.png`);
      execSync(
        `ffmpeg -y -ss ${t} -i "${videoPath}" -vf "crop=360:300:680:550,drawtext=text='t=${t}s':fontcolor=black:fontsize=24:x=10:y=10" -vframes 1 "${cPng}"`,
        { stdio: "pipe" }
      );
      cropFiles.push(cPng);
    });

    const inputs = cropFiles.map(f => `-i "${f}"`).join(" ");
    const filter = `
      nullsrc=size=1080x600 [base];
      ${cropFiles.map((_, i) => `[${i}:v] scale=360:300 [v${i}];`).join(" ")}
      [base][v0] overlay=0:0 [t0];
      [t0][v1] overlay=360:0 [t1];
      [t1][v2] overlay=720:0 [t2];
      [t2][v3] overlay=0:300 [t3];
      [t3][v4] overlay=360:300 [t4];
      [t4][v5] overlay=720:300
    `.replace(/\s+/g, " ").trim();

    execSync(`ffmpeg -y ${inputs} -filter_complex "${filter}" -frames:v 1 "${outPng}"`, { stdio: "pipe" });

    cropFiles.forEach(f => {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    });
  }
}
