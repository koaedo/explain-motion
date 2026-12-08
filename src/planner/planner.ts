import { ExplainerSceneDSL, validateSceneDSL } from "../types/schema.js";
import { VisualStoryPlanner } from "./story-planner.js";

export interface PlannerOptions {
  topic: string;
  audience?: "beginner" | "intermediate" | "advanced";
  duration?: number;
  style?: "whiteboard" | "paper-sketch" | "blueprint";
  language?: "ko" | "en";
  customPrompt?: string;
}

/**
 * 10대 설명 원칙과 Visual Story 연출 지능을 결합한 ELI5 & Visual Story Planner (V1.2)
 */
export class ExplainerPlanner {
  private storyPlanner: VisualStoryPlanner;

  constructor() {
    this.storyPlanner = new VisualStoryPlanner();
  }

  /**
   * 주제로부터 Visual Story Plan 및 Explainer Scene DSL을 생성합니다.
   */
  public async plan(options: PlannerOptions): Promise<ExplainerSceneDSL> {
    const { storyPlan, dsl } = this.storyPlanner.planVisualStory(options);

    // Schema Validation
    const validation = validateSceneDSL(dsl);
    if (!validation.success) {
      throw new Error(`Explainer Scene DSL 검증 실패:\n${validation.errors?.join("\n")}`);
    }

    return validation.data!;
  }
}
