import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import puppeteer, { Browser, Page } from "puppeteer";
import { AudioTimingPlan } from "../audio/tts.js";

export interface RenderOptions {
  fps?: number;
  width?: number;
  height?: number;
  onProgress?: (progress: number, currentFrame: number, totalFrames: number) => void;
}

export class PuppeteerRenderer {
  /**
   * HTML 컴포지션과 오디오 트랙을 1080p MP4 비디오로 확정 렌더링합니다.
   */
  public async renderToMP4(
    htmlPath: string,
    timingPlan: AudioTimingPlan,
    outputVideoPath: string,
    snapshotsDir: string,
    options: RenderOptions = {}
  ): Promise<{ videoPath: string; snapshots: string[] }> {
    const fps = options.fps || 30;
    const width = options.width || 1920;
    const height = options.height || 1080;
    const totalDuration = timingPlan.totalDuration;
    const totalFrames = Math.ceil(totalDuration * fps);

    fs.mkdirSync(path.dirname(outputVideoPath), { recursive: true });
    fs.mkdirSync(snapshotsDir, { recursive: true });

    console.log(`[Renderer] 브라우저 기동 중... (해상도: ${width}x${height}, FPS: ${fps}, 총 프레임: ${totalFrames})`);

    const browser: Browser = await puppeteer.launch({
      headless: true,
      protocolTimeout: 600000, // 10분 타임아웃
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-background-timer-throttling",
        "--disable-backgrounding-occluded-windows",
        "--disable-renderer-backgrounding",
        `--window-size=${width},${height}`
      ]
    });

    const page: Page = await browser.newPage();
    page.setDefaultNavigationTimeout(60000);
    await page.setViewport({ width, height, deviceScaleFactor: 1 });

    // 브라우저 콘솔 에러 리스너
    page.on("pageerror", (err: any) => console.error("[Browser Error]", err?.message || err));
    page.on("console", msg => {
      if (msg.type() === "error") console.error("[Browser Console Error]", msg.text());
    });

    const fileUrl = "file://" + path.resolve(htmlPath).replace(/\\/g, "/");
    await page.goto(fileUrl, { waitUntil: "networkidle0" });

    // window.__isReady 신호 대기 및 __initError 감지
    await page.waitForFunction(() => {
      if ((window as any).__initError) {
        throw new Error("Page initialization error: " + (window as any).__initError);
      }
      return (window as any).__isReady === true;
    }, { timeout: 25000 });
    await page.evaluate(() => (document as any).fonts?.ready);

    console.log(`[Renderer] 렌더링 준비 완료. 고속 프레임 파이프 스트리밍 시작...`);

    // FFmpeg 인코딩 프로세스 생성 (MJPEG 고속 파이프)
    const ffmpegArgs = [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-r", String(fps),
      "-i", "pipe:0",
      "-i", timingPlan.masterAudioPath,
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-preset", "veryfast",
      "-crf", "18",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      outputVideoPath
    ];

    const ffmpeg = spawn("ffmpeg", ffmpegArgs);
    let ffmpegErr = "";
    ffmpeg.stderr.on("data", chunk => {
      ffmpegErr += chunk.toString();
    });

    const savedSnapshots: string[] = [];

    // 각 씬별 대표 스냅샷 타임스탬프 계산 (씬 시작 후 2.5초 지점)
    const snapshotTimestamps = timingPlan.scenes.map(s => ({
      sceneId: s.id,
      sceneIndex: s.sceneIndex,
      time: s.startTime + Math.min(s.duration * 0.65, 3.5)
    }));

    try {
      for (let f = 0; f < totalFrames; f++) {
        const currentTime = f / fps;

        // 타임라인 위치 이동
        await page.evaluate((t: number) => {
          (window as any).seekToTime(t);
        }, currentTime);

        // 프레임 버퍼 캡처 (고화질 JPEG 스트림)
        const buffer = await page.screenshot({
          type: "jpeg",
          quality: 94
        });
        
        // FFmpeg stdin 스트림 백프레셔(Backpressure) 처리
        if (!ffmpeg.stdin.destroyed) {
          const canWrite = ffmpeg.stdin.write(buffer);
          if (!canWrite) {
            await new Promise(resolve => ffmpeg.stdin.once("drain", resolve));
          }
        }

        // 대표 스냅샷 저장 확인
        for (const snap of snapshotTimestamps) {
          const frameForSnap = Math.floor(snap.time * fps);
          if (f === frameForSnap) {
            const snapPath = path.join(snapshotsDir, `${snap.sceneId}_snap.png`);
            fs.writeFileSync(snapPath, buffer);
            savedSnapshots.push(snapPath);
          }
        }

        // 진행률 통지
        if (options.onProgress && f % 15 === 0) {
          const progress = Math.round((f / totalFrames) * 100);
          options.onProgress(progress, f, totalFrames);
        }
      }

      if (!ffmpeg.stdin.destroyed) {
        ffmpeg.stdin.end();
      }

      await new Promise<void>((resolve, reject) => {
        ffmpeg.on("close", code => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`FFmpeg 비디오 인코딩 오류 (code ${code}): ${ffmpegErr}`));
          }
        });
      });

    } finally {
      await browser.close().catch(() => {});
    }

    console.log(`[Renderer] MP4 렌더링 완료: ${outputVideoPath}`);
    return { videoPath: outputVideoPath, snapshots: savedSnapshots };
  }
}
