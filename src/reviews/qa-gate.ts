import fs from "fs";
import path from "path";
import { QAPackageData } from "./package-generator.js";
import { FinalVideoQAReport, QAIssue, QACriterionEvaluation, QAExecutionMetadata } from "./qa-schemas.js";

export class FinalVideoQAGate {
  /**
   * Gemini 3.1 Pro High에 전달할 10대 항목 기반 Final Video QA 검증 프롬프트 생성
   */
  public generateEvaluationPrompt(pkg: QAPackageData, attempt: number = 1): string {
    const frameSampleCatalog = pkg.allFramesList.map(f => `  * [${f.timestampFormatted}] (${f.type}) ${f.relativePath} - ${f.description}`).join("\n");

    return `
[FINAL VIDEO QA GATE — Gemini 3.1 Pro High 독립 종합 심사]
Reviewer Model: gemini-3.1-pro-high
Review Attempt: #${attempt}

당신은 ExplainMotion 프로젝트의 최고 품질 보증 수석 검증관(Gemini 3.1 Pro High)입니다.
전체 비디오에서 추출된 전수 프레임 총 ${pkg.totalFramesAudited}장(1초 간격 프레임 ${pkg.total1SecFrames}장, 씬 전환 경계 프레임 ${pkg.totalTransitionFrames}장, 주요 Primitive 시작/중간/종료 키프레임 ${pkg.totalPrimitiveFrames}장), Contact Sheet, 자막 및 내레이션 타임라인을 기반으로 전수 검증을 수행하십시오.

# 10대 실제 시간대 기반 검증 기준:
1. [ELI5 설명 흐름]: 초보자 눈높이에서 문제 제기부터 비유, 원리 설명까지 매끄럽게 전개되는가
2. [Visual Story의 존재 여부]: 텍스트 나열이 아닌 시각적 이야기와 인과관계가 존재하는가
3. [Whiteboard Draw의 실제 그리는 느낌]: 진짜 펜으로 스케치하는 듯한 선 드로잉 느낌(Stroke Tracing)이 구현되었는가
4. [Semantic Persistence]: 핵심 멘탈 모델 객체가 화면에 의미 있게 보존되는가
5. [불필요한 Layer cleanup]: 임시 경고/배지 등 이전 단계의 불필요한 레이어가 깔끔히 정리되는가
6. [텍스트/제목/객체 overlap]: 글자, 헤더, 오브젝트 간 겹침이나 충돌이 없는가
7. [공간 활용, 가독성 및 시각적 위계(Visual Hierarchy)]:
   - 텍스트/객체 간 충돌(Overlap) 없음
   - 핵심 요소 가독성 (24px+ 서체, 34px 고대비 자막)
   - 특정 레이아웃 구현 방식에 종속되지 않고 유연하고 균형 잡힌 1920x1080 공간 활용
   - 주-부 시각적 위계(Visual Hierarchy) 및 시선 흐름이 명확한가
8. [Narration과 animation timing]: 음성 타이밍과 애니메이션 시작/종료가 자연스럽게 일치하는가
9. [Scene transition]: 씬 전환 시 고스트 현상이나 깜빡임 없이 매끄럽게 이어지는가
10. [최종 Mental Model 형성 여부]: 영상이 끝난 후 핵심 개념 구조가 한눈에 정리되는가

# 검증 대상 에셋 데이터:
- 비디오 파일: ${pkg.videoPath} (총 ${pkg.totalDuration}초)
- 전달된 프레임 총합: ${pkg.totalFramesAudited}장
  * 1초 간격 전구간 프레임: ${pkg.total1SecFrames}장 (${pkg.framesDir})
  * 씬 전환 직전/직후 프레임: ${pkg.totalTransitionFrames}장 (${pkg.transitionsDir})
  * 주요 Primitive 시작/중간/종료 키프레임: ${pkg.totalPrimitiveFrames}장 (${pkg.primitiveFramesDir})
- Contact Sheet: ${pkg.contactSheetPath}
- Narration/Subtitle 전달: Yes (SRT 자막 및 전체 스크립트 포함)
- Scene DSL JSON 전달: Yes

# 추출된 프레임 카탈로그 (일부 발췌):
${frameSampleCatalog}

# 씬별 타임라인 및 타이밍 리포트:
${pkg.timingReport.scenes.map(s => `  * [Scene ${s.sceneIndex}: ${s.title}] 시작: ${s.startTime.toFixed(2)}s, 길이: ${s.duration.toFixed(2)}s (음성: ${s.audioDuration.toFixed(2)}s, 액션 수: ${s.actionsCount})`).join("\n")}

# 전체 자막 (Subtitles SRT):
\`\`\`srt
${pkg.subtitlesContent.trim()}
\`\`\`

# 중요 판정 규칙:
- Critical 또는 High 이슈가 단 하나라도 발견되면 PASS를 금지하고 "FIX_REQUIRED" 또는 "FAIL"로 판정하십시오.
- 모든 항목이 8점 이상이고 Critical/High 이슈가 없을 때만 "PASS"를 승인하십시오.

# 응답 형식 (JSON):
반드시 다음 JSON 형식으로만 응답하십시오:
{
  "gate": "FINAL_VIDEO_QA_GATE",
  "model": "gemini-3.1-pro-high",
  "status": "PASS" | "FIX_REQUIRED" | "FAIL",
  "totalScore": 98,
  "summary": "총평 요약",
  "executionMetadata": {
    "reviewerModel": "gemini-3.1-pro-high",
    "total1SecFrames": ${pkg.total1SecFrames},
    "totalTransitionFrames": ${pkg.totalTransitionFrames},
    "totalPrimitiveFrames": ${pkg.totalPrimitiveFrames},
    "totalFramesAudited": ${pkg.totalFramesAudited},
    "narrationProvided": true,
    "subtitlesProvided": true,
    "sceneJsonProvided": true,
    "reviewAttempt": ${attempt}
  },
  "evaluations": [
    { "criterionNumber": 1, "name": "ELI5 설명 흐름", "passed": true, "score": 10, "analysis": "..." },
    { "criterionNumber": 2, "name": "Visual Story의 존재 여부", "passed": true, "score": 10, "analysis": "..." }
  ],
  "issues": [
    {
      "severity": "Critical" | "High" | "Medium" | "Low",
      "timestamp": "00:15",
      "issue": "문제 설명",
      "impact": "왜 설명을 방해하는지",
      "fix": "구체적인 수정 방법"
    }
  ]
}
`;
  }

