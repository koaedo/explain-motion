import fs from "fs";
import path from "path";
import { ExplainerSceneDSL } from "../types/schema.js";
import { AudioTimingPlan } from "../audio/tts.js";
import { GateReviewReport } from "./gate-schemas.js";

export class GateReviewRunner {
  private logsDir: string;

  constructor(logsDir = "_agent_logs") {
    this.logsDir = logsDir;
    fs.mkdirSync(this.logsDir, { recursive: true });
  }

  /**
   * Gate 1: Learning Design 검증 프롬프트 생성
   */
  public generateGate1Prompt(dsl: ExplainerSceneDSL): string {
    return `
[PRO REVIEW 1 — Explanation / Learning Design Gate]
Reviewer Model Target: gemini-3.1-pro-high

당신은 엄격한 교육 설계 및 설명 애니메이션(Explainer Engine) 수석 리뷰어(Gemini 3.1 Pro High)입니다.
아래 Explainer Scene DSL(JSON)을 10대 설명 원칙에 따라 정밀 검증하십시오.

# 10대 설명 원칙 검증 기준:
1. 정보 과부하 방지 (한 번에 너무 많은 정보가 쏟아지지 않는가)
2. 새로운 개념 등장 시점 (설명되는 바로 그 순간에 등장하는가)
3. 내레이션과 시각적 변화 순서 일치 (말하는 순서와 화면의 순서가 1:1 대응하는가)
4. 멘탈 모델 누적성 (기존 요소를 화면에 남겨 점진적으로 구조를 완성해가는가)
5. 추상 개념의 구체적 시각화/비유 (초보자가 이해할 수 있는 친숙한 비유를 사용하는가)
6. 목적 중심 애니메이션 (장식이 아닌 설명 목적의 프리미티브인가)
7. 최종 구조의 완성도 (마지막에 모든 조각이 하나의 완성된 멘탈 모델로 통합되는가)
8. 전문용어 사전 설명 (전문용어가 설명 없이 튀어나오지 않는가)
9. 의미 왜곡 없는 단순화 (단순화하되 본질적 사실관계를 왜곡하지 않는가)
10. 자발적 재설명 가능성 (영상을 보고 초보자가 자기 말로 설명할 수 있는가)

# 검증 대상 DSL:
\`\`\`json
${JSON.stringify(dsl, null, 2)}
\`\`\`

# 응답 형식 (JSON):
반드시 다음 JSON 형식으로만 응답하십시오:
{
  "gate": "GATE_1_LEARNING_DESIGN",
  "model": "gemini-3.1-pro-high",
  "status": "PASS" | "PASS_WITH_FIXES" | "FAIL",
  "totalScore": 95,
  "summary": "총평 요약",
  "criteria": [
    { "name": "정보 과부하 방지", "passed": true, "score": 10, "feedback": "..." },
    { "name": "비유 및 멘탈 모델 완성도", "passed": true, "score": 10, "feedback": "..." }
  ],
  "requiredFixes": []
}
`;
  }

  /**
   * Gate 2: Visual & Motion 검증 프롬프트 생성
   */
  public generateGate2Prompt(dsl: ExplainerSceneDSL, snapshotPaths: string[]): string {
    return `
[PRO REVIEW 2 — Visual Explanation / Motion Gate]
Reviewer Model Target: gemini-3.1-pro-high

당신은 화이트보드 모션 그래픽 및 시각적 설명 전문 수석 디자이너(Gemini 3.1 Pro High)입니다.
생성된 씬 구조, 8대 설명 프리미티브 적용 내역, 스냅샷 파일들을 검증하십시오.

# 검증 기준:
1. 8대 프리미티브(Introduce, Draw, Connect, Build, Focus, Compare, Transform, Recap)가 화이트보드 손그림 스타일로 적절히 구현되었는가
2. 단순 Fade-In의 남발이 아닌, Rough.js 스케치와 SVG 드로잉 효과가 적용되었는가
3. Focus 프리미티브가 형광펜 마커 하이라이트 및 딤 효과로 시선을 명확히 유도하는가
4. 요소 간 겹침(Overlap)이나 텍스트 잘림 현상이 없는가
5. 페이퍼 질감 배경과 3개 이하의 절제된 액센트 컬러 규칙을 준수하는가

# 검증 대상 씬 메타데이터 및 스냅샷:
스냅샷 파일 목록: ${snapshotPaths.join(", ")}
DSL:
\`\`\`json
${JSON.stringify(dsl.scenes.map(s => ({ id: s.id, title: s.title, actions: s.actions })), null, 2)}
\`\`\`

# 응답 형식 (JSON):
반드시 다음 JSON 형식으로만 응답하십시오:
{
  "gate": "GATE_2_VISUAL_MOTION",
  "model": "gemini-3.1-pro-high",
  "status": "PASS" | "PASS_WITH_FIXES" | "FAIL",
  "totalScore": 95,
  "summary": "총평 요약",
  "criteria": [
    { "name": "손그림 화이트보드 시각 언어", "passed": true, "score": 10, "feedback": "..." },
    { "name": "포커스 및 시선 유도", "passed": true, "score": 10, "feedback": "..." }
  ],
  "requiredFixes": []
}
`;
  }

