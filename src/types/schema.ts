import { z } from "zod";

/**
 * Story Strategy 계층 정의 (V1.2.1)
 * 주제의 본질적 인지 구조에 따른 설명 전략
 */
export const StoryStrategyTypeSchema = z.enum([
  "Journey",           // 이동 / 경로 / 네트워크 라우팅 (e.g. DNS 질의 여정, 패킷 이동)
  "SpatialModel",      // 물리적 공간 관계 / 힘의 평형 (e.g. 비행기 양력, 태양계 궤도)
  "Transformation",    // 데이터 결합 / 변환 / 파이프라인 (e.g. RAG 지식 보강 및 생성)
  "Construction",      // 부품 조립 / 아키텍처 스택 (e.g. 엔진 구조, 컴파일러 단계)
  "CauseEffect",       // 연쇄 작용 / 도미노 (e.g. 금리 인상과 물가)
  "Comparison",        // 양자 직접 대조 (e.g. 모놀리스 vs 마이크로서비스)
  "ZoomDecomposition", // 블랙박스 내부 확대 분해 (e.g. CPU 내부 연산)
  "CharacterStory"     // 인물 중심 문제 해결 서사
]);

export type StoryStrategyType = z.infer<typeof StoryStrategyTypeSchema>;

/**
 * 캔버스 공간 구성 패턴 (Canvas Composition Pattern)
 */
export const CanvasCompositionPatternSchema = z.enum([
  "horizontal-journey",   // 좌->우 또는 출발->도착 경로형
  "centered-spatial",     // 중앙 중심체 + 사방 벡터/기류 (비행기, 공간 모델)
  "transformation-merge", // 좌/하단 다중 소스가 중앙에서 융합되어 우측 도출
  "vertical-pipeline",    // 상->하 수직 스택
  "split-comparison",     // 좌우 2분할 대조
  "radial-hub",           // 중앙 허브 + 방사형 스포크
  "circular-cycle",       // 순환 피드백 루프
  "freeform"              // 자유 배치
]);

export type CanvasCompositionPattern = z.infer<typeof CanvasCompositionPatternSchema>;

/**
 * 최종 Recap 구성 형식
 */
export const RecapFormatSchema = z.enum([
  "journey-route",            // 완성된 전체 네트워크 경로 투어
  "spatial-equilibrium",      // 4대 힘 평형 물리 다이어그램 완성
  "transformation-synthesis", // 원천 데이터 + 증강 + 최종 정답 융합
  "split-contrast",           // 두 모델의 핵심 차이 최종 대비
  "assembled-composite",      // 완성된 단일 조립체 조망
  "generic-grid"              // 표준 그리드 요약
]);

export type RecapFormat = z.infer<typeof RecapFormatSchema>;

/**
 * Semantic Persistence 중요도 수준 정의
 * - core: 전체 Mental Model을 구성하는 불변의 핵심 엔티티 (마지막까지 유지)
 * - supporting: 몇 단계 동안 맥락을 지원하다가 초점이 이동하면 deemphasize/minimize 되는 보조 엔티티
 * - temporary: 찰나의 강조나 설명만을 위해 등장했다가 즉시 제거되는 일회성 요소 (물음표, 경고, 일시 화살표)
 */
export const SemanticPersistenceSchema = z.enum(["core", "supporting", "temporary"]);
export type SemanticPersistence = z.infer<typeof SemanticPersistenceSchema>;

/**
 * 8대 Explainer Primitive 정의
 */
export const ExplainerPrimitiveTypeSchema = z.enum([
  "introduce",
  "draw",
  "connect",
  "build",
  "focus",
  "compare",
  "transform",
  "recap"
]);

export type ExplainerPrimitiveType = z.infer<typeof ExplainerPrimitiveTypeSchema>;

/**
 * 화이트보드 요소 스타일
 */
export const ElementStyleSchema = z.object({
  strokeColor: z.string().default("#1E293B"),
  fillColor: z.string().default("transparent"),
  fillStyle: z.enum(["solid", "hachure", "cross-hatch", "dots", "zigzag"]).default("hachure"),
  strokeWidth: z.number().default(2.5),
  roughness: z.number().default(1.8),
  accentColor: z.string().optional(),
  highlight: z.boolean().default(false),
  fontSize: z.number().default(22),
  textColor: z.string().default("#0F172A")
});

export type ElementStyle = z.infer<typeof ElementStyleSchema>;

/**
 * 씬 내 시각 요소 (Visual Object Node)
 */
