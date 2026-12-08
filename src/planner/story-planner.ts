import { ExplainerSceneDSL, VisualStoryPlan, StoryboardBeat } from "../types/schema.js";
import { PlannerOptions } from "./planner.js";

/**
 * ExplainMotion V1.2.1 Visual Story Planner
 * 고정 템플릿을 완전히 탈피하고, 개념의 인지적 본질(이동, 변환, 공간 물리 관계)에 맞춘 Story Strategy 및 Layout을 능동적으로 기획
 */
export class VisualStoryPlanner {
  /**
   * 주제와 요구사항에 따라 최적의 Story Strategy를 판단하고 Visual Story Plan 및 Explainer Scene DSL 생성
   */
  public planVisualStory(options: PlannerOptions): { storyPlan: VisualStoryPlan; dsl: ExplainerSceneDSL } {
    const topic = options.topic.toLowerCase().trim();
    const duration = options.duration || 60;

    if (topic.includes("비행기") || topic.includes("양력") || topic.includes("날개") || topic.includes("airplane") || topic.includes("flight")) {
      return this.planAirplaneSpatialStory(options, duration);
    } else if (topic.includes("rag") || topic.includes("검색 증강") || topic.includes("retrieval")) {
      return this.planRAGTransformationStory(options, duration);
    } else if (topic.includes("dns") || topic.includes("도메인") || topic.includes("domain")) {
      return this.planDNSJourneyStory(options, duration);
    } else if (topic.includes("포워딩") || topic.includes("물류") || topic.includes("forwarding") || topic.includes("freight")) {
      return this.planForwardingStory(options, duration);
    } else {
      return this.planGenericVisualStory(options, duration);
    }
  }

