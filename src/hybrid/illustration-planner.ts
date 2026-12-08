import { ExplainerSceneDSL, HybridIllustrationPlan, SceneIllustrationPrompt } from "../types/schema.js";

/**
 * ExplainMotion V2 Hybrid Scene Illustration Planner
 * Storyboard 및 Scene DSL을 Gemini 고품질 화이트보드 일러스트 생성용 설계서로 변환
 */
export class HybridIllustrationPlanner {
  /**
   * ExplainerSceneDSL로부터 하이브리드 일러스트레이션 기획서 생성
   */
  public planIllustrations(dsl: ExplainerSceneDSL): HybridIllustrationPlan {
    const topic = dsl.metadata.topic;
    const strategy = dsl.storyPlan?.strategyType || "General";
    const metaphor = dsl.storyPlan?.visualMetaphor || "";

    const styleManifest = {
      basePrompt: "Authentic minimalist whiteboard explainer illustration, hand-drawn black ink contour pen sketch lines on clean off-white textured paper (#FDFBF7), clean vector doodle style, rough hand-sketched hatching, sparse minimal accent colors (accent blue #2563EB, energetic orange #EA580C, subtle green #10B981), high negative space, no photorealism, no 3D render, no busy gradients, perfectly legible and simple pedagogical illustration.",
      backgroundColor: "#FDFBF7",
      colorPalette: ["#1E293B", "#2563EB", "#EA580C", "#10B981", "#FDE047"],
      characterConsistencyGuide: `For all scenes in "${topic}", maintain strictly consistent character design: friendly minimalist line-drawn student/user with simple round glasses, cute mechanical AI brain character with antenna, simple cylinder database with book shelves.`
    };

    const scenePrompts: SceneIllustrationPrompt[] = dsl.scenes.map((scene, idx) => {
      return this.buildScenePrompt(topic, strategy, metaphor, scene, idx + 1, dsl.scenes.length);
    });

    return {
      topic,
      renderMode: "illustration_whiteboard",
      styleManifest,
      scenes: scenePrompts
    };
  }

  private buildScenePrompt(
    topic: string,
    strategy: string,
    metaphor: string,
    scene: { id: string; sceneIndex: number; title: string; conceptStage: string; narration: string; elements: Array<{ id: string; label: string; type?: string; subLabel?: string }> },
    index: number,
    totalScenes: number
  ): SceneIllustrationPrompt {
    const actorLabels = scene.elements.map(e => e.label);
    const keyActors = scene.elements.map(e => e.id);

    // Scene Purpose & Beat derivation
    let scenePurpose = "";
    let visualStoryBeat = "";
    let keyAction = "";
    let composition = "Wide 16:9 minimalist whiteboard framing, clear center-of-interest, abundant negative space";
    let requiredText = actorLabels.slice(0, 3);
    const forbiddenText = ["긴 내레이션 문장 전체", "불필요한 영어 문단", "복잡한 UI 텍스트"];
    let continuityHints = "Maintain identical pen stroke weight, off-white background, and recurring character proportions.";

    if (scene.conceptStage === "hook_problem") {
      scenePurpose = `${topic}의 핵심 문제점과 사용자가 겪는 혼란/한계 제기`;
      visualStoryBeat = "사용자가 질문을 던지고, 처리 주체가 곤란해하거나 오답/경고가 발생하는 상황";
      keyAction = "질문 전달 및 혼란/오답 발생";
      composition = "Left-to-center framing: User character on left posing a question with a question mark, AI/system in center looking puzzled with an alert bubble.";
    } else if (scene.conceptStage === "analogy_intro" || scene.conceptStage === "comparison_contrast") {
      scenePurpose = `직관적인 일상 비유(${metaphor}) 대조를 통한 핵심 원리 환기`;
      visualStoryBeat = "기존 방식의 한계와 새로운 해결 방식을 좌우 2분할로 명쾌하게 대조";
      keyAction = "닫힌 상태 vs 열린 상태의 대조 비교";
      composition = "Split comparison framing: Left side showing the old limited method with a grey cross, Right side showing the open smart solution with a bright checkmark.";
    } else if (scene.conceptStage === "progressive_build" || scene.conceptStage === "core_mechanism" || scene.conceptStage === "spatial_forces") {
      scenePurpose = `${topic}의 핵심 동작 메커니즘 및 내부 처리 과정`;
      visualStoryBeat = "핵심 엔진이 외부 자료를 탐색하거나 물리적 기류/힘이 작용하여 결과를 이끌어내는 과정";
      keyAction = "자료 탐색, 기류 유선 흐름, 또는 입력 데이터 처리";
      composition = "Focal mechanism framing: Main system in the center actively extracting knowledge from a repository or wings generating upward lift.";
    } else if (scene.conceptStage === "transformation_flow") {
      scenePurpose = `입력과 근거가 융합되어 최종 해결책으로 변환되는 순간`;
      visualStoryBeat = "지능형 엔진이 팩트를 바탕으로 신뢰도 100% 정답/연결을 완성";
      keyAction = "데이터 결합 및 정답 배지/서버 연결 생성";
      composition = "Transformation convergence framing: Flowing arrows merging inputs into a central smart engine, transforming into a glowing green verified badge.";
    } else if (scene.conceptStage === "recap_mental_model") {
      scenePurpose = `${topic}의 전체 핵심 멘탈 모델을 한눈에 조망하는 종합 다이어그램`;
      visualStoryBeat = "영상 전체에서 다룬 핵심 단계들이 유기적으로 결합된 완성된 구조도";
      keyAction = "1단계부터 최종 결과까지 일목요연한 연결 조망";
      composition = "Wide panoramic architecture framing: Complete step-by-step interconnected system clearly organized on the full whiteboard canvas.";
    } else {
      scenePurpose = `${scene.title} 설명`;
      visualStoryBeat = scene.narration;
      keyAction = "개념 시각화";
    }

    // High fidelity Gemini prompt
    const imagePrompt = `
Clean 16:9 minimalist whiteboard explainer illustration of [${topic} - Scene ${index}/${totalScenes}: ${scene.title}].
Visual Action: ${visualStoryBeat}.
Key Visual Objects: ${actorLabels.join(", ")}.
Art Style: Hand-drawn black ink pen doodle sketch on smooth warm paper background (#FDFBF7). Minimalist rough cross-hatching, friendly pedagogical drawing, 2 sparse accent colors (royal blue and bright orange).
Composition: ${composition}.
Text: Include ONLY short handwritten labels [${requiredText.join(", ")}]. Strictly DO NOT include full paragraphs or long text. Clean, spacious, and extremely easy to understand.
`.trim();

    return {
      sceneIndex: index,
      title: scene.title,
      scenePurpose,
      visualStoryBeat,
      keyActors,
      keyAction,
      composition,
      requiredText,
      forbiddenText,
      imagePrompt,
      continuityHints
    };
  }
}
