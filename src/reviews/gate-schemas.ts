import { z } from "zod";

export const ReviewStatusSchema = z.enum(["PASS", "PASS_WITH_FIXES", "FAIL"]);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const ReviewCriterionResultSchema = z.object({
  name: z.string(),
  passed: z.boolean(),
  score: z.number().min(0).max(10), // 0 to 10
  feedback: z.string()
});

export const GateReviewReportSchema = z.object({
  gate: z.enum(["GATE_1_LEARNING_DESIGN", "GATE_2_VISUAL_MOTION", "GATE_3_FINAL_OUTPUT"]),
  model: z.string().default("gemini-3.1-pro-high"),
  status: ReviewStatusSchema,
  totalScore: z.number().min(0).max(100),
  summary: z.string(),
  criteria: z.array(ReviewCriterionResultSchema),
  requiredFixes: z.array(z.string()).optional(),
  timestamp: z.string().default(() => new Date().toISOString())
});

export type GateReviewReport = z.infer<typeof GateReviewReportSchema>;
