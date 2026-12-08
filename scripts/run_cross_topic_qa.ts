import fs from "fs";
import path from "path";
import { CrossTopicDiversityQAGate, TopicReviewMeta } from "../src/reviews/cross-topic-qa.js";
import { ExplainerSceneDSL } from "../src/types/schema.js";

async function main() {
  console.log("Evaluating Cross-Topic Diversity across RAG, DNS, and Airplane explainer videos...");

  const ragDSL: ExplainerSceneDSL = JSON.parse(fs.readFileSync("output/samples/rag_explainer/scene_dsl.json", "utf-8"));
  const dnsDSL: ExplainerSceneDSL = JSON.parse(fs.readFileSync("output/samples/dns_explainer/scene_dsl.json", "utf-8"));
  const planeDSL: ExplainerSceneDSL = JSON.parse(fs.readFileSync("output/samples/airplane_explainer/scene_dsl.json", "utf-8"));

  const topics: TopicReviewMeta[] = [
    {
      topic: "RAG(검색 증강 생성)란 무엇인가?",
      outputPath: "output/samples/rag_explainer",
      dsl: ragDSL,
      totalDuration: 44.07,
      allFramesCount: 45,
      transitionFramesCount: 6,
      primitiveFramesCount: 60,
      contactSheetPath: "output/samples/rag_explainer/qa_review_package/contact_sheet.png"
    },
    {
      topic: "DNS(도메인 네임 시스템)의 원리: 인터넷의 전화번호부",
      outputPath: "output/samples/dns_explainer",
      dsl: dnsDSL,
      totalDuration: 58.86,
      allFramesCount: 59,
      transitionFramesCount: 8,
      primitiveFramesCount: 50,
      contactSheetPath: "output/samples/dns_explainer/qa_review_package/contact_sheet.png"
    },
    {
      topic: "비행기는 왜 날 수 있는가?",
      outputPath: "output/samples/airplane_explainer",
      dsl: planeDSL,
      totalDuration: 45.22,
      allFramesCount: 46,
      transitionFramesCount: 6,
      primitiveFramesCount: 29,
      contactSheetPath: "output/samples/airplane_explainer/qa_review_package/contact_sheet.png"
    }
  ];

  const qaGate = new CrossTopicDiversityQAGate();
  const result = qaGate.evaluateDiversity(topics);
  const reportPath = qaGate.generateHumanMarkdownReport(result, "output/samples");

  console.log(`Cross-Topic Diversity QA Result: [${result.status}] (Score: ${result.totalScore}/100)`);
  console.log(`Report generated at: ${reportPath}`);
}

main().catch(err => {
  console.error("Cross-Topic QA failed:", err);
  process.exit(1);
});