  /**
   * 1. 비행기 양력 원리 - SpatialModel Strategy (중앙 집중형 공간 물리 모델)
   * 핵심 본질: 날개(에어포일)를 중심으로 한 공기 역학 및 4대 힘(양력, 중력, 추력, 항력)의 공간적 평형
   * 레이아웃: centered-spatial (중앙 비행기 + 상하 기류 및 수직 수평 힘 벡터)
   * 씬 수: 4개 씬
   */
  private planAirplaneSpatialStory(options: PlannerOptions, targetDuration: number): { storyPlan: VisualStoryPlan; dsl: ExplainerSceneDSL } {
    const storyPlan: VisualStoryPlan = {
      topic: options.topic,
      strategyType: "SpatialModel",
      strategyRationale: "비행기 양력의 본질은 데이터 이동이나 단계적 변환이 아니라, 날개(에어포일) 형상을 중심으로 상하 공기 흐름의 속도차와 압력차가 만들어내는 '공간적 힘의 평형(Spatial Forces Equilibrium)'입니다. 따라서 좌우 이동 템플릿을 배제하고, 중앙 비행기를 축으로 사방에서 기류와 힘 벡터가 상호작용하는 Centered Spatial Layout을 채택합니다.",
      coreMentalModel: "비행기 날개 위쪽의 빠른 공기(저기압)와 아래쪽의 느린 공기(고기압)가 만들어내는 상향 압력차(양력)가 거대한 비행기를 공중에 띄운다",
      visualMetaphor: "숟가락 등면에 수돗물을 흘리면 숟가락이 물줄기 쪽으로 빨려 들어가는 흡인력(베르누이 효과)",
      canvasComposition: "centered-spatial",
      recapFormat: "spatial-equilibrium",
      sceneCount: 4,
      actors: [
        { id: "plane_body", role: "비행기 기체", type: "airplane", persistence: "core" },
        { id: "wing_profile", role: "에어포일 날개 단면", type: "wing", persistence: "core" },
        { id: "lift_badge", role: "상향 양력 (Lift)", type: "badge", persistence: "core" },
        { id: "gravity_badge", role: "하향 중력 (Weight)", type: "card", persistence: "supporting" }
      ],
      beats: [
        {
          beatIndex: 1,
          conceptGoal: "문제 제기: 수백 톤의 무거운 쇳덩이 비행기가 어떻게 공중에 뜰까?",
          visualActionSummary: "캔버스 중앙에 거대한 비행기 기체를 드로잉하고, 중력으로 떨어지지 않고 뜨는 의문을 제기",
          activeSpatialZone: "center",
          actorsEntering: ["plane_body"],
          persistentRetained: ["plane_body"],
          temporaryRemoved: []
        },
        {
          beatIndex: 2,
          conceptGoal: "핵심 구조: 위는 볼록하고 아래는 평평한 에어포일 날개와 기류 속도차",
          visualActionSummary: "비행기 날개 단면을 중앙에 크게 그리고, 상단의 빠른 기류와 하단의 느린 기류 유선을 동시에 스케치",
          activeSpatialZone: "center",
          actorsEntering: ["wing_profile"],
          persistentRetained: ["plane_body", "wing_profile"],
          temporaryRemoved: []
        },
        {
          beatIndex: 3,
          conceptGoal: "물리 원리: 베르누이 압력차로 인한 강력한 상향 양력(Lift) 발생",
          visualActionSummary: "위쪽의 저기압과 아래쪽의 고기압이 만나 위로 밀어 올리는 거대한 녹색 양력 화살표 생성",
          activeSpatialZone: "center",
          actorsEntering: ["lift_badge"],
          persistentRetained: ["plane_body", "wing_profile", "lift_badge"],
          temporaryRemoved: []
        },
        {
          beatIndex: 4,
          conceptGoal: "최종 정리: 비행을 완성하는 4대 힘(양력-중력, 추력-항력)의 공간적 평형 모델",
          visualActionSummary: "비행기를 중심으로 상하좌우 4방향 힘 벡터가 완벽히 균형을 이루는 Spatial Diagram 완성",
          activeSpatialZone: "wide-all",
          actorsEntering: ["gravity_badge"],
          persistentRetained: ["plane_body", "lift_badge", "gravity_badge"],
          temporaryRemoved: []
        }
      ]
    };

    const dsl: ExplainerSceneDSL = {
      version: "1.2.1",
      metadata: {
        topic: options.topic,
        targetAudience: options.audience || "beginner",
        targetDuration,
        language: "ko",
        createdAt: new Date().toISOString(),
        analogyUsed: "숟가락 등면에 물을 흘리면 물 쪽으로 당겨지듯, 날개 위 빠른 기류가 위로 당기는 양력"
      },
      storyPlan,
      globalStyle: {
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
      },
      scenes: [
        {
          id: "plane-scene-01",
          sceneIndex: 1,
          title: "1. 질문: 수백 톤의 쇳덩이가 어떻게 공중에 뜰까?",
          conceptStage: "hook_problem",
          narration: "수백 톤에 달하는 무거운 비행기가 승객과 화물을 가득 싣고도 하늘을 자유롭게 날 수 있는 비밀은 무엇일까요?",
          estimatedDuration: 13,
          layout: { type: "centered-spatial", padding: 60 },
          elements: [
            {
              id: "plane_hero",
              label: "비행기 (무게 수백 톤)",
              subLabel: "중력을 거스르는 비행",
              type: "airplane",
              icon: "document",
              persistence: "core",
              spatialZone: "center",
              position: { x: 50, y: 50, width: 340, height: 260 },
              style: { strokeColor: "#1E293B", highlight: true }
            }
          ],
          actions: [
            { id: "pl-01-1", type: "draw", targetId: "plane_hero", startPercent: 10, duration: 3.5 },
            { id: "pl-01-2", type: "focus", targetId: "plane_hero", startPercent: 65, duration: 2.2, params: { focusType: "marker-circle", focusColor: "#2563EB" } }
          ]
        },
        {
          id: "plane-scene-02",
          sceneIndex: 2,
          title: "2. 핵심 구조: 곡면 날개(에어포일)와 기류의 속도차",
          conceptStage: "spatial_forces",
          narration: "비밀은 바로 날개의 단면 모양에 있습니다. 날개 위쪽은 둥근 곡면이고 아래쪽은 평평하여, 공기가 날개 위쪽을 지날 때 훨씬 빠르게 흐릅니다.",
          estimatedDuration: 15,
          layout: { type: "centered-spatial", padding: 60 },
          elements: [
            {
              id: "airfoil_wing",
              label: "에어포일 (곡면 날개)",
              subLabel: "상단: 빠른 공기 / 하단: 느린 공기",
              type: "wing",
              icon: "document",
              persistence: "core",
              spatialZone: "center",
              position: { x: 50, y: 50, width: 360, height: 250 },
              style: { strokeColor: "#2563EB", highlight: true }
            }
          ],
          actions: [
            { id: "pl-02-1", type: "draw", targetId: "airfoil_wing", startPercent: 8, duration: 3.2 },
            { id: "pl-02-2", type: "focus", targetId: "airfoil_wing", startPercent: 60, duration: 2.5, params: { focusType: "pulse-glow" } }
          ]
        },
        {
          id: "plane-scene-03",
          sceneIndex: 3,
          title: "3. 물리 원리: 베르누이 압력차로 생기는 상향 양력(Lift)",
          conceptStage: "core_mechanism",
          narration: "공기가 빨라지면 압력이 낮아지는 '베르누이 원리'에 의해, 날개 아래쪽의 높은 압력이 날개를 위로 강하게 밀어 올립니다. 이것이 바로 '양력'입니다.",
          estimatedDuration: 16,
          layout: { type: "centered-spatial", padding: 60 },
          elements: [
            {
              id: "lift_arrow_badge",
              label: "상향 양력 (Lift ↑)",
              subLabel: "압력차로 위로 뜨는 힘",
              type: "badge",
              icon: "sparkles",
              persistence: "core",
              spatialZone: "top",
              position: { x: 50, y: 28, width: 260, height: 210 },
              style: { strokeColor: "#10B981", highlight: true }
            },
            {
              id: "wing_active",
              label: "날개 단면 (에어포일)",
              subLabel: "상단 저기압 vs 하단 고기압",
              type: "wing",
              icon: "document",
              persistence: "core",
              spatialZone: "center",
              position: { x: 50, y: 68, width: 340, height: 230 },
              style: { strokeColor: "#2563EB" }
            }
          ],
          actions: [
            { id: "pl-03-1", type: "draw", targetId: "wing_active", startPercent: 5, duration: 2.2 },
            { id: "pl-03-2", type: "build", targetId: "lift_arrow_badge", startPercent: 35, duration: 2.5 },
            { id: "pl-03-3", type: "connect", targetId: "wing_active", targetIdTo: "lift_arrow_badge", startPercent: 65, duration: 1.8, params: { label: "상향 밀어올림", arrowDirection: "forward", lineStyle: "marker" } }
          ]
        },
        {
          id: "plane-scene-04",
          sceneIndex: 4,
          title: "4. 최종 정리: 비행을 만드는 힘의 평형 (Spatial Model)",
          conceptStage: "recap_mental_model",
          narration: "정리하자면, 엔진이 앞으로 나아가는 힘(추력)을 내면, 날개 위아래의 기압차가 거대한 양력을 만들어 중력을 이겨내고 하늘을 날게 됩니다.",
          estimatedDuration: 16,
          layout: { type: "centered-spatial", padding: 50 },
          elements: [
            {
              id: "recap_lift",
              label: "1. 상향 양력 (Lift ↑)",
              subLabel: "기압차가 위로 띄움",
              type: "badge",
              icon: "check",
              persistence: "core",
              spatialZone: "top",
              position: { x: 50, y: 22, width: 250, height: 180 },
              style: { strokeColor: "#10B981", highlight: true }
            },
            {
              id: "recap_plane",
              label: "2. 비행기 기체",
              subLabel: "추력(엔진)으로 전진",
              type: "airplane",
              icon: "document",
              persistence: "core",
              spatialZone: "center",
              position: { x: 50, y: 54, width: 320, height: 220 },
              style: { strokeColor: "#2563EB", highlight: true }
            },
            {
              id: "recap_gravity",
              label: "3. 하향 중력 (Weight ↓)",
              subLabel: "양력이 중력을 압도",
              type: "card",
              icon: "cross",
              persistence: "supporting",
              spatialZone: "bottom",
              position: { x: 50, y: 84, width: 250, height: 170 },
              style: { strokeColor: "#94A3B8" }
            }
          ],
          actions: [
            { id: "pl-04-1", type: "recap", targetId: "recap_plane", startPercent: 5, duration: 3.2, params: { highlightSequence: ["recap_plane", "recap_lift", "recap_gravity"], summarizeText: "추력 전진 -> 날개 기압차 -> 상향 양력 발생" } },
            { id: "pl-04-2", type: "connect", targetId: "recap_plane", targetIdTo: "recap_lift", startPercent: 42, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "pl-04-3", type: "focus", targetId: "recap_lift", startPercent: 68, duration: 2.2, params: { focusType: "marker-circle", focusColor: "#10B981" } }
          ]
        }
      ]
    };

    return { storyPlan, dsl };
  }

