/**
 * ExplainMotion V3.0 — True Vector Sketch, Marker Hachure & Pen-Nib Physics Types
 * 핵심 데이터 모델은 렌더러에 종속되지 않으며, 결정론적(Deterministic) 타임라인 시킹을 100% 보장합니다.
 */

export type V3Persistence = "CORE" | "SUPPORTING" | "TEMPORARY";

export type V3FillStyle = "hachure" | "cross-hatch" | "solid" | "zigzag" | "dots" | "none";

/**
 * 개별 Rough.js / SVG 손그림 도형 프리미티브
 */
export interface V3SketchShape {
  kind: "rect" | "circle" | "ellipse" | "line" | "polygon" | "path" | "cleanPath" | "svgText";
  /** rect: x, y, w, h | circle: cx, cy, diameter | ellipse: cx, cy, w, h | line: x1, y1, x2, y2 */
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  cx?: number;
  cy?: number;
  diameter?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: [number, number][];
  d?: string;
  text?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  textAnchor?: "start" | "middle" | "end";
  /** 스타일 토큰 */
  stroke?: string;
  strokeWidth?: number;
  roughness?: number;
  bowing?: number;
  /** 마커 채우기 (Phase B: Hachure + Soft Wash) */
  fill?: string;
  washFill?: string;
  washOpacity?: number;
  fillStyle?: V3FillStyle;
  fillWeight?: number;
  hachureAngle?: number;
  hachureGap?: number;
  strokeLineDash?: number[];
  seed?: number;
}

/**
 * 엔티티 상태 변형(Variant) 정의
 */
export interface V3EntityVariant {
  stateName: string;
  badgeText?: string;
  titleLabel: string;
  subLabel?: string;
  accentColor?: string;
  width: number;
  height: number;
  /** 로컬 좌표계 (0..width, 0..height) 기준 스케치 도형 배열 (그리기 순서대로 정렬) */
  shapes: V3SketchShape[];
}

/**
 * 캔버스 상의 지속적 시맨틱 엔티티 (Semantic Entity)
 */
export interface V3SemanticEntity {
  entityId: string;
  semanticRole: string;
  persistence: V3Persistence;
  defaultVariant: string;
  variants: Record<string, V3EntityVariant>;
  /** 초기 중심점 월드 좌표 (1920x1080 기준) */
  position: { x: number; y: number };
  bounds: { x: number; y: number; width: number; height: number };
  activeSceneRange: [number, number];
  zIndex: number;
}

/**
 * 엔티티 상태 키프레임 / 타임라인 오퍼레이션
 */
export interface V3EntityTimelineSegment {
  entityId: string;
  /** 드로잉 시작 시각 (초) - 이전에는 완전 투명(0% Pre-render Pop 보장) */
  drawStart: number;
  /** 드로잉 완료 시각 (초) */
  drawEnd: number;
  /** 드로잉 시 사용할 Variant */
  initialVariant: string;
  /** 선택적 숨김/제거 시각 (SUPPORTING / TEMPORARY 클린업) */
  hideAt?: number;
  /** 시간대별 상태 변형/이동/강조 이벤트 */
  transitions?: {
    startTime: number;
    endTime: number;
    toX?: number;
    toY?: number;
    toScale?: number;
    toOpacity?: number;
    toVariant?: string;
    reDrawDuration?: number;
  }[];
}

/**
 * 실시간 손그림 연결 화살표 & 데이터 패킷 플로우 (Primitive: Connect)
 */
export interface V3ConnectorSpec {
  id: string;
  /** SVG Quadratic/Cubic Path (월드 좌표 1920x1080 기준) */
  pathD: string;
  arrowTip: { x: number; y: number; angleDeg: number };
  label?: string;
  labelPos?: { x: number; y: number };
  color: string;
  dashed?: boolean;
  drawStart: number;
  drawEnd: number;
  hideAt?: number;
  /** 드로잉 완료 후 패킷 펄스 이동 여부 */
  pulsePacket?: boolean;
}

/**
 * Rough-Notation 스타일 형광펜 서클 / 언더라인 / 브래킷 콜아웃 (Primitive: Focus / Recap)
 */
export interface V3CalloutAnnotation {
  id: string;
  kind: "highlight-box" | "circle-loop" | "underline" | "pill-callout";
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  tagText?: string;
  tagPos?: "top" | "bottom";
  drawStart: number;
  drawEnd: number;
  hideAt?: number;
}

/**
 * 씬 챕터 헤더 및 카메라 포커스 메타데이터
 */
export interface V3ChapterSpec {
  sceneIndex: number;
  stepBadge: string;
  title: string;
  startTime: number;
  endTime: number;
  narration: string;
  /** 은은한 스포트라이트 포커스 영역 (선택) */
  focusZone?: { cx: number; cy: number; radius: number };
}

/**
 * 단어/구절 단위 자막 큐
 */
export interface V3SubtitleCue {
  start: number;
  end: number;
  text: string;
  highlightKeywords?: string[];
}

/**
 * 전체 V3 화이트보드 컴포지션 명세서
 */
export interface V3WhiteboardSpec {
  version: "3.0.0";
  id: string;
  topic: string;
  strategy: string;
  totalDuration: number;
  fps: number;
  palette: {
    paperBg: string;
    ink: string;
    accentPrimary: string;   // Cobalt #2563EB
    accentSecondary: string; // Vermilion #E84A27
    accentSuccess: string;   // Forest #15803D
    highlighter: string;     // Warm Marker #FDE047
  };
  chapters: V3ChapterSpec[];
  entities: V3SemanticEntity[];
  timeline: V3EntityTimelineSegment[];
  connectors: V3ConnectorSpec[];
  annotations: V3CalloutAnnotation[];
  subtitles: V3SubtitleCue[];
}
