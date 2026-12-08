import { GlobalStyle, SceneElement, SceneLayout } from "../types/schema.js";

/**
 * OpenDesign 디자인 토큰 인터페이스
 */
export interface OpenDesignTokens {
  colors: {
    background: string;
    canvas: string;
    ink: string;
    subInk: string;
    accentPrimary: string;
    accentSecondary: string;
    accentSuccess: string;
    accentDanger: string;
    markerHighlight: string;
  };
  typography: {
    fontFamily: string;
    headingSize: number;
    bodySize: number;
    subSize: number;
    fontWeight: string;
  };
  roughness: {
    bowing: number;
    roughness: number;
    strokeWidth: number;
  };
  spacing: {
    canvasWidth: number;
    canvasHeight: number;
    safeMargin: number;
    nodeGap: number;
  };
}

/**
 * OpenDesign Adapter (디자인 시스템 및 토큰 제공)
 */
export class OpenDesignAdapter {
  private customTokens?: Partial<OpenDesignTokens>;

  constructor(customTokens?: Partial<OpenDesignTokens>) {
    this.customTokens = customTokens;
  }

  /**
   * 화이트보드 테마 기본 디자인 토큰 반환
   */
  public getTokens(style?: GlobalStyle): OpenDesignTokens {
    const bg = style?.backgroundColor || "#FDFBF7";
    const ink = style?.primaryInk || "#1E293B";
    const blue = style?.accentBlue || "#2563EB";
    const orange = style?.accentOrange || "#EA580C";
    const green = style?.accentGreen || "#10B981";
    const yellow = style?.markerYellow || "#FDE047";

    return {
      colors: {
        background: bg,
        canvas: bg,
        ink: ink,
        subInk: "#64748B",
        accentPrimary: blue,
        accentSecondary: orange,
        accentSuccess: green,
        accentDanger: "#DC2626",
        markerHighlight: yellow,
        ...this.customTokens?.colors
      },
      typography: {
        fontFamily: style?.fontFamily || "'Nanum Pen Script', 'Gaegu', 'Comic Sans MS', sans-serif",
        headingSize: 42,
        bodySize: 24,
        subSize: 18,
        fontWeight: "bold",
        ...this.customTokens?.typography
      },
      roughness: {
        bowing: 1.5,
        roughness: style?.roughness || 1.8,
        strokeWidth: 2.5,
        ...this.customTokens?.roughness
      },
      spacing: {
        canvasWidth: 1920,
        canvasHeight: 1080,
        safeMargin: 100,
        nodeGap: 40,
        ...this.customTokens?.spacing
      }
    };
  }

  /**
   * OpenDesign 호환 layout solver
   */
  public resolveElementLayout(
    elements: SceneElement[],
    layout: SceneLayout,
    tokens: OpenDesignTokens
  ): Map<string, { x: number; y: number; width: number; height: number }> {
    const layoutMap = new Map<string, { x: number; y: number; width: number; height: number }>();
    const { canvasWidth, canvasHeight, safeMargin } = tokens.spacing;

    elements.forEach(elem => {
      // 0~100 normalized 좌표를 1920x1080 실제 픽셀 좌표로 변환
      let pixelX: number;
      let pixelY: number;

      if (elem.position.x <= 100) {
        pixelX = (elem.position.x / 100) * (canvasWidth - safeMargin * 2) + safeMargin;
      } else {
        pixelX = elem.position.x;
      }

      if (elem.position.y <= 100) {
        pixelY = (elem.position.y / 100) * (canvasHeight - safeMargin * 2) + safeMargin;
      } else {
        pixelY = elem.position.y;
      }

      const width = elem.position.width || 200;
      const height = elem.position.height || 140;

      // 중심점 기준 배치
      layoutMap.set(elem.id, {
        x: Math.round(pixelX - width / 2),
        y: Math.round(pixelY - height / 2),
        width: Math.round(width),
        height: Math.round(height)
      });
    });

    return layoutMap;
  }
}