export const SceneElementSchema = z.object({
  id: z.string(),
  label: z.string(),
  subLabel: z.string().optional(),
  type: z.enum([
    "actor",
    "node",
    "card",
    "database",
    "document",
    "brain",
    "search",
    "box",
    "badge",
    "airplane",
    "wing",
    "arrow",
    "text",
    "comparison"
  ]).default("node"),
  icon: z.string().optional(),
  persistence: SemanticPersistenceSchema.default("supporting").optional(),
  spatialZone: z.enum(["left", "center-left", "center", "center-right", "right", "top", "bottom", "top-left", "top-right", "bottom-left", "bottom-right", "top-banner", "bottom-recap", "wide-all"]).optional(),
  position: z.object({
    x: z.number(), // Normalized 0-100
    y: z.number(),
    width: z.number().default(220),
    height: z.number().default(160)
  }),
  style: ElementStyleSchema.partial().optional()
});

export type SceneElement = z.infer<typeof SceneElementSchema>;

/**
 * 각 Explainer Primitive 액션별 세부 매개변수
 */
export const ActionParamsSchema = z.object({
  entryDirection: z.enum(["fade-sketch", "slide-draw", "pop-in"]).optional(),
  drawSpeed: z.number().optional(),
  strokeStyle: z.enum(["sketch", "hatch", "outline"]).optional(),
  label: z.string().optional(),
  arrowDirection: z.enum(["forward", "bidirectional", "none"]).optional(),
  lineStyle: z.enum(["solid", "dashed", "marker"]).optional(),
  flowEffect: z.boolean().optional(),
  layerIndex: z.number().optional(),
  buildEffect: z.enum(["sketch-reveal", "step-stack", "scaffold"]).optional(),
  parentId: z.string().optional(),
  focusType: z.enum(["marker-circle", "marker-underline", "spotlight-dim", "pulse-glow"]).optional(),
  focusColor: z.string().optional(),
  dimOpacity: z.number().optional(),
  leftTarget: z.string().optional(),
  rightTarget: z.string().optional(),
  vsLabel: z.string().optional(),
  splitOrientation: z.enum(["vertical", "horizontal"]).optional(),
  fromState: z.string().optional(),
  toState: z.string().optional(),
  morphEffect: z.enum(["sketch-morph", "particle-burst", "cross-fade"]).optional(),
  highlightSequence: z.array(z.string()).optional(),
  summarizeText: z.string().optional(),
  recapZoom: z.number().optional()
});

export type ActionParams = z.infer<typeof ActionParamsSchema>;

/**
 * 설명 액션 (Explainer Action)
 */
export const ExplainerActionSchema = z.object({
  id: z.string(),
  type: ExplainerPrimitiveTypeSchema,
  targetId: z.string(),
  targetIdTo: z.string().optional(),
  startPercent: z.number().min(0).max(100).optional(),
  duration: z.number().positive().optional(),
  params: ActionParamsSchema.optional(),
  narrationCue: z.string().optional()
});

export type ExplainerAction = z.infer<typeof ExplainerActionSchema>;

/**
 * 씬 레이아웃
 */
export const SceneLayoutSchema = z.object({
  type: z.enum([
    "center-focus",
    "split-comparison",
    "step-flow",
    "hub-spoke",
    "layered-architecture",
    "recap-grid",
    "canvas-growth",
    "centered-spatial",
    "transformation-merge",
    "horizontal-journey"
  ]).default("center-focus"),
  padding: z.number().default(80)
});

export type SceneLayout = z.infer<typeof SceneLayoutSchema>;

/**
 * 단일 설명 씬 (Explainer Scene)
 */
export const ExplainerSceneSchema = z.object({
  id: z.string(),
  sceneIndex: z.number(),
  title: z.string(),
  conceptStage: z.enum([
    "hook_problem",
    "analogy_intro",
    "core_mechanism",
    "progressive_build",
    "comparison_contrast",
    "transformation_flow",
    "spatial_forces",
    "recap_mental_model"
  ]),
  narration: z.string(),
  estimatedDuration: z.number().positive().default(8),
  layout: SceneLayoutSchema.default({ type: "center-focus", padding: 80 }),
  elements: z.array(SceneElementSchema),
  actions: z.array(ExplainerActionSchema)
});

export type ExplainerScene = z.infer<typeof ExplainerSceneSchema>;

/**
 * Storyboard Beat (Visual Story Planner의 중간 표현 단위)
 */
export const StoryboardBeatSchema = z.object({
  beatIndex: z.number(),
  conceptGoal: z.string(),
  visualActionSummary: z.string(),
  activeSpatialZone: z.string(),
  actorsEntering: z.array(z.string()),
  persistentRetained: z.array(z.string()),
  temporaryRemoved: z.array(z.string())
});

export type StoryboardBeat = z.infer<typeof StoryboardBeatSchema>;

/**
 * Visual Story Plan (Visual Story Planner의 핵심 중간 표현 데이터)
 */
