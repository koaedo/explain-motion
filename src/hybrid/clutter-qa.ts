import fs from "fs";
import path from "path";
import { SemanticSceneGraphState, EntityOperation } from "./scene-graph.js";

export interface ClutterQAResult {
  status: "PASS" | "FAIL";
  passed: boolean;
  totalAudits: number;
  passedAudits: number;
  failedAudits: string[];
  metrics: {
    duplicateEntityIncidents: number;
    maxActiveEntitiesCount: number;
    excessiveOverlapIncidents: number;
    coreEntitiesPreserved: string[];
    temporaryEntitiesCleaned: string[];
  };
  details: {
    noDuplicateEntityCheck: boolean;
    boundingBoxNoOverlapCheck: boolean;
    temporaryCleanupCheck: boolean;
    visualHierarchyCheck: boolean;
  };
}

export class ClutterQAEngine {
  /**
   * Semantic Scene Graph 및 Operation 타임라인의 중복/클러터 전수 감사
   */
  public auditSceneGraph(graphState: SemanticSceneGraphState): ClutterQAResult {
    const failedAudits: string[] = [];
    let passedAudits = 0;
    const totalAudits = 4;

    const entities = graphState.entities;
    const ops = graphState.operationsTimeline;

    // 1. 동일 Core Entity 중복 인스턴스 검사 (동시 활성화 방지)
    const activeInstancesAtTime: { [timeSec: number]: { [role: string]: string[] } } = {};
    let duplicateEntityIncidents = 0;

    for (let t = 0; t <= 21; t += 0.5) {
      activeInstancesAtTime[t] = {};

      for (const [id, ent] of Object.entries(entities)) {
        const [startSc, endSc] = ent.activeSceneRange;
        const currentScene = t < 10.3 ? 1 : 2;

        if (currentScene >= startSc && currentScene <= endSc) {
          // 제거된 임시 객체 제외
          if (ent.persistence === "TEMPORARY" && t >= 10.3) continue;

          if (!activeInstancesAtTime[t][ent.semanticRole]) {
            activeInstancesAtTime[t][ent.semanticRole] = [];
          }
          activeInstancesAtTime[t][ent.semanticRole].push(id);

          if (activeInstancesAtTime[t][ent.semanticRole].length > 1) {
            duplicateEntityIncidents++;
            failedAudits.push(`Duplicate semantic role detected at t=${t}s: role="${ent.semanticRole}", entities=${activeInstancesAtTime[t][ent.semanticRole].join(", ")}`);
          }
        }
      }
    }

    const noDuplicateEntityCheck = duplicateEntityIncidents === 0;
    if (noDuplicateEntityCheck) passedAudits++;

    // 2. 바운딩 박스 과도한 중첩 (Excessive Bounding Box Overlap) 검사
    let excessiveOverlapIncidents = 0;
    const activeEntities = Object.values(entities).filter(e => e.activeSceneRange.includes(2));

    for (let i = 0; i < activeEntities.length; i++) {
      for (let j = i + 1; j < activeEntities.length; j++) {
        const e1 = activeEntities[i];
        const e2 = activeEntities[j];

        // Core 간의 심각한 겹침(> 40% 면적) 검사
        const overlapArea = this.calculateOverlapArea(e1.bounds, e2.bounds);
        const minArea = Math.min(e1.bounds.width * e1.bounds.height, e2.bounds.width * e2.bounds.height);
        const overlapRatio = overlapArea / minArea;

        if (overlapRatio > 0.40) {
          excessiveOverlapIncidents++;
          failedAudits.push(`Excessive bounding box collision between ${e1.entityId} and ${e2.entityId} (${(overlapRatio * 100).toFixed(1)}% overlap)`);
        }
      }
    }

    const boundingBoxNoOverlapCheck = excessiveOverlapIncidents === 0;
    if (boundingBoxNoOverlapCheck) passedAudits++;

    // 3. 임시 요소(TEMPORARY) 정상 클린업 검사
    const tempEntities = Object.values(entities).filter(e => e.persistence === "TEMPORARY");
    let temporaryCleanupCheck = true;

    for (const te of tempEntities) {
      const hasRemoveOp = ops.some(op => op.entityId === te.entityId && (op.opType === "REMOVE" || op.opType === "HIDE"));
      if (!hasRemoveOp) {
        failedAudits.push(`Temporary entity ${te.entityId} was not cleaned up via REMOVE/HIDE operation`);
        temporaryCleanupCheck = false;
      }
    }
    if (temporaryCleanupCheck) passedAudits++;

    // 4. 시각적 위계 (Visual Hierarchy) 검사 (DEEMPHASIZE 또는 MOVE_ASIDE)
    const visualHierarchyCheck = ops.some(op => op.opType === "DEEMPHASIZE" || op.opType === "MOVE_ASIDE");
    if (visualHierarchyCheck) passedAudits++;
    else failedAudits.push("Missing DEEMPHASIZE or MOVE_ASIDE operation for background context transition");

    const isPass = failedAudits.length === 0;

    return {
      status: isPass ? "PASS" : "FAIL",
      passed: isPass,
      totalAudits,
      passedAudits,
      failedAudits,
      metrics: {
        duplicateEntityIncidents,
        maxActiveEntitiesCount: Object.keys(entities).length,
        excessiveOverlapIncidents,
        coreEntitiesPreserved: Object.values(entities).filter(e => e.persistence === "CORE").map(e => e.entityId),
        temporaryEntitiesCleaned: tempEntities.map(e => e.entityId)
      },
      details: {
        noDuplicateEntityCheck,
        boundingBoxNoOverlapCheck,
        temporaryCleanupCheck,
        visualHierarchyCheck
      }
    };
  }

  private calculateOverlapArea(b1: { x: number; y: number; width: number; height: number }, b2: { x: number; y: number; width: number; height: number }): number {
    const xOverlap = Math.max(0, Math.min(b1.x + b1.width, b2.x + b2.width) - Math.max(b1.x, b2.x));
    const yOverlap = Math.max(0, Math.min(b1.y + b1.height, b2.y + b2.height) - Math.max(b1.y, b2.y));
    return xOverlap * yOverlap;
  }
}