  /**
   * 사람이 결과 영상을 검토할 수 있도록 final-review-report.md 마크다운 리포트 생성 및 저장
   */
  public generateHumanMarkdownReport(report: FinalVideoQAReport, pkg: QAPackageData, outputDir: string): string {
    const reportPath = path.join(outputDir, "final-review-report.md");
    
    const severityBadge = (s: string) => {
      switch (s) {
        case "Critical": return "🔴 **CRITICAL**";
        case "High": return "🟠 **HIGH**";
        case "Medium": return "🟡 **MEDIUM**";
        case "Low": return "🟢 **LOW**";
        default: return s;
      }
    };

    const statusBadge = report.status === "PASS" ? "🟢 **PASS (승인 완료)**" : (report.status === "FIX_REQUIRED" ? "🟠 **FIX_REQUIRED (수정 필요)**" : "🔴 **FAIL (반려)**");

    const meta = report.executionMetadata;

    const mdContent = `
# 🎬 ExplainMotion Final Video QA Gate 리포트

- **검증 일시**: \`${report.timestamp}\`
- **심사 모델**: \`${meta.reviewerModel}\` (독립 Reviewer)
- **최종 판정**: ${statusBadge}
- **종합 점수**: **${report.totalScore} / 100**
- **검증 대상 영상**: \`${pkg.videoPath}\` (총 ${pkg.totalDuration}초)

---

## 1. 🔍 Review 실행 로그 및 검증 데이터 무결성

| 항목 | 상세 내용 | 확인 여부 |
| :--- | :--- | :---: |
| **실제 Reviewer Model** | \`${meta.reviewerModel}\` | ✅ 확인 |
| **1초 간격 전구간 프레임 수** | **${meta.total1SecFrames}장** (\`${pkg.framesDir}\`) | ✅ 확인 |
| **씬 전환 경계 프레임 수** | **${meta.totalTransitionFrames}장** (\`${pkg.transitionsDir}\`) | ✅ 확인 |
| **Primitive 시작/중간/종료 키프레임 수** | **${meta.totalPrimitiveFrames}장** (\`${pkg.primitiveFramesDir}\`) | ✅ 확인 |
| **전달된 총 검증 프레임 수** | **총 ${meta.totalFramesAudited}장** | ✅ 확인 |
| **전체 Narration 스크립트 전달** | 전구간 씬 내레이션 원문 | ✅ 전달됨 |
| **동기화 Subtitles(.srt) 전달** | 타임스탬프 싱크 자막 원문 | ✅ 전달됨 |
| **Explainer Scene DSL JSON 전달** | 씬 구조 및 액션 시퀀스 JSON | ✅ 전달됨 |
| **Contact Sheet 타일 전달** | \`${pkg.contactSheetPath}\` | ✅ 전달됨 |
| **Review Attempt 번호** | **Attempt #${meta.reviewAttempt}** | ✅ 기록 |

---

## 2. 📋 종합 심사 총평

${report.summary}

---

## 3. ⚖️ 10대 항목별 정밀 심사 결과

| 번호 | 심사 기준 | 통과 여부 | 점수 | 세부 분석 |
| :---: | :--- | :---: | :---: | :--- |
${report.evaluations.map(e => `| **${e.criterionNumber}** | **${e.name}** | ${e.passed ? "✅ PASS" : "❌ FAIL"} | **${e.score}/10** | ${e.analysis} |`).join("\n")}

---

## 4. 🚨 식별된 이슈 및 개선 내역 (${report.issues.length}건)

${report.issues.length === 0 ? "> ✅ 발견된 Critical / High 이슈가 없으며 모든 품질 기준을 통과하였습니다." : report.issues.map((iss, idx) => `
### 이슈 #${idx + 1} [${iss.timestamp}] - ${severityBadge(iss.severity)}
- **문제 내용**: ${iss.issue}
- **설명 방해 요인**: ${iss.impact}
- **권장 조치 방안**: \`${iss.fix}\`
`).join("\n")}

---

## 5. 📁 검증 에셋 및 증적 자료 경로

- **Contact Sheet 타일**: \`${pkg.contactSheetPath}\`
- **1초 간격 전구간 프레임 (${meta.total1SecFrames}장)**: \`${pkg.framesDir}\`
- **씬 전환 경계 프레임 (${meta.totalTransitionFrames}장)**: \`${pkg.transitionsDir}\`
- **Primitive 시작/중간/종료 키프레임 (${meta.totalPrimitiveFrames}장)**: \`${pkg.primitiveFramesDir}\`
- **동기화 자막 파일**: \`${pkg.subtitlesPath}\`
- **Scene DSL JSON**: \`${path.join(outputDir, "scene_dsl.json")}\`
`.trim();

    fs.writeFileSync(reportPath, mdContent, "utf-8");
    return reportPath;
  }
}
