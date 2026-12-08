import { ExplainerSceneDSL } from "../types/schema.js";

/**
 * ExplainMotion V1.1 최적화 Explainer 템플릿 (Object-First & Curated Accumulation)
 */
export const PRESET_EXPLAINER_TEMPLATES: Record<string, (targetDuration?: number) => ExplainerSceneDSL> = {
  // 1. RAG (검색 증강 생성) - 도서관/오픈북 시험 비유
  "rag": (targetDuration = 65): ExplainerSceneDSL => ({
    version: "1.1.0",
    metadata: {
      topic: "RAG(검색 증강 생성)란 무엇인가?",
      targetAudience: "beginner",
      targetDuration,
      language: "ko",
      createdAt: new Date().toISOString(),
      analogyUsed: "기억력에만 의존하는 암기 시험 vs 최신 백과사전을 찾아보며 푸는 오픈북 시험"
    },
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
        id: "scene-01",
        sceneIndex: 1,
        title: "문제 제기: 인공지능도 거짓말을 한다?",
        conceptStage: "hook_problem",
        narration: "인공지능에게 최신 뉴스나 전문 지식을 물어보면, 가끔 그럴듯하게 거짓말을 지어내는 '환각 현상'이 발생합니다. 왜 그럴까요?",
        estimatedDuration: 10,
        layout: { type: "center-focus", padding: 80 },
        elements: [
          {
            id: "user_query",
            label: "사용자 질문",
            subLabel: "최신 전문 지식 질문",
            type: "actor",
            icon: "person",
            position: { x: 26, y: 52, width: 220, height: 240 },
            style: { strokeColor: "#1E293B" }
          },
          {
            id: "plain_ai",
            label: "기본 AI (LLM)",
            subLabel: "과거 기억에만 의존",
            type: "brain",
            icon: "brain",
            position: { x: 74, y: 52, width: 260, height: 220 },
            style: { strokeColor: "#EA580C", highlight: true }
          },
          {
            id: "hallucination_bubble",
            label: "환각(거짓말) 발생!",
            subLabel: "그럴듯한 오답 생성",
            type: "card",
            icon: "cross",
            position: { x: 74, y: 24, width: 240, height: 160 },
            style: { strokeColor: "#DC2626" }
          }
        ],
        actions: [
          {
            id: "act-01-1",
            type: "introduce",
            targetId: "user_query",
            startPercent: 5,
            duration: 2.2,
            narrationCue: "인공지능에게 최신 뉴스나"
          },
          {
            id: "act-01-2",
            type: "draw",
            targetId: "plain_ai",
            startPercent: 30,
            duration: 2.5,
            narrationCue: "전문 지식을 물어보면"
          },
          {
            id: "act-01-3",
            type: "connect",
            targetId: "user_query",
            targetIdTo: "plain_ai",
            startPercent: 55,
            duration: 1.5,
            params: { label: "질문 전달", arrowDirection: "forward" }
          },
          {
            id: "act-01-4",
            type: "focus",
            targetId: "hallucination_bubble",
            startPercent: 75,
            duration: 2.2,
            params: { focusType: "marker-circle", focusColor: "#DC2626" },
            narrationCue: "환각 현상이 발생합니다"
          }
        ]
      },
      {
        id: "scene-02",
        sceneIndex: 2,
        title: "직관적 비유: 닫힌 기억 vs 오픈북 시험",
        conceptStage: "analogy_intro",
        narration: "이것은 학생이 자신의 흐릿한 기억만으로 시험을 치는 것과 같습니다. 반면, 책을 직접 찾아보며 푸는 '오픈북 시험'이라면 어떨까요?",
        estimatedDuration: 11,
        layout: { type: "split-comparison", padding: 60 },
        elements: [
          {
            id: "closed_book_box",
            label: "1. 닫힌 책 시험 (기본 LLM)",
            subLabel: "옛날 기억만 더듬기 (오답 위험)",
            type: "brain",
            icon: "brain",
            position: { x: 28, y: 52, width: 260, height: 220 },
            style: { strokeColor: "#94A3B8" }
          },
          {
            id: "open_book_box",
            label: "2. 오픈북 시험 (RAG 원리)",
            subLabel: "도서관 책을 펼쳐 팩트 확인",
            type: "document",
            icon: "book",
            position: { x: 72, y: 52, width: 260, height: 220 },
            style: { strokeColor: "#2563EB", highlight: true }
          }
        ],
        actions: [
          {
            id: "act-02-1",
            type: "draw",
            targetId: "closed_book_box",
            startPercent: 8,
            duration: 2.5,
            narrationCue: "자신의 흐릿한 기억만으로"
          },
          {
            id: "act-02-2",
            type: "draw",
            targetId: "open_book_box",
            startPercent: 45,
            duration: 2.8,
            narrationCue: "책을 직접 찾아보며 푸는 오픈북 시험"
          },
          {
            id: "act-02-3",
            type: "compare",
            targetId: "closed_book_box",
            targetIdTo: "open_book_box",
            startPercent: 72,
            duration: 2.2,
            params: { vsLabel: "VS", splitOrientation: "vertical" }
          }
        ]
      },
      {
        id: "scene-03",
        sceneIndex: 3,
        title: "1단계: 지식 도서관에서 관련 문서 검색 (Retrieval)",
        conceptStage: "progressive_build",
        narration: "RAG의 첫 글자인 R은 Retrieval, 즉 '검색'입니다. 질문이 들어오면 AI는 먼저 회사의 최신 문서와 데이터베이스에서 정답이 있는 참고자료를 찾아냅니다.",
        estimatedDuration: 12,
        layout: { type: "step-flow", padding: 60 },
        elements: [
          {
            id: "step1_user",
            label: "사용자 질문",
            subLabel: "궁금증 발생",
            type: "actor",
            icon: "person",
            position: { x: 20, y: 52, width: 220, height: 240 },
            style: { strokeColor: "#1E293B" }
          },
          {
            id: "knowledge_db",
            label: "지식 도서관",
            subLabel: "최신 문서 데이터베이스",
            type: "database",
            icon: "database",
            position: { x: 50, y: 52, width: 260, height: 230 },
            style: { strokeColor: "#2563EB", highlight: true }
          },
          {
            id: "found_docs",
            label: "정확한 참고 문서 발췌",
            subLabel: "핵심 팩트 확보",
            type: "document",
            icon: "document",
            position: { x: 80, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#10B981", highlight: true }
          }
        ],
        actions: [
          {
            id: "act-03-1",
            type: "introduce",
            targetId: "step1_user",
            startPercent: 5,
            duration: 1.8,
            narrationCue: "RAG의 첫 글자인 R은"
          },
          {
            id: "act-03-2",
            type: "draw",
            targetId: "knowledge_db",
            startPercent: 25,
            duration: 2.5,
            narrationCue: "최신 문서와 데이터베이스에서"
          },
          {
            id: "act-03-3",
            type: "connect",
            targetId: "step1_user",
            targetIdTo: "knowledge_db",
            startPercent: 48,
            duration: 1.5,
            params: { label: "관련 내용 검색", arrowDirection: "forward", lineStyle: "dashed" }
          },
          {
            id: "act-03-4",
            type: "build",
            targetId: "found_docs",
            startPercent: 68,
            duration: 2.2,
            params: { buildEffect: "sketch-reveal" },
            narrationCue: "참고자료를 찾아냅니다"
          }
        ]
      },
      {
        id: "scene-04",
        sceneIndex: 4,
        title: "2단계 & 3단계: 근거 보강(Augment)과 정확한 생성(Generate)",
        conceptStage: "transformation_flow",
        narration: "그리고 찾아낸 핵심 문서를 질문과 함께 합쳐서(Augment), AI 두뇌에 건네줍니다. 그러면 AI는 주어진 문서를 바탕으로 완벽하고 정확한 답변을 생성(Generate)합니다.",
        estimatedDuration: 13,
        layout: { type: "layered-architecture", padding: 60 },
        elements: [
          {
            id: "prompt_envelope",
            label: "질문 + 참고 문서",
            subLabel: "근거(Context) 보강 (Augment)",
            type: "box",
            icon: "document",
            position: { x: 24, y: 52, width: 240, height: 180 },
            style: { strokeColor: "#EA580C" }
          },
          {
            id: "smart_llm",
            label: "지능형 LLM",
            subLabel: "자료를 읽고 논리적 추론",
            type: "brain",
            icon: "brain",
            position: { x: 54, y: 52, width: 260, height: 220 },
            style: { strokeColor: "#2563EB", highlight: true }
          },
          {
            id: "accurate_answer",
            label: "신뢰도 100% 답변",
            subLabel: "출처 명시 생성 (Generate)",
            type: "badge",
            icon: "check",
            position: { x: 82, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#10B981", highlight: true }
          }
        ],
        actions: [
          {
            id: "act-04-1",
            type: "build",
            targetId: "prompt_envelope",
            startPercent: 5,
            duration: 2.2,
            narrationCue: "찾아낸 핵심 문서를 질문과 함께 합쳐서"
          },
          {
            id: "act-04-2",
            type: "draw",
            targetId: "smart_llm",
            startPercent: 28,
            duration: 2.2,
            narrationCue: "AI 두뇌에 건네줍니다"
          },
          {
            id: "act-04-3",
            type: "connect",
            targetId: "prompt_envelope",
            targetIdTo: "smart_llm",
            startPercent: 50,
            duration: 1.4,
            params: { label: "근거 프롬프트 입력", arrowDirection: "forward" }
          },
          {
            id: "act-04-4",
            type: "transform",
            targetId: "smart_llm",
            targetIdTo: "accurate_answer",
            startPercent: 68,
            duration: 2.5,
            params: { morphEffect: "sketch-morph", toState: "accurate_answer" },
            narrationCue: "완벽하고 정확한 답변을 생성합니다"
          }
        ]
      },
      {
        id: "scene-05",
        sceneIndex: 5,
        title: "최종 정리: RAG 한눈에 보기 (Mental Model Recap)",
        conceptStage: "recap_mental_model",
        narration: "정리하자면, RAG는 '검색(R)하고, 근거를 보강(A)하여, 정확하게 답변을 생성(G)하는' 인공지능의 스마트한 오픈북 시험 방식입니다.",
        estimatedDuration: 12,
        layout: { type: "recap-grid", padding: 50 },
        elements: [
          {
            id: "recap_r",
            label: "1. Retrieval (검색)",
            subLabel: "최신 문서 찾기",
            type: "database",
            icon: "database",
            position: { x: 22, y: 52, width: 260, height: 230 },
            style: { strokeColor: "#2563EB", highlight: true }
          },
          {
            id: "recap_a",
            label: "2. Augmented (보강)",
            subLabel: "질문 + 근거 결합",
            type: "document",
            icon: "document",
            position: { x: 50, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#EA580C", highlight: true }
          },
          {
            id: "recap_g",
            label: "3. Generation (생성)",
            subLabel: "거짓말 없는 정답",
            type: "badge",
            icon: "check",
            position: { x: 78, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#10B981", highlight: true }
          }
        ],
        actions: [
          {
            id: "act-05-1",
            type: "recap",
            targetId: "recap_r",
            startPercent: 8,
            duration: 3.2,
            params: { highlightSequence: ["recap_r", "recap_a", "recap_g"], summarizeText: "RAG = Retrieval + Augmented + Generation" },
            narrationCue: "정리하자면, RAG는"
          },
          {
            id: "act-05-2",
            type: "connect",
            targetId: "recap_r",
            targetIdTo: "recap_a",
            startPercent: 38,
            duration: 1.5,
            params: { arrowDirection: "forward", lineStyle: "marker" }
          },
          {
            id: "act-05-3",
            type: "connect",
            targetId: "recap_a",
            targetIdTo: "recap_g",
            startPercent: 58,
            duration: 1.5,
            params: { arrowDirection: "forward", lineStyle: "marker" }
          },
          {
            id: "act-05-4",
            type: "focus",
            targetId: "recap_g",
            startPercent: 78,
            duration: 2.2,
            params: { focusType: "marker-circle", focusColor: "#10B981" },
            narrationCue: "스마트한 오픈북 시험 방식입니다"
          }
        ]
      }
    ]
  }),

  // 2. Vector Search (벡터 검색)
  "vector_search": (targetDuration = 60): ExplainerSceneDSL => ({
    version: "1.1.0",
    metadata: {
      topic: "벡터 검색(Vector Search)의 원리",
      targetAudience: "beginner",
      targetDuration,
      language: "ko",
      createdAt: new Date().toISOString(),
      analogyUsed: "단순 글자 일치가 아닌, 맛과 분위기가 비슷한 음식점을 지도에서 찾는 비유"
    },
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
        id: "scene-01",
        sceneIndex: 1,
        title: "기존 키워드 검색의 한계",
        conceptStage: "hook_problem",
        narration: "기존 키워드 검색은 글자가 완전히 똑같지 않으면 원하는 결과를 찾지 못합니다. '매콤하고 바삭한 음식'을 검색하면 치킨이 바로 나오지 않는 것처럼요.",
        estimatedDuration: 11,
        layout: { type: "center-focus", padding: 80 },
        elements: [
          {
            id: "keyword_query",
            label: "검색: '매콤하고 바삭한 것'",
            subLabel: "사용자의 추상적 의도",
            type: "actor",
            icon: "person",
            position: { x: 26, y: 52, width: 220, height: 240 },
            style: { strokeColor: "#1E293B" }
          },
          {
            id: "exact_engine",
            label: "기존 키워드 검색기",
            subLabel: "단어 완전 일치만 검사",
            type: "search",
            icon: "magnifier",
            position: { x: 74, y: 52, width: 220, height: 200 },
            style: { strokeColor: "#EA580C" }
          },
          {
            id: "failed_match",
            label: "검색 실패 (결과 0건)",
            subLabel: "'치킨' 단어 불일치",
            type: "card",
            icon: "cross",
            position: { x: 74, y: 24, width: 240, height: 160 },
            style: { strokeColor: "#DC2626" }
          }
        ],
        actions: [
          { id: "v-01-1", type: "introduce", targetId: "keyword_query", startPercent: 5, duration: 2.2 },
          { id: "v-01-2", type: "draw", targetId: "exact_engine", startPercent: 30, duration: 2.5 },
          { id: "v-01-3", type: "connect", targetId: "keyword_query", targetIdTo: "exact_engine", startPercent: 55, duration: 1.5 },
          { id: "v-01-4", type: "focus", targetId: "failed_match", startPercent: 75, duration: 2.2, params: { focusType: "marker-circle", focusColor: "#DC2626" } }
        ]
      },
      {
        id: "scene-02",
        sceneIndex: 2,
        title: "의미를 숫자로 바꾸는 임베딩 (Embedding)",
        conceptStage: "core_mechanism",
        narration: "벡터 검색은 모든 단어와 문장의 '의미'를 좌표 평면 위의 숫자로 변환합니다. 이를 '임베딩'이라고 부릅니다.",
        estimatedDuration: 12,
        layout: { type: "step-flow", padding: 60 },
        elements: [
          {
            id: "text_concept",
            label: "텍스트: '바삭한 치킨'",
            type: "document",
            icon: "document",
            position: { x: 26, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#1E293B" }
          },
          {
            id: "embed_model",
            label: "임베딩 AI 모델",
            subLabel: "의미 분석기",
            type: "brain",
            icon: "brain",
            position: { x: 55, y: 52, width: 260, height: 220 },
            style: { strokeColor: "#2563EB", highlight: true }
          },
          {
            id: "vector_coords",
            label: "의미 좌표 [0.82, 0.95]",
            subLabel: "공간 속의 위치",
            type: "badge",
            icon: "sparkles",
            position: { x: 82, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#10B981", highlight: true }
          }
        ],
        actions: [
          { id: "v-02-1", type: "draw", targetId: "text_concept", startPercent: 8, duration: 2.2 },
          { id: "v-02-2", type: "draw", targetId: "embed_model", startPercent: 32, duration: 2.2 },
          { id: "v-02-3", type: "connect", targetId: "text_concept", targetIdTo: "embed_model", startPercent: 52, duration: 1.5 },
          { id: "v-02-4", type: "transform", targetId: "embed_model", targetIdTo: "vector_coords", startPercent: 68, duration: 2.5 }
        ]
      },
      {
        id: "scene-03",
        sceneIndex: 3,
        title: "가장 가까운 거리의 이웃 찾기 (Vector Search)",
        conceptStage: "recap_mental_model",
        narration: "이제 의미 공간에서 질문과 가장 거리가 가까운 데이터들을 찾아냅니다. 글자가 달라도 의미가 비슷하면 바로 정답을 찾아내는 원리입니다!",
        estimatedDuration: 12,
        layout: { type: "recap-grid", padding: 60 },
        elements: [
          {
            id: "space_query",
            label: "내 질문 위치",
            subLabel: "'매콤 바삭'",
            type: "search",
            icon: "search",
            position: { x: 30, y: 52, width: 220, height: 200 },
            style: { strokeColor: "#2563EB" }
          },
          {
            id: "space_target",
            label: "이웃 데이터: 양념치킨",
            subLabel: "거리 0.05 (매우 유사)",
            type: "badge",
            icon: "check",
            position: { x: 70, y: 52, width: 240, height: 200 },
            style: { strokeColor: "#10B981", highlight: true }
          }
        ],
        actions: [
          { id: "v-03-1", type: "introduce", targetId: "space_query", startPercent: 8, duration: 2.2 },
          { id: "v-03-2", type: "draw", targetId: "space_target", startPercent: 35, duration: 2.5 },
          { id: "v-03-3", type: "connect", targetId: "space_query", targetIdTo: "space_target", startPercent: 58, duration: 1.5, params: { label: "거리 계산 (유사도 측정)" } },
          { id: "v-03-4", type: "recap", targetId: "space_target", startPercent: 78, duration: 2.2 }
        ]
      }
    ]
  })
};
