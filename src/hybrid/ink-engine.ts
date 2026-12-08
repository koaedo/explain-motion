import fs from "fs";
import path from "path";
import { execSync } from "child_process";

export interface InkPoint {
  x: number;
  y: number;
}

export interface InkStroke {
  points: InkPoint[];
  length: number;
}

export interface InkMapData {
  width: number;
  height: number;
  gridCells: InkPoint[];
  contourStrokes: InkStroke[];
  totalInkPixels: number;
}

export class InkEngine {
  /**
   * 이미지 파일에서 잉크(검정/유색 선) 픽셀을 분석하여 Grid 셀 및 윤곽선 스트로크 경로를 추출
   */
  public analyzeInk(imagePngPath: string): InkMapData {
    const tempPpm = imagePngPath.replace(/\.png$/, "_temp_ink.ppm");
    execSync(`ffmpeg -y -i "${imagePngPath}" -pix_fmt rgb24 "${tempPpm}"`, { stdio: "pipe" });

    const buffer = fs.readFileSync(tempPpm);
    if (fs.existsSync(tempPpm)) {
      fs.unlinkSync(tempPpm);
    }

    // PPM 헤더 파싱 (P6 <width> <height> <maxval>)
    let offset = 0;
    let headerText = "";
    let linesFound = 0;
    while (linesFound < 3 && offset < buffer.length) {
      const byte = buffer[offset++];
      if (byte === 0x0A) {
        linesFound++;
        headerText += "\n";
      } else {
        headerText += String.fromCharCode(byte);
      }
    }

    const headerParts = headerText.trim().split(/\s+/);
    const width = headerParts.length >= 3 ? parseInt(headerParts[1], 10) : 1920;
    const height = headerParts.length >= 3 ? parseInt(headerParts[2], 10) : 1080;
    const pixelData = buffer.subarray(offset);

    // 1. 잉크 마스크 비트맵 생성 (1: 잉크 픽셀, 0: 배경)
    const isInk = new Uint8Array(width * height);
    let totalInkPixels = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 3;
        const r = pixelData[idx];
        const g = pixelData[idx + 1];
        const b = pixelData[idx + 2];

        // 배경색(#FDFBF7 -> 253, 251, 247)과의 색상 차이
        const dr = r - 253;
        const dg = g - 251;
        const db = b - 247;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);

        // 잉크 선 검출 (색상 거리 20 이상 또는 휘도 < 220)
        if (dist >= 20 || (r + g + b) / 3 < 220) {
          isInk[y * width + x] = 1;
          totalInkPixels++;
        }
      }
    }

    // 2. Grid Ink Cells 추출 (32 x 18 그리드, 셀 크기 60x60)
    const gridSize = 40;
    const cols = Math.ceil(width / gridSize);
    const rows = Math.ceil(height / gridSize);
    const rawGridCells: { x: number; y: number; density: number }[] = [];

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        let count = 0;
        for (let dy = 0; dy < gridSize; dy++) {
          for (let dx = 0; dx < gridSize; dx++) {
            const px = gx * gridSize + dx;
            const py = gy * gridSize + dy;
            if (px < width && py < height && isInk[py * width + px] === 1) {
              count++;
            }
          }
        }
        if (count > 15) { // 잉크 밀도가 유의미한 셀
          rawGridCells.push({
            x: Math.min(gx * gridSize + gridSize / 2, width - 10),
            y: Math.min(gy * gridSize + gridSize / 2, height - 10),
            density: count
          });
        }
      }
    }

    // Grid 셀을 자연스러운 스케치 순서(좌측 캐릭터 -> 중앙 인터랙션 -> 우측 캐릭터)로 정렬
    const sortedGridCells: InkPoint[] = rawGridCells
      .sort((a, b) => {
        // x 좌표 우선 클러스터링 + 지그재그 y
        const xBucketA = Math.floor(a.x / 120);
        const xBucketB = Math.floor(b.x / 120);
        if (xBucketA !== xBucketB) return xBucketA - xBucketB;
        return a.y - b.y;
      })
      .map(c => ({ x: c.x, y: c.y }));

    // 3. Skeleton / Contour Continuous Path 추출
    const contourStrokes = this.extractContourStrokes(isInk, width, height);

    return {
      width,
      height,
      gridCells: sortedGridCells,
      contourStrokes,
      totalInkPixels
    };
  }

  /**
   * 잉크 픽셀 맵에서 연속적인 윤곽선 드로잉 스트로크 추출
   */
  private extractContourStrokes(isInk: Uint8Array, width: number, height: number): InkStroke[] {
    const visited = new Uint8Array(width * height);
    const strokes: InkStroke[] = [];
    const step = 8; // 샘플링 해상도

    for (let x = 100; x < width - 100; x += step) {
      for (let y = 100; y < height - 100; y += step) {
        const idx = y * width + x;
        if (isInk[idx] === 1 && visited[idx] === 0) {
          // 새로운 스트로크 추적 시작
          const points: InkPoint[] = [];
          let curX = x;
          let curY = y;
          let strokeLen = 0;

          while (points.length < 150) {
            points.push({ x: curX, y: curY });
            visited[curY * width + curX] = 1;

            // 주변 8방향에서 다음 연결된 잉크 픽셀 탐색
            let foundNext = false;
            const searchDist = 14;

            for (let dy = -searchDist; dy <= searchDist; dy += 4) {
              for (let dx = -searchDist; dx <= searchDist; dx += 4) {
                if (dx === 0 && dy === 0) continue;
                const nx = curX + dx;
                const ny = curY + dy;
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                  const nidx = ny * width + nx;
                  if (isInk[nidx] === 1 && visited[nidx] === 0) {
                    curX = nx;
                    curY = ny;
                    strokeLen += Math.sqrt(dx * dx + dy * dy);
                    foundNext = true;
                    break;
                  }
                }
              }
              if (foundNext) break;
            }

            if (!foundNext) break;
          }

          if (points.length >= 4) {
            strokes.push({ points, length: strokeLen });
          }
        }
      }
    }

    // 좌->우 순서로 스트로크 정렬
    return strokes.sort((a, b) => a.points[0].x - b.points[0].x);
  }
}