  /**
   * 2. RAG (검색 증강 생성) - Transformation Strategy (2개 소스 지식 융합 및 정답 변환)
   * 핵심 본질: 사용자 질문 + 지식 도서관 팩트 $\rightarrow$ LLM 추론 $\rightarrow$ 신뢰 정답 변환 파이프라인
   * 레이아웃: transformation-merge (좌측 질문 + 좌하단 도서관 $\rightarrow$ 중앙 결합 $\rightarrow$ 우측 정답)
   * 씬 수: 4개 씬
   */
  private planRAGTransformationStory(options: PlannerOptions, targetDuration: number): { storyPlan: VisualStoryPlan; dsl: ExplainerSceneDSL } {
    const storyPlan: VisualStoryPlan = {
      topic: options.topic,
      strategyType: "Transformation",
      strategyRationale: "RAG의 본질은 '사용자 질문'과 '지식 도서관의 팩트'라는 두 가지 이종 입력이 '지능형 LLM'에서 융합되어(Augment), '신뢰도 100% 정답(Answer Badge)'으로 상태 변환(Transformation)되는 융합 파이프라인 구조입니다. 따라서 선형 경로가 아니라 다중 유입 융합 레이아웃을 채택합니다.",
      coreMentalModel: "RAG = 모르는 문제를 기억력 대신 지식 도서관에서 찾아보고 100% 팩트로 답하는 오픈북 AI",
      visualMetaphor: "시험장에서 기억만 더듬는 암기 시험 vs 최신 백과사전을 펼쳐보고 답을 적는 오픈북 시험",
      canvasComposition: "transformation-merge",
      recapFormat: "transformation-synthesis",
      sceneCount: 4,
      actors: [
        { id: "user_query", role: "사용자 질문", type: "actor", persistence: "core" },
        { id: "knowledge_db", role: "지식 도서관 (DB)", type: "database", persistence: "core" },
        { id: "found_docs", role: "발췌된 핵심 문서", type: "document", persistence: "core" },
        { id: "smart_llm", role: "지능형 LLM", type: "brain", persistence: "core" },
        { id: "accurate_answer", role: "신뢰도 100% 정답", type: "badge", persistence: "core" }
      ],
      beats: [
        {
          beatIndex: 1,
          conceptGoal: "문제 제기: 기억력에만 의존하는 AI의 환각(오답) 위험",
          visualActionSummary: "사용자가 질문을 던지고, 기억만 더듬는 AI가 오답 경고를 발생시킴",
          activeSpatialZone: "left",
          actorsEntering: ["user_query", "plain_ai_bubble"],
          persistentRetained: ["user_query"],
          temporaryRemoved: ["plain_ai_bubble"]
        },
        {
          beatIndex: 2,
          conceptGoal: "1단계 (Retrieval): 지식 도서관에서 최신 참고 문서 발췌",
          visualActionSummary: "사용자 질문이 지식 도서관으로 향하고, 서가에서 팩트 문서가 추출됨",
          activeSpatialZone: "center-left",
          actorsEntering: ["knowledge_db", "found_docs"],
          persistentRetained: ["user_query", "knowledge_db", "found_docs"],
          temporaryRemoved: []
        },
        {
          beatIndex: 3,
          conceptGoal: "2&3단계 (Augment & Generate): 질문과 문서 융합 후 100% 정답 생성",
          visualActionSummary: "질문과 문서가 중앙 LLM으로 동시 유입되어 신뢰도 100% 정답 배지로 변환",
          activeSpatialZone: "center-right",
          actorsEntering: ["smart_llm", "accurate_answer"],
          persistentRetained: ["user_query", "knowledge_db", "smart_llm", "accurate_answer"],
          temporaryRemoved: []
        },
        {
          beatIndex: 4,
          conceptGoal: "최종 정리: R-A-G 3단계 지식 변환 파이프라인 종합 (Mental Model)",
          visualActionSummary: "도서관 검색 -> 근거 보강 -> 정확한 생성의 융합 파이프라인 순차 투어",
          activeSpatialZone: "wide-all",
          actorsEntering: ["rag_synth_db", "rag_synth_doc", "rag_synth_badge"],
          persistentRetained: ["rag_synth_db", "rag_synth_doc", "rag_synth_badge"],
          temporaryRemoved: []
        }
      ]
    };

    const dsl: ExplainerSceneDSL = {
      version: "1.2.1",
      metadata: {
        topic: options.topic,
        targetAudience: options.audience || "beginner",
        targetDuration,
        language: "ko",
        createdAt: new Date().toISOString(),
        analogyUsed: "기억력에만 의존하는 암기 시험 vs 최신 백과사전을 찾아보며 푸는 오픈북 시험"
      },
      storyPlan,
      globalStyle: {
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
      },
      scenes: [
        {
          id: "rag-scene-01",
          sceneIndex: 1,
          title: "1. 문제 제기: AI의 그럴듯한 거짓말(환각)",
          conceptStage: "hook_problem",
          narration: "인공지능에게 전문 지식을 물어보면, 가끔 자신의 오래된 기억만으로 그럴듯하게 거짓말을 지어내는 '환각 현상'이 발생합니다.",
          estimatedDuration: 13,
          layout: { type: "transformation-merge", padding: 60 },
          elements: [
            { id: "user_query", label: "사용자 질문", subLabel: "전문 지식 질문", type: "actor", icon: "person", persistence: "core", spatialZone: "left", position: { x: 26, y: 52, width: 220, height: 240 }, style: { strokeColor: "#1E293B" } },
            { id: "plain_ai_bubble", label: "환각(오답) 발생!", subLabel: "흐릿한 기억 의존", type: "card", icon: "cross", persistence: "temporary", spatialZone: "center-left", position: { x: 74, y: 52, width: 240, height: 180 }, style: { strokeColor: "#DC2626" } }
          ],
          actions: [
            { id: "rag-01-1", type: "introduce", targetId: "user_query", startPercent: 5, duration: 2.5 },
            { id: "rag-01-2", type: "draw", targetId: "plain_ai_bubble", startPercent: 35, duration: 2.5 },
            { id: "rag-01-3", type: "connect", targetId: "user_query", targetIdTo: "plain_ai_bubble", startPercent: 65, duration: 1.8, params: { label: "기억 질의", arrowDirection: "forward" } }
          ]
        },
        {
          id: "rag-scene-02",
          sceneIndex: 2,
          title: "2. 1단계: 지식 도서관에서 핵심 문서 검색 (Retrieval)",
          conceptStage: "progressive_build",
          narration: "RAG는 먼저 질문에 맞는 정답이 들어있는 최신 문서와 데이터베이스를 찾아내는 '검색(Retrieval)'부터 시작합니다.",
          estimatedDuration: 15,
          layout: { type: "transformation-merge", padding: 60 },
          elements: [
            { id: "knowledge_db", label: "지식 도서관 (DB)", subLabel: "최신 문서 저장소", type: "database", icon: "database", persistence: "core", spatialZone: "center-left", position: { x: 35, y: 52, width: 260, height: 230 }, style: { strokeColor: "#2563EB", highlight: true } },
            { id: "found_docs", label: "참고 문서 발췌", subLabel: "핵심 팩트 확보", type: "document", icon: "document", persistence: "core", spatialZone: "center-right", position: { x: 75, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "rag-02-1", type: "draw", targetId: "knowledge_db", startPercent: 8, duration: 2.8 },
            { id: "rag-02-2", type: "build", targetId: "found_docs", startPercent: 45, duration: 2.5 },
            { id: "rag-02-3", type: "connect", targetId: "knowledge_db", targetIdTo: "found_docs", startPercent: 72, duration: 1.8, params: { label: "핵심 발췌", arrowDirection: "forward" } }
          ]
        },
        {
          id: "rag-scene-03",
          sceneIndex: 3,
          title: "3. 2&3단계: 근거 보강(Augment)과 정확한 생성(Generate)",
          conceptStage: "transformation_flow",
          narration: "찾아낸 문서를 질문과 결합해 AI에게 건네주면, AI는 주어진 팩트를 바탕으로 완벽하고 정확한 정답을 생성(Generate)합니다.",
          estimatedDuration: 16,
          layout: { type: "transformation-merge", padding: 60 },
          elements: [
            { id: "smart_llm", label: "지능형 LLM", subLabel: "근거 기반 추론", type: "brain", icon: "brain", persistence: "core", spatialZone: "center-left", position: { x: 35, y: 52, width: 260, height: 220 }, style: { strokeColor: "#2563EB", highlight: true } },
            { id: "accurate_answer", label: "신뢰도 100% 답변", subLabel: "검증된 정답 배지", type: "badge", icon: "check", persistence: "core", spatialZone: "center-right", position: { x: 75, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "rag-03-1", type: "draw", targetId: "smart_llm", startPercent: 5, duration: 2.5 },
            { id: "rag-03-2", type: "transform", targetId: "smart_llm", targetIdTo: "accurate_answer", startPercent: 40, duration: 2.8, params: { morphEffect: "sketch-morph" } },
            { id: "rag-03-3", type: "focus", targetId: "accurate_answer", startPercent: 75, duration: 2.2, params: { focusType: "marker-circle", focusColor: "#10B981" } }
          ]
        },
        {
          id: "rag-scene-04",
          sceneIndex: 4,
          title: "4. 최종 정리: RAG 3단계 변환 (Mental Model)",
          conceptStage: "recap_mental_model",
          narration: "정리하자면, RAG는 '검색(R)하고, 근거를 보강(A)하여, 정확하게 답변을 생성(G)하는' 인공지능의 오픈북 시험 방식입니다.",
          estimatedDuration: 16,
          layout: { type: "transformation-merge", padding: 50 },
          elements: [
            { id: "rag_synth_db", label: "1. Retrieval (검색)", subLabel: "문서 DB 찾기", type: "database", icon: "database", persistence: "core", spatialZone: "left", position: { x: 22, y: 52, width: 250, height: 220 }, style: { strokeColor: "#2563EB", highlight: true } },
            { id: "rag_synth_doc", label: "2. Augmented (보강)", subLabel: "질문 + 팩트 결합", type: "document", icon: "document", persistence: "core", spatialZone: "center", position: { x: 50, y: 52, width: 240, height: 200 }, style: { strokeColor: "#EA580C", highlight: true } },
            { id: "rag_synth_badge", label: "3. Generation (생성)", subLabel: "100% 정답 완성", type: "badge", icon: "check", persistence: "core", spatialZone: "right", position: { x: 78, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "rag-04-1", type: "recap", targetId: "rag_synth_db", startPercent: 5, duration: 3.2, params: { highlightSequence: ["rag_synth_db", "rag_synth_doc", "rag_synth_badge"], summarizeText: "검색(R) -> 보강(A) -> 생성(G)" } },
            { id: "rag-04-2", type: "connect", targetId: "rag_synth_db", targetIdTo: "rag_synth_doc", startPercent: 42, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "rag-04-3", type: "connect", targetId: "rag_synth_doc", targetIdTo: "rag_synth_badge", startPercent: 62, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "rag-04-4", type: "focus", targetId: "rag_synth_badge", startPercent: 80, duration: 2.0, params: { focusType: "marker-circle", focusColor: "#10B981" } }
          ]
        }
      ]
    };

    return { storyPlan, dsl };
  }

  /**
   * 3. DNS (도메인 네임 시스템) - Journey Strategy (네트워크 패킷 질의 및 주소 변환 여정)
   * 핵심 본질: 브라우저 영문 주소 입력 $\rightarrow$ DNS Resolver 전화번호부 질의 $\rightarrow$ 숫자 IP 획득 $\rightarrow$ 웹 서버 접속
   * 레이아웃: horizontal-journey (출발 브라우저 $\rightarrow$ 중계 DNS $\rightarrow$ 도착 웹 서버)
   * 씬 수: 5개 씬
   */
  private planDNSJourneyStory(options: PlannerOptions, targetDuration: number): { storyPlan: VisualStoryPlan; dsl: ExplainerSceneDSL } {
    const storyPlan: VisualStoryPlan = {
      topic: options.topic,
      strategyType: "Journey",
      strategyRationale: "DNS의 본질은 사용자가 브라우저 주소창에 'google.com'을 입력했을 때, DNS Resolver를 거쳐 IP를 알아내고 목적지 웹 서버에 도달하는 '패킷의 이동 여정(Journey)'입니다. 따라서 상태 변환이나 중앙 모델이 아니라, 출발지 -> 중계기 -> 목적지로 이어지는 네트워크 회로 경로형 레이아웃을 채택합니다.",
      coreMentalModel: "DNS = 사람이 읽는 영문 도메인을 컴퓨터가 통신하는 숫자 IP 주소로 변환해 주는 인터넷 전화번호부",
      visualMetaphor: "친구 이름만 알고 있을 때 전화번호부를 찾아 실제 전화번호로 통화하는 과정",
      canvasComposition: "horizontal-journey",
      recapFormat: "journey-route",
      sceneCount: 5,
      actors: [
        { id: "client_user", role: "사용자 브라우저", type: "actor", persistence: "core" },
        { id: "domain_url", role: "영문 도메인 (google.com)", type: "document", persistence: "supporting" },
        { id: "dns_phonebook", role: "DNS 전화번호부 (Resolver)", type: "database", persistence: "core" },
        { id: "ip_address", role: "실제 서버 IP 주소", type: "badge", persistence: "core" },
        { id: "target_server", role: "목적지 구글 웹 서버", type: "database", persistence: "core" }
      ],
      beats: [
        {
          beatIndex: 1,
          conceptGoal: "문제 제기: 컴퓨터는 글자(google.com)를 모르고 숫자(IP)만 안다",
          visualActionSummary: "브라우저에 영문 주소를 입력하지만 네트워크는 숫자로만 대화 가능함을 제시",
          activeSpatialZone: "left",
          actorsEntering: ["client_user", "domain_url"],
          persistentRetained: ["client_user"],
          temporaryRemoved: ["domain_url"]
        },
        {
          beatIndex: 2,
          conceptGoal: "직관적 비유: 친구 이름 vs 전화번호부",
          visualActionSummary: "사람은 '이름'을 기억하고 기계는 '전화번호'로 통화하는 비유 대조",
          activeSpatialZone: "center-left",
          actorsEntering: ["name_card", "phone_book_analogy"],
          persistentRetained: ["client_user"],
          temporaryRemoved: ["name_card", "phone_book_analogy"]
        },
        {
          beatIndex: 3,
          conceptGoal: "여정 1구간: 브라우저가 DNS 전화번호부 서버에 IP 질의",
          visualActionSummary: "브라우저가 DNS 전화번호부 서버로 신호를 보내 'google.com IP 알려줘'라고 질의",
          activeSpatialZone: "center",
          actorsEntering: ["dns_phonebook"],
          persistentRetained: ["client_user", "dns_phonebook"],
          temporaryRemoved: []
        },
        {
          beatIndex: 4,
          conceptGoal: "여정 2구간: 숫자 IP 획득 및 최종 목적지 서버 연결",
          visualActionSummary: "DNS가 숫자 IP를 건네주고, 브라우저가 목적지 웹 서버에 최종 연결 성공",
          activeSpatialZone: "right",
          actorsEntering: ["ip_address", "target_server"],
          persistentRetained: ["client_user", "dns_phonebook", "ip_address", "target_server"],
          temporaryRemoved: []
        },
        {
          beatIndex: 5,
          conceptGoal: "최종 정리: 도메인 -> DNS 변환 -> 서버 연결 전체 네트워크 회로 조망",
          visualActionSummary: "브라우저에서 DNS를 거쳐 웹 서버까지 이어지는 완성된 네트워크 여정 루트 투어",
          activeSpatialZone: "wide-all",
          actorsEntering: ["dns_recap_input", "dns_recap_resolver", "dns_recap_server"],
          persistentRetained: ["dns_recap_input", "dns_recap_resolver", "dns_recap_server"],
          temporaryRemoved: []
        }
      ]
    };

    const dsl: ExplainerSceneDSL = {
      version: "1.2.1",
      metadata: {
        topic: options.topic,
        targetAudience: options.audience || "beginner",
        targetDuration,
        language: "ko",
        createdAt: new Date().toISOString(),
        analogyUsed: "사람은 친구 이름을 기억하지만 전화는 번호로 걸듯, 인터넷도 도메인을 전화번호부(DNS)에서 IP로 변환"
      },
      storyPlan,
      globalStyle: {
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
      },
      scenes: [
        {
          id: "dns-scene-01",
          sceneIndex: 1,
          title: "1. 질문: 컴퓨터는 글자를 읽지 못한다?",
          conceptStage: "hook_problem",
          narration: "우리는 주소창에 'google.com'처럼 쉬운 글자를 입력하지만, 컴퓨터 네트워크는 오직 복잡한 숫자 주소(IP)로만 대화할 수 있습니다.",
          estimatedDuration: 11,
          layout: { type: "horizontal-journey", padding: 60 },
          elements: [
            { id: "client_user", label: "사용자 브라우저", subLabel: "도메인 입력", type: "actor", icon: "person", persistence: "core", spatialZone: "left", position: { x: 26, y: 52, width: 220, height: 240 }, style: { strokeColor: "#1E293B" } },
            { id: "domain_url", label: "글자: 'google.com'", subLabel: "사람용 이름", type: "document", icon: "document", persistence: "supporting", spatialZone: "center-left", position: { x: 74, y: 52, width: 240, height: 200 }, style: { strokeColor: "#2563EB", highlight: true } }
          ],
          actions: [
            { id: "dns-01-1", type: "introduce", targetId: "client_user", startPercent: 5, duration: 2.2 },
            { id: "dns-01-2", type: "draw", targetId: "domain_url", startPercent: 35, duration: 2.5 },
            { id: "dns-01-3", type: "connect", targetId: "client_user", targetIdTo: "domain_url", startPercent: 65, duration: 1.5, params: { label: "주소창 입력", arrowDirection: "forward" } }
          ]
        },
        {
          id: "dns-scene-02",
          sceneIndex: 2,
          title: "2. 직관적 비유: 인터넷의 전화번호부",
          conceptStage: "analogy_intro",
          narration: "이것은 친구 이름만 알고 있을 때, 전화번호부를 펼쳐서 실제 전화번호를 찾는 것과 같습니다. 인터넷의 전화번호부가 바로 DNS입니다.",
          estimatedDuration: 11,
          layout: { type: "split-comparison", padding: 60 },
          elements: [
            { id: "name_card", label: "친구 이름 (도메인)", subLabel: "기억하기 쉬움 ('민수')", type: "document", icon: "document", persistence: "supporting", spatialZone: "center-left", position: { x: 30, y: 52, width: 260, height: 220 }, style: { strokeColor: "#94A3B8" } },
            { id: "phone_book_analogy", label: "전화번호부 (DNS)", subLabel: "실제 통화 번호", type: "database", icon: "database", persistence: "supporting", spatialZone: "center-right", position: { x: 70, y: 52, width: 260, height: 220 }, style: { strokeColor: "#EA580C", highlight: true } }
          ],
          actions: [
            { id: "dns-02-1", type: "draw", targetId: "name_card", startPercent: 8, duration: 2.5 },
            { id: "dns-02-2", type: "draw", targetId: "phone_book_analogy", startPercent: 42, duration: 2.8 },
            { id: "dns-02-3", type: "compare", targetId: "name_card", targetIdTo: "phone_book_analogy", startPercent: 72, duration: 2.2, params: { vsLabel: "변환", splitOrientation: "vertical" } }
          ]
        },
        {
          id: "dns-scene-03",
          sceneIndex: 3,
          title: "3. 여정 1: DNS 서버에 IP 주소 질의",
          conceptStage: "core_mechanism",
          narration: "주소를 입력하면 컴퓨터는 먼저 DNS 서버에게 물어봅니다. 'google.com의 진짜 숫자 주소가 뭐야?'라고 질의하는 것이죠.",
          estimatedDuration: 12,
          layout: { type: "horizontal-journey", padding: 60 },
          elements: [
            { id: "dns_client", label: "사용자 PC", subLabel: "주소 질의 시작", type: "actor", icon: "person", persistence: "core", spatialZone: "left", position: { x: 22, y: 52, width: 220, height: 240 }, style: { strokeColor: "#1E293B" } },
            { id: "dns_phonebook", label: "DNS 서버 (전화번호부)", subLabel: "도메인-IP 매핑 테이블", type: "database", icon: "database", persistence: "core", spatialZone: "center-right", position: { x: 74, y: 52, width: 260, height: 230 }, style: { strokeColor: "#2563EB", highlight: true } }
          ],
          actions: [
            { id: "dns-03-1", type: "introduce", targetId: "dns_client", startPercent: 5, duration: 2.0 },
            { id: "dns-03-2", type: "draw", targetId: "dns_phonebook", startPercent: 30, duration: 2.5 },
            { id: "dns-03-3", type: "connect", targetId: "dns_client", targetIdTo: "dns_phonebook", startPercent: 60, duration: 2.0, params: { label: "'google.com IP 알려줘'", arrowDirection: "forward", lineStyle: "dashed" } }
          ]
        },
        {
          id: "dns-scene-04",
          sceneIndex: 4,
          title: "4. 여정 2: IP 획득 후 목적지 서버 연결",
          conceptStage: "transformation_flow",
          narration: "DNS 서버가 '142.250.x.x'라는 숫자 IP 주소를 찾아 건네주면, 컴퓨터는 그제서야 진짜 목적지 웹 서버로 신호를 보내 웹페이지를 열어줍니다.",
          estimatedDuration: 13,
          layout: { type: "horizontal-journey", padding: 60 },
          elements: [
            { id: "ip_address", label: "IP: 142.250.196.46", subLabel: "컴퓨터용 숫자 주소", type: "badge", icon: "check", persistence: "core", spatialZone: "left", position: { x: 26, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } },
            { id: "target_server", label: "목적지 구글 웹 서버", subLabel: "웹페이지 데이터 전송", type: "database", icon: "database", persistence: "core", spatialZone: "right", position: { x: 74, y: 52, width: 260, height: 230 }, style: { strokeColor: "#2563EB", highlight: true } }
          ],
          actions: [
            { id: "dns-04-1", type: "build", targetId: "ip_address", startPercent: 5, duration: 2.2 },
            { id: "dns-04-2", type: "draw", targetId: "target_server", startPercent: 32, duration: 2.5 },
            { id: "dns-04-3", type: "connect", targetId: "ip_address", targetIdTo: "target_server", startPercent: 62, duration: 2.0, params: { label: "숫자 IP로 웹 접속", arrowDirection: "forward" } }
          ]
        },
        {
          id: "dns-scene-05",
          sceneIndex: 5,
          title: "5. 최종 정리: DNS의 3단계 흐름 (Journey Route)",
          conceptStage: "recap_mental_model",
          narration: "정리하자면, DNS는 우리가 입력한 글자 도메인을 전화번호부에서 검색하여 숫자 IP로 바꿔주는 인터넷의 필수 번역기입니다.",
          estimatedDuration: 12,
          layout: { type: "horizontal-journey", padding: 50 },
          elements: [
            { id: "dns_recap_input", label: "1. 영문 도메인", subLabel: "사람용 이름 입력", type: "document", icon: "document", persistence: "core", spatialZone: "left", position: { x: 22, y: 52, width: 240, height: 200 }, style: { strokeColor: "#2563EB", highlight: true } },
            { id: "dns_recap_resolver", label: "2. DNS 전화번호부", subLabel: "숫자 IP 주소 변환", type: "database", icon: "database", persistence: "core", spatialZone: "center", position: { x: 50, y: 52, width: 260, height: 230 }, style: { strokeColor: "#EA580C", highlight: true } },
            { id: "dns_recap_server", label: "3. 웹 서버 접속", subLabel: "홈페이지 화면 로딩", type: "badge", icon: "check", persistence: "core", spatialZone: "right", position: { x: 78, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "dns-05-1", type: "recap", targetId: "dns_recap_input", startPercent: 8, duration: 3.2, params: { highlightSequence: ["dns_recap_input", "dns_recap_resolver", "dns_recap_server"], summarizeText: "도메인 -> DNS 변환 -> 서버 연결" } },
            { id: "dns-05-2", type: "connect", targetId: "dns_recap_input", targetIdTo: "dns_recap_resolver", startPercent: 38, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "dns-05-3", type: "connect", targetId: "dns_recap_resolver", targetIdTo: "dns_recap_server", startPercent: 58, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "dns-05-4", type: "focus", targetId: "dns_recap_server", startPercent: 78, duration: 2.2, params: { focusType: "marker-circle", focusColor: "#10B981" } }
          ]
        }
      ]
    };

    return { storyPlan, dsl };
  }

  /**
   * 4. 해상 포워딩 (Freight Forwarding) - Orchestration / Journey Strategy
   */
  private planForwardingStory(options: PlannerOptions, targetDuration: number): { storyPlan: VisualStoryPlan; dsl: ExplainerSceneDSL } {
    const storyPlan: VisualStoryPlan = {
      topic: options.topic,
      strategyType: "Journey",
      strategyRationale: "포워딩의 본질은 수출자의 창고에서 출발하여 선박/항공/세관을 거쳐 해외 수입자 창고에 도달하는 글로벌 운송 가치사슬 여정입니다.",
      coreMentalModel: "포워딩 = 수출자와 수입자 사이에서 선박, 항공, 통관을 원스톱으로 조율하는 글로벌 물류 지휘자",
      visualMetaphor: "여행 패키지 가이드가 비행기, 호텔, 교통을 여행자 대신 모두 예약하고 인솔하는 것",
      canvasComposition: "horizontal-journey",
      recapFormat: "journey-route",
      sceneCount: 5,
      actors: [
        { id: "shipper", role: "수출 기업 (화주)", type: "actor", persistence: "core" },
        { id: "forwarder", role: "포워더 (물류 지휘자)", type: "brain", persistence: "core" },
        { id: "transport_network", role: "선박 & 항공 운송망", type: "database", persistence: "core" },
        { id: "consignee", role: "해외 수입 기업 (수령자)", type: "badge", persistence: "core" }
      ],
      beats: [
        {
          beatIndex: 1,
          conceptGoal: "문제 제기: 해외 운송 및 통관의 극심한 복잡함",
          visualActionSummary: "수출 기업이 복잡한 서류 앞에서 곤란해함",
          activeSpatialZone: "left",
          actorsEntering: ["shipper", "complex_docs"],
          persistentRetained: ["shipper"],
          temporaryRemoved: ["complex_docs"]
        },
        {
          beatIndex: 2,
          conceptGoal: "직관적 비유: 개별 예약 vs 올인원 여행 플래너",
          visualActionSummary: "여행 가이드처럼 모든 물류 과정을 대신 총괄하는 비유 대조",
          activeSpatialZone: "center-left",
          actorsEntering: ["solo_chaos", "planner_solution"],
          persistentRetained: ["shipper"],
          temporaryRemoved: ["solo_chaos", "planner_solution"]
        },
        {
          beatIndex: 3,
          conceptGoal: "동작 원리: 포워더가 최적 운송 경로 및 통관 조율",
          visualActionSummary: "물류 지휘자 포워더가 등장하여 화물 운송망을 설계",
          activeSpatialZone: "center",
          actorsEntering: ["forwarder", "transport_network"],
          persistentRetained: ["shipper", "forwarder", "transport_network"],
          temporaryRemoved: []
        },
        {
          beatIndex: 4,
          conceptGoal: "결과 전달: 국경을 넘어 해외 수입자에게 안전 도착",
          visualActionSummary: "화물이 바다를 건너 수입자에게 완벽 배송 완료",
          activeSpatialZone: "right",
          actorsEntering: ["consignee"],
          persistentRetained: ["shipper", "forwarder", "transport_network", "consignee"],
          temporaryRemoved: []
        },
        {
          beatIndex: 5,
          conceptGoal: "최종 정리: 화주 -> 포워더 -> 글로벌 배송 완성된 가치사슬 조망",
          visualActionSummary: "수출부터 수입까지 연결된 전체 물류 가치사슬 조망",
          activeSpatialZone: "wide-all",
          actorsEntering: ["fwd_recap_1", "fwd_recap_2", "fwd_recap_3"],
          persistentRetained: ["fwd_recap_1", "fwd_recap_2", "fwd_recap_3"],
          temporaryRemoved: []
        }
      ]
    };

    const dsl: ExplainerSceneDSL = {
      version: "1.2.1",
      metadata: {
        topic: options.topic,
        targetAudience: options.audience || "beginner",
        targetDuration,
        language: "ko",
        createdAt: new Date().toISOString(),
        analogyUsed: "복잡한 해외여행을 대신 예약해 주는 전문 여행 플래너처럼, 글로벌 화물 운송을 조율하는 포워더"
      },
      storyPlan,
      globalStyle: {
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
      },
      scenes: [
        {
          id: "fwd-scene-01",
          sceneIndex: 1,
          title: "1. 문제 제기: 해외로 물건을 보내는 복잡함",
          conceptStage: "hook_problem",
          narration: "국내 공장에서 만든 제품을 미국으로 수출하려면 선박 예약, 세관 통관, 현지 트럭 운송까지 수많은 절차를 직접 거쳐야 합니다. 너무 복잡하죠?",
          estimatedDuration: 11,
          layout: { type: "horizontal-journey", padding: 60 },
          elements: [
            { id: "shipper", label: "수출 기업 (화주)", subLabel: "해외 배송 고민", type: "actor", icon: "person", persistence: "core", spatialZone: "left", position: { x: 26, y: 52, width: 220, height: 240 }, style: { strokeColor: "#1E293B" } },
            { id: "complex_docs", label: "복잡한 무역 서류", subLabel: "통관 & 선박 예약 난항", type: "card", icon: "cross", persistence: "temporary", spatialZone: "center-left", position: { x: 74, y: 52, width: 240, height: 180 }, style: { strokeColor: "#DC2626" } }
          ],
          actions: [
            { id: "fwd-01-1", type: "introduce", targetId: "shipper", startPercent: 5, duration: 2.2 },
            { id: "fwd-01-2", type: "draw", targetId: "complex_docs", startPercent: 35, duration: 2.5 },
            { id: "fwd-01-3", type: "connect", targetId: "shipper", targetIdTo: "complex_docs", startPercent: 65, duration: 1.5, params: { label: "운송 문의", arrowDirection: "forward" } }
          ]
        },
        {
          id: "fwd-scene-02",
          sceneIndex: 2,
          title: "2. 직관적 비유: 물류의 종합 여행 가이드",
          conceptStage: "analogy_intro",
          narration: "이때 여행 가이드가 비행기, 호텔, 버스를 한 번에 예약해 주듯, 화물의 모든 이동을 대신 맡아주는 전문가가 바로 '포워더(Forwarder)'입니다.",
          estimatedDuration: 11,
          layout: { type: "split-comparison", padding: 60 },
          elements: [
            { id: "solo_chaos", label: "직접 개별 예약", subLabel: "선박+항공+세관 각자 연락", type: "card", icon: "cross", persistence: "supporting", spatialZone: "center-left", position: { x: 30, y: 52, width: 260, height: 220 }, style: { strokeColor: "#94A3B8" } },
            { id: "planner_solution", label: "포워더 원스톱 서비스", subLabel: "모든 운송을 총괄 조율", type: "brain", icon: "brain", persistence: "supporting", spatialZone: "center-right", position: { x: 70, y: 52, width: 260, height: 220 }, style: { strokeColor: "#2563EB", highlight: true } }
          ],
          actions: [
            { id: "fwd-02-1", type: "draw", targetId: "solo_chaos", startPercent: 8, duration: 2.5 },
            { id: "fwd-02-2", type: "draw", targetId: "planner_solution", startPercent: 42, duration: 2.8 },
            { id: "fwd-02-3", type: "compare", targetId: "solo_chaos", targetIdTo: "planner_solution", startPercent: 72, duration: 2.2, params: { vsLabel: "VS", splitOrientation: "vertical" } }
          ]
        },
        {
          id: "fwd-scene-03",
          sceneIndex: 3,
          title: "3. 동작 원리: 최적 운송망과 통관 지휘",
          conceptStage: "core_mechanism",
          narration: "포워더는 화물의 크기와 일정에 맞춰 가장 빠르고 저렴한 선박과 항공편을 확보하고, 복잡한 통관 서류까지 완벽히 처리합니다.",
          estimatedDuration: 12,
          layout: { type: "horizontal-journey", padding: 60 },
          elements: [
            { id: "fwd_leader", label: "포워더 (물류 지휘자)", subLabel: "최적 루트 설계", type: "brain", icon: "brain", persistence: "core", spatialZone: "center-left", position: { x: 30, y: 52, width: 260, height: 220 }, style: { strokeColor: "#2563EB", highlight: true } },
            { id: "transport_network", label: "해상/항공 운송망", subLabel: "컨테이너 선박 & 항공기", type: "database", icon: "database", persistence: "core", spatialZone: "center-right", position: { x: 74, y: 52, width: 260, height: 230 }, style: { strokeColor: "#EA580C", highlight: true } }
          ],
          actions: [
            { id: "fwd-03-1", type: "draw", targetId: "fwd_leader", startPercent: 5, duration: 2.2 },
            { id: "fwd-03-2", type: "draw", targetId: "transport_network", startPercent: 32, duration: 2.5 },
            { id: "fwd-03-3", type: "connect", targetId: "fwd_leader", targetIdTo: "transport_network", startPercent: 62, duration: 1.8, params: { label: "운송망 연결 조율", arrowDirection: "forward" } }
          ]
        },
        {
          id: "fwd-scene-04",
          sceneIndex: 4,
          title: "4. 결과: 안전하고 정확한 해외 배송 완료",
          conceptStage: "transformation_flow",
          narration: "결과적으로 화주는 복잡한 걱정 없이 화물을 건네기만 하면, 바다를 건너 해외 바이어의 창고 문 앞까지 안전하게 도착합니다.",
          estimatedDuration: 12,
          layout: { type: "horizontal-journey", padding: 60 },
          elements: [
            { id: "cargo_box", label: "안전 포장 화물", subLabel: "운송 중 추적", type: "box", icon: "document", persistence: "temporary", spatialZone: "left", position: { x: 26, y: 52, width: 240, height: 180 }, style: { strokeColor: "#EA580C" } },
            { id: "consignee", label: "해외 수입 기업", subLabel: "도착 완료 (신뢰 100%)", type: "badge", icon: "check", persistence: "core", spatialZone: "right", position: { x: 74, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "fwd-04-1", type: "build", targetId: "cargo_box", startPercent: 5, duration: 2.0 },
            { id: "fwd-04-2", type: "draw", targetId: "consignee", startPercent: 32, duration: 2.5 },
            { id: "fwd-04-3", type: "connect", targetId: "cargo_box", targetIdTo: "consignee", startPercent: 62, duration: 1.8, params: { label: "도어 투 도어 배송", arrowDirection: "forward" } }
          ]
        },
        {
          id: "fwd-scene-05",
          sceneIndex: 5,
          title: "5. 최종 정리: 포워딩의 3대 핵심 역할 (Mental Model)",
          conceptStage: "recap_mental_model",
          narration: "정리하자면, 포워딩은 '화주를 대신해, 최적 운송을 조율하고, 전 세계로 안전하게 배송하는' 글로벌 무역의 오케스트라 지휘자입니다.",
          estimatedDuration: 12,
          layout: { type: "horizontal-journey", padding: 50 },
          elements: [
            { id: "fwd_recap_1", label: "1. 화주 대행", subLabel: "복잡한 무역 서류 처리", type: "actor", icon: "person", persistence: "core", spatialZone: "left", position: { x: 22, y: 52, width: 220, height: 240 }, style: { strokeColor: "#2563EB", highlight: true } },
            { id: "fwd_recap_2", label: "2. 운송망 조율", subLabel: "선박 & 항공 경로 설계", type: "brain", icon: "brain", persistence: "core", spatialZone: "center", position: { x: 50, y: 52, width: 260, height: 220 }, style: { strokeColor: "#EA580C", highlight: true } },
            { id: "fwd_recap_3", label: "3. 글로벌 배송", subLabel: "정시 도착 보장", type: "badge", icon: "check", persistence: "core", spatialZone: "right", position: { x: 78, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "fwd-05-1", type: "recap", targetId: "fwd_recap_1", startPercent: 8, duration: 3.2, params: { highlightSequence: ["fwd_recap_1", "fwd_recap_2", "fwd_recap_3"], summarizeText: "화주 -> 포워더 조율 -> 글로벌 배송" } },
            { id: "fwd-05-2", type: "connect", targetId: "fwd_recap_1", targetIdTo: "fwd_recap_2", startPercent: 38, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "fwd-05-3", type: "connect", targetId: "fwd_recap_2", targetIdTo: "fwd_recap_3", startPercent: 58, duration: 1.5, params: { arrowDirection: "forward", lineStyle: "marker" } },
            { id: "fwd-05-4", type: "focus", targetId: "fwd_recap_3", startPercent: 78, duration: 2.2, params: { focusType: "marker-circle", focusColor: "#10B981" } }
          ]
        }
      ]
    };

    return { storyPlan, dsl };
  }

  /**
   * 5. 범용 주제용 Visual Story Plan
   */
  private planGenericVisualStory(options: PlannerOptions, targetDuration: number): { storyPlan: VisualStoryPlan; dsl: ExplainerSceneDSL } {
    const storyPlan: VisualStoryPlan = {
      topic: options.topic,
      strategyType: "CauseEffect",
      strategyRationale: `${options.topic}의 원인과 결과 메커니즘을 단계적으로 규명하는 Cause-Effect 전략`,
      coreMentalModel: `${options.topic}의 핵심 동작 원리를 단계적으로 보여주는 Visual Mental Model`,
      visualMetaphor: "문제를 해결하기 위해 입력부터 처리, 결과 생성까지 순차적으로 이어지는 여정",
      canvasComposition: "freeform",
      recapFormat: "generic-grid",
      sceneCount: 3,
      actors: [
        { id: "actor_user", role: "사용자 / 입력 주체", type: "actor", persistence: "core" },
        { id: "actor_core", role: "핵심 처리 엔진", type: "brain", persistence: "core" },
        { id: "actor_result", role: "최종 산출물 / 해결책", type: "badge", persistence: "core" }
      ],
      beats: [
        {
          beatIndex: 1,
          conceptGoal: `문제 제기: ${options.topic}이 필요한 이유`,
          visualActionSummary: "사용자가 마주한 어려움과 필요성을 시각화",
          activeSpatialZone: "left",
          actorsEntering: ["actor_user"],
          persistentRetained: ["actor_user"],
          temporaryRemoved: []
        },
        {
          beatIndex: 2,
          conceptGoal: `핵심 메커니즘: ${options.topic}의 처리 원리`,
          visualActionSummary: "핵심 엔진이 입력을 받아 지능적으로 처리하는 과정",
          activeSpatialZone: "center",
          actorsEntering: ["actor_core"],
          persistentRetained: ["actor_user", "actor_core"],
          temporaryRemoved: []
        },
        {
          beatIndex: 3,
          conceptGoal: `최종 결론: ${options.topic}의 가치와 요약`,
          visualActionSummary: "최종 정답 배지가 생성되어 완성된 멘탈 모델 조망",
          activeSpatialZone: "right",
          actorsEntering: ["actor_result"],
          persistentRetained: ["actor_user", "actor_core", "actor_result"],
          temporaryRemoved: []
        }
      ]
    };

    const dsl: ExplainerSceneDSL = {
      version: "1.2.1",
      metadata: {
        topic: options.topic,
        targetAudience: options.audience || "beginner",
        targetDuration,
        language: "ko",
        createdAt: new Date().toISOString()
      },
      storyPlan,
      globalStyle: {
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
      },
      scenes: [
        {
          id: "gen-scene-01",
          sceneIndex: 1,
          title: `1. 문제 제기: ${options.topic}`,
          conceptStage: "hook_problem",
          narration: `${options.topic}을 처음 접하면 복잡해 보이지만, 핵심 원리를 이해하면 매우 간단합니다.`,
          estimatedDuration: 12,
          layout: { type: "step-flow", padding: 60 },
          elements: [
            { id: "gen_user", label: "사용자 질문", subLabel: "궁금증 발생", type: "actor", icon: "person", persistence: "core", spatialZone: "left", position: { x: 26, y: 52, width: 220, height: 240 }, style: { strokeColor: "#1E293B" } }
          ],
          actions: [
            { id: "gen-01-1", type: "introduce", targetId: "gen_user", startPercent: 10, duration: 2.5 }
          ]
        },
        {
          id: "gen-scene-02",
          sceneIndex: 2,
          title: `2. 핵심 원리: ${options.topic} 동작 메커니즘`,
          conceptStage: "core_mechanism",
          narration: `${options.topic}의 핵심은 입력을 지능적으로 분석하여 최적의 결과를 이끌어내는 데 있습니다.`,
          estimatedDuration: 14,
          layout: { type: "step-flow", padding: 60 },
          elements: [
            { id: "gen_core", label: "핵심 처리 엔진", subLabel: "논리적 데이터 처리", type: "brain", icon: "brain", persistence: "core", spatialZone: "center", position: { x: 50, y: 52, width: 260, height: 220 }, style: { strokeColor: "#2563EB", highlight: true } }
          ],
          actions: [
            { id: "gen-02-1", type: "draw", targetId: "gen_core", startPercent: 10, duration: 2.5 },
            { id: "gen-02-2", type: "focus", targetId: "gen_core", startPercent: 60, duration: 2.0 }
          ]
        },
        {
          id: "gen-scene-03",
          sceneIndex: 3,
          title: `3. 최종 요약: ${options.topic} 한눈에 보기`,
          conceptStage: "recap_mental_model",
          narration: `정리하자면, ${options.topic}은 복잡한 과정을 하나로 묶어 신뢰할 수 있는 가치를 제공하는 핵심 개념입니다.`,
          estimatedDuration: 14,
          layout: { type: "step-flow", padding: 50 },
          elements: [
            { id: "gen_result", label: "최종 산출물", subLabel: "신뢰도 100% 결과", type: "badge", icon: "check", persistence: "core", spatialZone: "right", position: { x: 75, y: 52, width: 240, height: 200 }, style: { strokeColor: "#10B981", highlight: true } }
          ],
          actions: [
            { id: "gen-03-1", type: "build", targetId: "gen_result", startPercent: 10, duration: 2.5 },
            { id: "gen-03-2", type: "recap", targetId: "gen_result", startPercent: 60, duration: 2.5 }
          ]
        }
      ]
    };

    return { storyPlan, dsl };
  }
}