export const VisualStoryPlanSchema = z.object({
  topic: z.string(),
  strategyType: StoryStrategyTypeSchema,
  strategyRationale: z.string(),
  coreMentalModel: z.string(),
  visualMetaphor: z.string(),
  canvasComposition: CanvasCompositionPatternSchema,
  recapFormat: RecapFormatSchema,
  sceneCount: z.number().min(3).max(8),
  actors: z.array(z.object({
    id: z.string(),
    role: z.string(),
    type: z.string(),
    persistence: SemanticPersistenceSchema
  })),
  beats: z.array(StoryboardBeatSchema)
});

export type VisualStoryPlan = z.infer<typeof VisualStoryPlanSchema>;

/**
 * ========================================================
 * V2 Hybrid Pipeline Schemas
 * ========================================================
 */

export const RenderModeSchema = z.enum(["svg_whiteboard", "illustration_whiteboard"]);
export type RenderMode = z.infer<typeof RenderModeSchema>;

/**
 * Gemini 장면 이미지 생성용 단일 씬 설계서
 */
export const SceneIllustrationPromptSchema = z.object({
  sceneIndex: z.number(),
  title: z.string(),
  scenePurpose: z.string(),
  visualStoryBeat: z.string(),
  keyActors: z.array(z.string()),
  keyAction: z.string(),
  composition: z.string(),
  requiredText: z.array(z.string()),
  forbiddenText: z.array(z.string()),
  imagePrompt: z.string(),
  continuityHints: z.string(),
  imagePath: z.string().optional()
});

export type SceneIllustrationPrompt = z.infer<typeof SceneIllustrationPromptSchema>;

/**
 * 전체 하이브리드 일러스트레이션 플랜
 */
export const HybridIllustrationPlanSchema = z.object({
  topic: z.string(),
  renderMode: RenderModeSchema.default("illustration_whiteboard"),
  styleManifest: z.object({
    basePrompt: z.string(),
    backgroundColor: z.string().default("#FDFBF7"),
    colorPalette: z.array(z.string()).default(["#1E293B", "#2563EB", "#EA580C", "#10B981", "#FDE047"]),
    characterConsistencyGuide: z.string()
  }),
  scenes: z.array(SceneIllustrationPromptSchema)
});

export type HybridIllustrationPlan = z.infer<typeof HybridIllustrationPlanSchema>;

/**
 * 글로벌 비주얼 스타일 토큰
 */
export const GlobalStyleSchema = z.object({
  theme: z.enum(["whiteboard", "paper-sketch", "blueprint"]).default("whiteboard"),
  backgroundColor: z.string().default("#FDFBF7"),
  gridTexture: z.boolean().default(true),
  primaryInk: z.string().default("#1E293B"),
  accentBlue: z.string().default("#2563EB"),
  accentOrange: z.string().default("#EA580C"),
  accentGreen: z.string().default("#10B981"),
  markerYellow: z.string().default("#FDE047"),
  fontFamily: z.string().default("'Gaegu', 'Nanum Pen Script', 'Noto Sans KR', sans-serif"),
  roughness: z.number().default(1.8)
});

export type GlobalStyle = z.infer<typeof GlobalStyleSchema>;

/**
 * 전체 Explainer Scene DSL (Document Object Model)
 */
export const ExplainerSceneDSLSchema = z.object({
  version: z.string().default("2.0.0"),
  metadata: z.object({
    topic: z.string(),
    targetAudience: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
    targetDuration: z.number().positive().default(60),
    language: z.enum(["ko", "en"]).default("ko"),
    createdAt: z.string().default(() => new Date().toISOString()),
    analogyUsed: z.string().optional()
  }),
  storyPlan: VisualStoryPlanSchema.optional(),
  hybridPlan: HybridIllustrationPlanSchema.optional(), // V2 Hybrid Illustration Plan
  globalStyle: GlobalStyleSchema.default({
    theme: "whiteboard",
    backgroundColor: "#FDFBF7",
    gridTexture: true,
    primaryInk: "#1E293B",
    accentBlue: "#2563EB",
    accentOrange: "#EA580C",
    accentGreen: "#10B981",
    markerYellow: "#FDE047",
    fontFamily: "'Gaegu', 'Nanum Pen Script', 'Noto Sans KR', sans-serif",
    roughness: 1.8
  }),
  scenes: z.array(ExplainerSceneSchema).min(1)
});

export type ExplainerSceneDSL = z.infer<typeof ExplainerSceneDSLSchema>;

/**
 * Schema 검증 헬퍼 함수
 */
export function validateSceneDSL(data: unknown): { success: boolean; data?: ExplainerSceneDSL; errors?: string[] } {
  const result = ExplainerSceneDSLSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      errors: result.error.errors.map(e => `${e.path.join(".")}: ${e.message}`)
    };
  }
}
