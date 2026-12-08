import { ExplainerScene, GlobalStyle, SceneElement, SemanticPersistence } from "../types/schema.js";
import { OpenDesignAdapter, OpenDesignTokens } from "./opendesign-adapter.js";

export interface ResolvedElement {
  id: string;
  label: string;
  subLabel?: string;
  type: string;
  icon?: string;
  persistence: SemanticPersistence;
  spatialZone: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style: {
    strokeColor: string;
    fillColor: string;
    fillStyle: string;
    strokeWidth: number;
    roughness: number;
    accentColor?: string;
    highlight: boolean;
    fontSize: number;
    textColor: string;
  };
}

export interface ResolvedScene {
  id: string;
  sceneIndex: number;
  title: string;
  conceptStage: string;
  narration: string;
  estimatedDuration: number;
  elements: ResolvedElement[];
  elementMap: Map<string, ResolvedElement>;
}

/**
 * Design Resolver (씬과 스타일을 계산된 실제 픽셀 및 화이트보드 렌더링 파라미터로 변환)
 */
export class DesignResolver {
  private adapter: OpenDesignAdapter;

  constructor(adapter?: OpenDesignAdapter) {
    this.adapter = adapter || new OpenDesignAdapter();
  }

  public getTokens(style?: GlobalStyle): OpenDesignTokens {
    return this.adapter.getTokens(style);
  }

  public resolveScene(scene: ExplainerScene, globalStyle?: GlobalStyle): ResolvedScene {
    const tokens = this.getTokens(globalStyle);
    const layoutMap = this.adapter.resolveElementLayout(scene.elements, scene.layout, tokens);

    const resolvedElements: ResolvedElement[] = scene.elements.map(elem => {
      const pos = layoutMap.get(elem.id) || { x: 100, y: 100, width: 200, height: 140 };
      
      const strokeColor = elem.style?.strokeColor || (elem.style?.highlight ? tokens.colors.accentPrimary : tokens.colors.ink);
      const fillColor = elem.style?.fillColor || (elem.style?.highlight ? "#EFF6FF" : "transparent");
      const fillStyle = elem.style?.fillStyle || (elem.style?.highlight ? "solid" : "hachure");
      const strokeWidth = elem.style?.strokeWidth || tokens.roughness.strokeWidth;
      const roughness = elem.style?.roughness || tokens.roughness.roughness;

      return {
        id: elem.id,
        label: elem.label,
        subLabel: elem.subLabel,
        type: elem.type || "node",
        icon: elem.icon,
        persistence: elem.persistence || "supporting",
        spatialZone: elem.spatialZone || "center",
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: pos.height,
        style: {
          strokeColor,
          fillColor,
          fillStyle,
          strokeWidth,
          roughness,
          accentColor: elem.style?.accentColor || tokens.colors.accentSecondary,
          highlight: elem.style?.highlight || false,
          fontSize: elem.style?.fontSize || 22,
          textColor: elem.style?.textColor || tokens.colors.ink
        }
      };
    });

    const elementMap = new Map<string, ResolvedElement>();
    resolvedElements.forEach(e => elementMap.set(e.id, e));

    return {
      id: scene.id,
      sceneIndex: scene.sceneIndex,
      title: scene.title,
      conceptStage: scene.conceptStage,
      narration: scene.narration,
      estimatedDuration: scene.estimatedDuration || 10,
      elements: resolvedElements,
      elementMap
    };
  }
}
