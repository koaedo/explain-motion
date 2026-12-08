import fs from "fs";
import path from "path";
import { InkEngine, InkStroke, InkPoint } from "./ink-engine.js";

export type ObjectPersistenceType = "CORE" | "SUPPORTING" | "TEMPORARY";

export interface PersistentObjectSpec {
  objectId: string;
  label: string;
  type: ObjectPersistenceType;
  introducedInScene: number;
  survivesUntilScene: number; // 4 = stays until final recap
  repositionOnTransition?: {
    targetScene: number;
    scale?: number;
    opacity?: number;
  };
}

export interface ContinuousScenePlan {
  sceneIndex: number;
  sceneId: string;
  sceneTitle: string;
  imagePath: string;
  duration: number;
  globalStartTime: number;
  globalEndTime: number;
  narrationBeat: string;
  // 지속 객체 및 임시 객체 분류
  coreObjectIds: string[];
  temporaryObjectIds: string[];
  supportingObjectIds: string[];
}

export class ContinuousCanvasEngine {
  /**
   * RAG 전체 4개 씬의 Global Canvas Mental Model 및 Persistence 수명주기 정의
   */
  public getRAGGlobalPersistencePlan(): PersistentObjectSpec[] {
    return [
      // 1. 질문하는 학생 캐릭터 (Scene 1 도입 -> 전체 영상 유지)
      {
        objectId: "obj_user_student",
        label: "사용자 학생 캐릭터 (질문 주체)",
        type: "CORE",
        introducedInScene: 1,
        survivesUntilScene: 4,
        repositionOnTransition: { targetScene: 2, opacity: 0.85 }
      },
      // 2. AI 로봇 캐릭터 (Scene 1 도입 -> Scene 3/4 진화 및 유지)
      {
        objectId: "obj_ai_robot",
        label: "AI 로봇 캐릭터 (생성 주체)",
        type: "CORE",
        introducedInScene: 1,
        survivesUntilScene: 4
      },
      // 3. Scene 1 임시 혼란 물음표/소설 땀방울 (Scene 1 종료 시 제거)
      {
        objectId: "obj_temp_confusion_reaction",
        label: "Scene 1 임시 환각/혼란 반응",
        type: "TEMPORARY",
        introducedInScene: 1,
        survivesUntilScene: 1
      },
      // 4. 지식 도서관 서가 및 검색 오픈북 (Scene 2 도입 -> Scene 3/4 유지)
      {
        objectId: "obj_knowledge_library",
        label: "지식 도서관 서가 [R: 검색 저장소]",
        type: "CORE",
        introducedInScene: 2,
        survivesUntilScene: 4,
        repositionOnTransition: { targetScene: 3, opacity: 0.75 }
      },
      // 5. Scene 2 임시 닫힌 자물쇠 책 및 비교 화살표 (Scene 2 종료 시 제거)
      {
        objectId: "obj_temp_closed_book_bridge",
        label: "Scene 2 임시 닫힌 책 및 전환 화살표",
        type: "TEMPORARY",
        introducedInScene: 2,
        survivesUntilScene: 2
      },
      // 6. 질문 + 근거 문서 결합 트레이 (Scene 3 도입 -> Scene 4 유지)
      {
        objectId: "obj_augmented_tray",
        label: "결합된 증강 컨텍스트 트레이 [A: 증강 결합]",
        type: "CORE",
        introducedInScene: 3,
        survivesUntilScene: 4
      },
      // 7. 100% 신뢰성 검증 골든 월계관 앵커 (Scene 4 최종 완성)
      {
        objectId: "obj_golden_mental_anchor",
        label: "최종 RAG 멘탈 모델 골든 앵커",
        type: "CORE",
        introducedInScene: 4,
        survivesUntilScene: 4
      }
    ];
  }
}