  /**
   * Gate 3: Final Output 비디오 및 음성 검증 프롬프트 생성
   */
  public generateGate3Prompt(videoPath: string, timingPlan: AudioTimingPlan, dsl: ExplainerSceneDSL): string {
    return `
[PRO REVIEW 3 — Final Output Gate]
Reviewer Model Target: gemini-3.1-pro-high

당신은 최종 영상 프로덕션 디렉터이자 품질 보증 수석 심사관(Gemini 3.1 Pro High)입니다.
생성된 최종 MP4 비디오, 오디오/자막 동기화 타임라인, 씬 전환의 완결성을 최종 심사하십시오.

# 검증 기준:
1. 처음부터 끝까지 전체 설명 흐름이 끊김 없이 매끄럽게 연결되는가
2. 오디오(한국어 TTS)와 애니메이션 타이밍이 자연스럽고 여유 있는가
3. 씬의 속도가 너무 빠르거나 지루하지 않은가 (45~90초 적정 길이)
4. 자막(SRT/VTT)과 음성 싱크가 일치하는가
5. 비디오가 끝났을 때 핵심 멘탈 모델이 명확히 각인되는가

# 검증 데이터:
- 비디오 파일: ${videoPath}
- 총 재생 시간: ${timingPlan.totalDuration}초
- 씬별 타이밍:
${timingPlan.scenes.map(s => `  * ${s.id}: start=${s.startTime}s, dur=${s.duration}s, audioDur=${s.audioDuration}s`).join("\n")}

# 응답 형식 (JSON):
반드시 다음 JSON 형식으로만 응답하십시오:
{
  "gate": "GATE_3_FINAL_OUTPUT",
  "model": "gemini-3.1-pro-high",
  "status": "PASS" | "PASS_WITH_FIXES" | "FAIL",
  "totalScore": 95,
  "summary": "총평 요약",
  "criteria": [
    { "name": "오디오-비주얼 타이밍 완결성", "passed": true, "score": 10, "feedback": "..." },
    { "name": "최종 멘탈 모델 전달력", "passed": true, "score": 10, "feedback": "..." }
  ],
  "requiredFixes": []
}
`;
  }

  /**
   * 리뷰 결과 리포트를 로컬 로그 디렉터리에 저장
   */
  public saveReport(report: GateReviewReport): string {
    const filename = `${report.gate.toLowerCase()}_report.json`;
    const filepath = path.join(this.logsDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(report, null, 2), "utf-8");

    // Markdown 요약본도 함께 작성
    const mdPath = path.join(this.logsDir, `${report.gate.toLowerCase()}_report.md`);
    const mdContent = `
# ${report.gate} 검증 리포트

- **심사 모델**: \`${report.model}\`
- **검증 일시**: \`${report.timestamp}\`
- **최종 판정**: **${report.status}** (총점: ${report.totalScore}/100)

## 총평
${report.summary}

## 세부 심사 항목
${report.criteria.map(c => `- **${c.name}** [${c.passed ? "✓ PASS" : "✗ FAIL"} / ${c.score}점]: ${c.feedback}`).join("\n")}

${report.requiredFixes && report.requiredFixes.length > 0 ? `## 수정 요구사항\n${report.requiredFixes.map(f => `- ${f}`).join("\n")}` : ""}
`;
    fs.writeFileSync(mdPath, mdContent.trim(), "utf-8");
    return filepath;
  }
}
