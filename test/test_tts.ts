import { ExplainerPlanner } from "../src/planner/planner.js";
import { TTSManager } from "../src/audio/tts.js";
import path from "path";

async function main() {
  console.log("=== TTS & Audio Sync Test ===");
  const planner = new ExplainerPlanner();
  const dsl = await planner.plan({ topic: "RAG" });

  const tts = new TTSManager();
  const outDir = path.resolve("temp/test_audio_output");
  const { syncedDSL, timingPlan } = await tts.processDSL(dsl, outDir);

  console.log("Total Audio Duration:", timingPlan.totalDuration, "seconds");
  console.log("Master Audio Path:", timingPlan.masterAudioPath);
  console.log("Master SRT Path:", timingPlan.masterSrtPath);
  console.log("Number of synced scenes:", syncedDSL.scenes.length);
  timingPlan.scenes.forEach(s => {
    console.log(`- Scene ${s.sceneIndex} (${s.id}): start=${s.startTime}s, audioDur=${s.audioDuration}s, totalSceneDur=${s.duration}s`);
  });
}

main().catch(console.error);
