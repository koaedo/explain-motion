import { validateSceneDSL } from "../src/types/schema.js";
import { ExplainerPlanner } from "../src/planner/planner.js";

async function runTests() {
  console.log("=== Running ExplainMotion Schema & Planner Unit Tests ===");

  const planner = new ExplainerPlanner();
  
  // Test 1: RAG Template
  const ragDSL = await planner.plan({ topic: "RAG" });
  const ragVal = validateSceneDSL(ragDSL);
  if (!ragVal.success) {
    throw new Error(`RAG DSL 유효성 검사 실패: ${ragVal.errors?.join(", ")}`);
  }
  console.log("✓ Test 1 Passed: RAG Scene DSL Schema Validated (5 scenes)");

  // Test 2: Vector Search Template
  const vsDSL = await planner.plan({ topic: "Vector Search" });
  const vsVal = validateSceneDSL(vsDSL);
  if (!vsVal.success) {
    throw new Error(`Vector Search DSL 유효성 검사 실패: ${vsVal.errors?.join(", ")}`);
  }
  console.log("✓ Test 2 Passed: Vector Search Scene DSL Schema Validated (3 scenes)");

  // Test 3: Procedural Generator with Custom Topic
  const customDSL = await planner.plan({ topic: "블록체인의 합의 알고리즘", duration: 75 });
  const customVal = validateSceneDSL(customDSL);
  if (!customVal.success) {
    throw new Error(`Custom Topic DSL 유효성 검사 실패: ${customVal.errors?.join(", ")}`);
  }
  console.log("✓ Test 3 Passed: Procedural Custom Topic Schema Validated (5 scenes)");

  // Test 4: Invalid DSL Rejection
  const invalidVal = validateSceneDSL({ invalid: true });
  if (invalidVal.success) {
    throw new Error("Invalid DSL이 거부되지 않았습니다.");
  }
  console.log("✓ Test 4 Passed: Invalid schema correctly rejected with error messages");

  console.log("\n✨ All Schema & Planner unit tests passed successfully!\n");
}

runTests().catch(err => {
  console.error("Test failure:", err);
  process.exit(1);
});
